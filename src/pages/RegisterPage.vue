<template>
  <q-page padding class="dashboard-page flex flex-center">
    <q-card class="auth-card dash-card transition-theme" flat>
      <div class="rainbow-bar"></div>

      <!-- Language Toggle -->
      <div class="language-toggle-absolute">
        <q-btn
          @click="languageStore.toggleLanguage()"
          :label="languageStore.currentLanguage.toUpperCase()"
          color="primary"
          outline
          rounded
          size="sm"
        />
      </div>

      <q-card-section class="q-pa-xl">
        <div class="text-center q-mb-xl">
          <div class="text-h4 text-weight-bolder dash-text-main q-mb-sm">
            {{ languageStore.isThai ? 'สร้างบัญชี' : 'Create Account' }}
          </div>
          <div class="text-subtitle1 dash-text-muted">
            {{ languageStore.isThai ? 'เข้าร่วมกับเราและเริ่มติดตามการซื้อขายของคุณ' : 'Join us and start tracking your trades.' }}
          </div>
        </div>

        <q-form @submit.prevent="handleRegister" class="q-gutter-y-md">
          <div>
            <div class="text-subtitle2 q-mb-xs dash-text-muted text-weight-bold">Username</div>
            <q-input
              v-model="form.username"
              outlined
              dense
              :dark="$q.dark.isActive"
              class="custom-input"
              placeholder="Enter your username"
              hide-bottom-space
            >
              <template v-slot:prepend>
                <q-icon name="person" :color="$q.dark.isActive ? 'grey-5' : 'grey-7'" size="xs" />
              </template>
            </q-input>
          </div>

          <div>
            <div class="text-subtitle2 q-mb-xs dash-text-muted text-weight-bold">Full Name</div>
            <q-input
              v-model="form.full_name"
              outlined
              dense
              :dark="$q.dark.isActive"
              class="custom-input"
              placeholder="John Doe"
              hide-bottom-space
            >
              <template v-slot:prepend>
                <q-icon name="badge" :color="$q.dark.isActive ? 'grey-5' : 'grey-7'" size="xs" />
              </template>
            </q-input>
          </div>

          <div>
            <div class="text-subtitle2 q-mb-xs dash-text-muted text-weight-bold">Email</div>
            <q-input
              v-model="form.email"
              type="email"
              outlined
              dense
              :dark="$q.dark.isActive"
              class="custom-input"
              placeholder="example@mail.com"
              hide-bottom-space
            >
              <template v-slot:prepend>
                <q-icon name="email" :color="$q.dark.isActive ? 'grey-5' : 'grey-7'" size="xs" />
              </template>
            </q-input>
          </div>

          <div class="q-mb-lg">
            <div class="text-subtitle2 q-mb-xs dash-text-muted text-weight-bold">Password</div>
            <q-input
              v-model="form.password"
              type="password"
              outlined
              dense
              :dark="$q.dark.isActive"
              class="custom-input"
              placeholder="••••••••"
              hide-bottom-space
            >
              <template v-slot:prepend>
                <q-icon name="lock" :color="$q.dark.isActive ? 'grey-5' : 'grey-7'" size="xs" />
              </template>
            </q-input>
          </div>

          <q-btn
            type="submit"
            unelevated
            rounded
            label="Sign Up"
            class="full-width custom-theme-btn text-white text-weight-bold q-py-sm shadow-3 q-mt-md"
            :loading="auth.loading"
          >
            <template v-slot:loading>
              <q-spinner-dots class="on-left" />
              Processing...
            </template>
          </q-btn>
        </q-form>

        <div class="text-center q-my-md dash-text-muted text-weight-bold">OR</div>
        <div class="social-login-container column q-gutter-y-sm justify-center q-mb-md">
  <q-btn
    unelevated
    class="full-width shadow-2 social-btn google-btn"
    @click="triggerGoogleLogin"
    no-caps
  >
    <img src="https://developers.google.com/identity/images/g-logo.png" class="social-icon" alt="Google" />
    <span class="social-text">{{ languageStore.isThai ? 'เข้าสู่ระบบด้วย Google' : 'Login with Google' }}</span>
  </q-btn>

  <q-btn
    unelevated
    class="full-width shadow-2 social-btn discord-btn"
    @click="initiateDiscordLogin"
    no-caps
  >
    <q-icon name="fa-brands fa-discord" class="social-icon" />
    <span class="social-text">{{ languageStore.isThai ? 'เข้าสู่ระบบด้วย Discord' : 'Login with Discord' }}</span>
  </q-btn>

  <q-btn
    unelevated
    class="full-width shadow-2 social-btn x-btn"
    @click="initiateXLogin"
    no-caps
  >
    <q-icon name="fa-brands fa-x-twitter" class="social-icon" />
    <span class="social-text">{{ languageStore.isThai ? 'เข้าสู่ระบบด้วย X' : 'Login with X' }}</span>
  </q-btn>
</div>

        <div class="text-center q-mt-xl dash-text-muted text-weight-medium">
          Already have an account?
          <router-link to="/Login" class="login-link text-weight-bold q-ml-xs"> Login </router-link>
        </div>
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script setup lang="ts">
import { reactive } from 'vue';
import { useAuthStore } from 'stores/AuthStore';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { useLanguageStore } from 'stores/LanguageStore';
import { googleTokenLogin } from 'vue3-google-login';

const auth = useAuthStore();
const router = useRouter();
const $q = useQuasar();
const languageStore = useLanguageStore();

const form = reactive({
  username: '',
  full_name: '',
  email: '',
  password: '',
});

const handleRegister = async () => {
  // Basic validation (Optional: add more as needed)
  if (!form.username || !form.email || !form.full_name || !form.password) {
    $q.notify({
      type: 'warning',
      message: 'Please fill in all required fields.',
      position: 'top',
    });
    return;
  }

  try {
    // ส่งข้อมูลไป Backend แบบที่ถูกต้อง (ครบทุกฟิลด์)
    const payload = {
      username: form.username,
      full_name: form.full_name,
      email: form.email,
      password: form.password,
    };

    console.log('Sending registration payload:', payload);

    await auth.register(payload);
    $q.notify({
      type: 'positive',
      message: 'Account created successfully!',
      position: 'top',
    });
    await router.push('/login');
  } catch (error: unknown) {
    console.error('Registration failed:', error);
    // แสดง error message ที่ชัดเจน
    let errorMessage: string;
    
    if (error instanceof Error) {
      errorMessage = error.message;
    } else {
      const axiosError = error as { response?: { data?: { message?: string } } };
      errorMessage = axiosError.response?.data?.message || 'Registration failed. Please try again.';
    }
    
    $q.notify({
      type: 'negative',
      message: errorMessage,
      position: 'top',
    });
  }
};

const handleGoogleCallback = async (response: { credential?: string; access_token?: string }) => {
  try {
    const credential = response.credential || response.access_token || '';
    await auth.loginWithGoogle(credential);
    $q.notify({ type: 'positive', message: 'Google Login Successful!', position: 'top' });
    await router.push('/Upgrade?onboarding=true');
  } catch {
    $q.notify({ type: 'negative', message: 'Google Login Failed', position: 'top' });
  }
};

const initiateDiscordLogin = () => {
  const clientId = 'YOUR_DISCORD_CLIENT_ID';
  const redirectUri = encodeURIComponent(window.location.origin + '/auth/callback');
  const scope = 'identify email';
  const discordAuthUrl = `https://discord.com/oauth2/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=token&scope=${scope}`;
  window.location.href = discordAuthUrl;
};

const triggerGoogleLogin = () => {
  void googleTokenLogin()
    .then((response) => {
      void handleGoogleCallback(response);
    })
    .catch((error) => {
      console.error("Google login cancelled or failed:", error);
    });
};

const initiateXLogin = () => {
  const clientId = 'YOUR_X_CLIENT_ID';
  const redirectUri = encodeURIComponent(window.location.origin + '/auth/callback');
  const scope = 'users.read tweet.read';
  const xAuthUrl = `https://twitter.com/i/oauth2/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=token&scope=${scope}`;
  window.location.href = xAuthUrl;
};
</script>

<style scoped>
/* 🌟 Dashboard Variables for Theme Consistency */
.dashboard-page {
  --bg-page: #f8fafc;
  --bg-card: #ffffff;
  --text-main: #1e293b;
  --text-muted: #64748b;
  --border-color: #e2e8f0;
  --shadow-card: 0 10px 40px -10px rgba(0, 0, 0, 0.08);
}

/* Language Toggle Position */
.language-toggle-absolute {
  position: absolute;
  top: 16px;
  right: 16px;
  z-index: 10;
}

body.body--dark .dashboard-page {
  --bg-page: #0f172a;
  --bg-card: #151e32;
  --text-main: #f8fafc;
  --text-muted: #94a3b8;
  --border-color: #23314b;
  --shadow-card: 0 10px 40px -10px rgba(0, 0, 0, 0.4);
}

/* Auth Card Styling */
.auth-card {
  width: 100%;
  max-width: 440px;
  border-radius: 20px;
}

.dash-card {
  background-color: var(--bg-card);
  box-shadow: var(--shadow-card);
  border: 1px solid var(--border-color);
  position: relative;
  overflow: hidden;
}

body.body--dark .dash-card {
  background-color: var(--bg-card) !important;
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-card);
}

/* Rainbow Top Bar */
.rainbow-bar {
  height: 5px;
  width: 100%;
  background: linear-gradient(90deg, #b864ff 0%, #ff5e98 50%, #ffb169 100%);
  position: absolute;
  top: 0;
  left: 0;
  z-index: 1;
}

/* Typography */
.dash-text-main {
  color: var(--text-main);
}
.dash-text-muted {
  color: var(--text-muted);
}
body.body--dark .dash-text-main {
  color: var(--text-main) !important;
}
body.body--dark .dash-text-muted {
  color: var(--text-muted) !important;
}

/* Custom Gradient Button */
.custom-theme-btn {
  background: linear-gradient(135deg, #b864ff 0%, #ff5e98 50%, #ffb169 100%);
  background-size: 200% auto;
  transition: all 0.4s ease-in-out;
  font-size: 1.05rem;
}
.custom-theme-btn:hover {
  background-position: right center;
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(255, 94, 152, 0.35) !important;
}

/* Custom Inputs */
.custom-input :deep(.q-field__control:before) {
  border-color: var(--border-color);
  transition: border-color 0.3s ease;
  border-radius: 10px;
}
.custom-input :deep(.q-field__control:hover:before) {
  border-color: #ff5e98 !important;
}
.custom-input :deep(.q-field__control:after) {
  border-color: #b864ff;
  border-width: 2px;
  border-radius: 10px;
}

/* Social Login Buttons Robust Styling */
.social-btn {
  position: relative;
  height: 48px;
  border-radius: 8px;
  padding: 0;
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.2s;
}

.social-btn:hover {
  transform: translateY(-2px);
}

/* Ensure inner content takes full width */
.social-btn :deep(.q-btn__content) {
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
}

.social-icon {
  position: absolute !important;
  left: 16px !important;
  top: 50% !important;
  transform: translateY(-50%) !important;
  width: 24px;
  height: 24px;
  font-size: 24px; /* specifically for q-icon */
}

.social-text {
  font-size: 15px;
  font-weight: bold;
}

.google-btn {
  background-color: white;
  color: #444;
  border: 1px solid #dadce0;
}

.google-btn:hover { 
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15); 
  border-color: #c2c7d0; 
}

.discord-btn {
  background-color: #5865F2;
  color: white;
}

.discord-btn:hover { 
  box-shadow: 0 4px 12px rgba(88, 101, 242, 0.4); 
}

.x-btn {
  background-color: #0f1419;
  color: white;
}

body.body--dark .x-btn {
  background-color: #1d2126;
  border: 1px solid #333;
}

.x-btn:hover { 
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4); 
}

.social-login-container {
  max-width: 400px;
  margin: 0 auto;
}

.social-login-container .q-btn {
  height: 48px;
  font-size: 14px;
}

/* Links */
.login-link {
  color: #ff5e98;
  text-decoration: none;
  transition: color 0.2s ease;
}
.login-link:hover {
  color: #b864ff;
  text-decoration: underline;
}

.transition-theme {
  transition:
    background-color 0.3s ease,
    border-color 0.3s ease,
    color 0.3s ease,
    box-shadow 0.3s ease;
}
</style>
