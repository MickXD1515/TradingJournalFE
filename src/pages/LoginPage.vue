<template>
  <q-page padding class="dashboard-page flex flex-center">
    <q-card class="auth-card dash-card transition-theme" flat>
      <div class="rainbow-bar"></div>

      <q-card-section class="q-pa-xl">
        <div class="text-center q-mb-xl">
          <div class="logo-box q-mb-md shadow-3">
            <q-icon name="fa-solid fa-shapes" size="28px" />
          </div>
          <div class="text-h4 text-weight-bolder dash-text-main q-mb-sm">{{ languageStore.isThai ? 'ยินดีต้อนรับ' : 'Welcome' }}</div>
          <div class="text-subtitle1 dash-text-muted">{{ languageStore.isThai ? 'เข้าสู่ระบบเพื่อจัดการพอร์ตของคุณ' : 'Log in to continue tracking your trades.' }}</div>
        </div>

        <q-form @submit.prevent="handleLogin" class="q-gutter-y-md">
          <div>
            <div class="text-subtitle2 q-mb-xs dash-text-muted text-weight-bold">{{ languageStore.isThai ? 'อีเมล' : 'Email' }}</div>
            <q-input
              v-model="email"
              type="email"
              outlined
              dense
              :dark="$q.dark.isActive"
              class="custom-input"
              :placeholder="languageStore.isThai ? 'example@mail.com' : 'example@mail.com'"
              hide-bottom-space
            >
              <template v-slot:prepend>
                <q-icon name="email" :color="$q.dark.isActive ? 'grey-5' : 'grey-7'" size="xs" />
              </template>
            </q-input>
          </div>

          <div>
            <div class="text-subtitle2 q-mb-xs dash-text-muted text-weight-bold">{{ languageStore.isThai ? 'รหัสผ่าน' : 'Password' }}</div>
            <q-input
              v-model="password"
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

          <div v-if="error" class="text-negative text-center text-weight-medium q-mt-sm">
            <q-icon name="error_outline" class="q-mr-xs" />
            {{ error }}
          </div>

          <q-btn
            type="submit"
            unelevated
            rounded
            :label="languageStore.isThai ? 'เข้าสู่ระบบ' : 'Log In'"
            class="full-width custom-theme-btn text-white text-weight-bold q-py-sm shadow-3 q-mt-lg"
            :loading="auth.loading"
          >
            <template v-slot:loading>
              <q-spinner-dots class="on-left" />
              {{ languageStore.isThai ? 'กำลังเข้าสู่ระบบ...' : 'Logging in...' }}
            </template>
          </q-btn>
        </q-form>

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
          {{ languageStore.isThai ? 'ยังไม่มีบัญชี?' : "Don't have an account?" }}
          <router-link to="/register" class="auth-link text-weight-bold q-ml-xs">
            {{ languageStore.isThai ? 'สร้างบัญชี' : 'Create an account' }}
          </router-link>
        </div>
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from 'stores/AuthStore';
import { useLanguageStore } from 'stores/LanguageStore';
import { useQuasar } from 'quasar';
import { googleTokenLogin } from 'vue3-google-login';

const $q = useQuasar();
const languageStore = useLanguageStore();
const email = ref('');
const password = ref('');
const error = ref('');

const router = useRouter();
const auth = useAuthStore();

const handleLogin = async () => {
  error.value = '';

  if (!email.value || !password.value) {
    error.value = 'Please enter both email and password.';
    return;
  }

  try {
    await auth.login(email.value, password.value);

    $q.notify({
      type: 'positive',
      message: 'Logged in successfully!',
      position: 'top',
    });

    await router.push('/Upgrade?onboarding=true');
  } catch (e: unknown) {
    if (e instanceof Error) {
      error.value = e.message;
    } else {
      error.value = 'Login failed. Please check your credentials.';
    }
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

// Note: Actual OAuth flows require redirecting to provider's URL to get an access token.
// This is setup for when user clicks the button.
const initiateDiscordLogin = () => {
  const clientId = process.env.VITE_DISCORD_CLIENT_ID || '';
  const redirectUri = encodeURIComponent(window.location.origin + '/auth/callback');
  // Redirect to Discord OAuth URL (Implicit Grant for simplicity)
  window.location.href = `https://discord.com/api/oauth2/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=token&scope=identify%20email`;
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
  $q.notify({ type: 'info', message: 'X (Twitter) login requires PKCE OAuth 2.0 setup. Coming soon!', position: 'top' });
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

/* Logo Box */
.logo-box {
  width: 64px;
  height: 64px;
  background: linear-gradient(135deg, #b864ff 0%, #ff5e98 100%);
  border-radius: 18px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  transition: transform 0.3s ease;
}
.logo-box:hover {
  transform: scale(1.05) rotate(5deg);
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
.custom-input :deep(.q-field__control:after) {
  border-color: #b864ff;
  border-width: 2px;
  border-radius: 10px;
}

/* Links */
.auth-link {
  color: #ff5e98;
  text-decoration: none;
  transition: color 0.2s ease;
}
.auth-link:hover {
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
