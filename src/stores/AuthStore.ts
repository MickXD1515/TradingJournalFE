import { defineStore } from 'pinia';
import type { AxiosInstance } from 'axios';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode';

interface User {
  id: number;
  email: string;
  display_name: string;
  subscription_tier: string;
}

interface DecodedToken {
  sub: string;
  email: string;
  exp: number;
  iat: number;
}

interface ApiError {
  response?: {
    status?: number;
    data?: {
      message?: string;
    };
  };
  message?: string;
}

// สร้าง axios instance สำหรับใน store
const api = axios.create({ baseURL: (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001') + '/api' });

// เพิ่ม interceptor สำหรับ auto-refresh token
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      const authStore = useAuthStore();
      const refreshToken = localStorage.getItem('refresh_token');
      
      if (refreshToken) {
        try {
          const response = await api.post('/auth/refresh', {
            refresh_token: refreshToken
          });
          
          const { access_token } = response.data;
          localStorage.setItem('access_token', access_token);
          authStore.token = access_token;
          
          originalRequest.headers.Authorization = `Bearer ${access_token}`;
          return api(originalRequest);
        } catch {
          // Refresh token หมดอายุ หรือไม่ถูกต้อง
          authStore.logout();
          window.location.href = '/Login';
        }
      } else {
        authStore.logout();
        window.location.href = '/Login';
      }
    }
    
    return Promise.reject(new Error(error.message || 'Request failed'));
  }
);

// เพิ่ม type definitions สำหรับ Pinia custom properties
declare module 'pinia' {
  export interface PiniaCustomProperties {
    $axios: AxiosInstance;
    $api: AxiosInstance;
  }
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as User | null,
    token: null as string | null,
    refreshToken: null as string | null,
    loading: false,
    error: null as string | null,
  }),

  getters: {
    isAuthenticated: (state) => !!state.user,
    isTokenValid: (state) => {
      if (!state.token) return false;
      
      try {
        const decoded = jwtDecode<DecodedToken>(state.token);
        return decoded.exp * 1000 > Date.now(); // ตรวจสอบว่ายังไม่หมดอายุ
      } catch {
        return false;
      }
    },
  },

  actions: {
    // เช็ค token ใน localStorage ตอนเปิดเว็บ
    initializeAuth() {
      const token = localStorage.getItem('access_token');
      const refreshToken = localStorage.getItem('refresh_token');
      
      if (token && refreshToken) {
        this.token = token;
        this.refreshToken = refreshToken;
        
        // ตรวจสอบว่า token ยังไม่หมดอายุ
        if (this.isTokenValid) {
          void this.loadUserFromToken(token);
        } else {
          // Token หมดอายุ ลอง refresh
          void this.refreshAccessToken();
        }
      }
    },

    // ดึงข้อมูล user จาก token
    loadUserFromToken: async (token: string) => {
      const store = useAuthStore();
      try {
        const response = await api.get('/auth/me', {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        
        // ตรวจสอบว่า response มีข้อมูล
        if (response && response.data) {
          store.user = {
            id: response.data.id,
            email: response.data.email,
            display_name: response.data.display_name,
            subscription_tier: response.data.subscription_tier || 'PACK_159',
          };
        } else {
          console.warn('No user data received from /auth/me endpoint');
          store.logout();
        }
      } catch (error: unknown) {
        console.error('Failed to load user from token:', error);
        // ถ้า 401 ให้ลบ token และ logout
        const apiError = error as ApiError;
        if (apiError.response?.status === 401) {
          localStorage.removeItem('access_token');
          store.logout();
        } else {
          store.logout();
        }
      }
    },

    // Refresh access token
    async refreshAccessToken() {
      try {
        const refreshToken = localStorage.getItem('refresh_token');
        if (!refreshToken) {
          this.logout();
          return;
        }

        const response = await api.post('/auth/refresh', {
          refresh_token: refreshToken
        });

        const { access_token } = response.data;
        localStorage.setItem('access_token', access_token);
        this.token = access_token;

        // โหลดข้อมูล user ใหม่
        await this.loadUserFromToken(access_token);
      } catch (error) {
        console.error('Failed to refresh token:', error);
        this.logout();
      }
    },

    async login(email: string, password: string) {
      this.loading = true;

      try {
        // ใช้ axios instance ที่สร้างขึ้นมา (มี baseURL: http://localhost:3001/api อยู่แล้ว)
        const response = await api.post('/auth/login', {
          email,
          password,
        });

        // ถ้า HTTP Status ไม่ใช่ 200-299 (เช่น รหัสผิด)
        if (!response.data) {
          throw new Error(response.data?.message || 'อีเมลหรือรหัสผ่านไม่ถูกต้อง');
        }

        // เอาข้อมูลที่ Backend ส่งมาเป็น JSON
        const data = response.data;

        // เอาข้อมูลที่ Backend ส่งมาเป็น JSON
        this.user = {
          id: data.user.id,
          email: data.user.email,
          display_name: data.user.display_name,
          subscription_tier: data.user.subscription_tier || 'PACK_159',
        };
        this.token = data.access_token;
        this.refreshToken = data.refresh_token;

        // แถม: เซฟ Token ลง LocalStorage ด้วยเผื่อเวลารีเฟรชหน้าเว็บจะได้ไม่หลุดล็อกอิน
        localStorage.setItem('access_token', data.access_token);
        localStorage.setItem('refresh_token', data.refresh_token);
      } catch (error: unknown) {
        console.error('Login Error:', error);
        throw error; // โยน error กลับไปแสดงในหน้า UI โดยอาจจะแจ้งเตือน
      } finally {
        this.loading = false;
      }
    },

    async register(payload: {
      email: string;
      username: string;
      full_name: string;
      password: string;
    }) {
      this.loading = true;

      try {
        // ใช้ axios instance ที่สร้างขึ้นมา (มี baseURL: http://localhost:3001/api อยู่แล้ว)
        const response = await api.post('/auth/register', payload);

        // ถ้าสำเร็จ (ได้ Status 201)
        const data = response.data;
        console.log('สมัครสมาชิกสำเร็จ:', data);

        return true; // คืนค่า true เพื่อให้หน้าเว็บรู้ว่าเสร็จแล้วจะได้พา User ไปหน้า Login ต่อ
      } catch (error: unknown) {
        console.error('Register Error:', error);
        
        // จัดการ axios error อย่างถูกต้อง
        const errorMessage = error instanceof Error 
          ? error.message 
          : (error as { response?: { data?: { message?: string } } })?.response?.data?.message 
            || 'เกิดข้อผิดพลาดในการสมัครสมาชิก';
        
        throw new Error(errorMessage);
      } finally {
        this.loading = false;
      }
    },

    logout() {
      this.user = null;
      this.token = null;
      this.refreshToken = null;
      
      // ลบ tokens จาก localStorage
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      
      // แสดงข้อความแจ้งเตือน - ใช้ alert แทน useQuasar
      console.warn('เซสชั่นหมดอายุ กรุณาเข้าสู่ระบบใหม่');
      
      // Redirect ไปหน้า login
      window.location.href = '/Login';
    },

    // Update subscription tier (mock implementation for frontend simulation)
    updateSubscriptionTier(newTier: string) {
      if (this.user) {
        this.user.subscription_tier = newTier;
        console.log(`Subscription tier updated to: ${newTier}`);
      }
    },

    async loginWithGoogle(credential: string) {
      this.loading = true;
      this.error = null;
      try {
        const response = await api.post('/auth/google', { token: credential });
        this.token = response.data.access_token;
        this.user = response.data.user;
        if (this.token) {
          localStorage.setItem('access_token', this.token);
          api.defaults.headers.common['Authorization'] = `Bearer ${this.token}`;
        }
        localStorage.setItem('user_data', JSON.stringify(this.user));
        return true;
      } catch (error: unknown) {
        const axiosError = error as { response?: { data?: { message?: string } } };
        this.error = axiosError.response?.data?.message || 'Google Login failed';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async loginWithDiscord(token: string) {
      this.loading = true;
      this.error = null;
      try {
        const response = await api.post('/auth/discord', { token });
        this.token = response.data.access_token;
        this.user = response.data.user;
        if (this.token) {
          localStorage.setItem('auth_token', this.token);
          api.defaults.headers.common['Authorization'] = `Bearer ${this.token}`;
        }
        localStorage.setItem('user_data', JSON.stringify(this.user));
        return true;
      } catch (error: unknown) {
        const axiosError = error as { response?: { data?: { message?: string } } };
        this.error = axiosError.response?.data?.message || 'Discord Login failed';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async loginWithX(token: string) {
      this.loading = true;
      this.error = null;
      try {
        const response = await api.post('/auth/x', { token });
        this.token = response.data.access_token;
        this.user = response.data.user;
        if (this.token) {
          localStorage.setItem('auth_token', this.token);
          api.defaults.headers.common['Authorization'] = `Bearer ${this.token}`;
        }
        localStorage.setItem('user_data', JSON.stringify(this.user));
        return true;
      } catch (error: unknown) {
        const axiosError = error as { response?: { data?: { message?: string } } };
        this.error = axiosError.response?.data?.message || 'X Login failed';
        throw error;
      } finally {
        this.loading = false;
      }
    },
  },
});
