<template>
  <q-page class="flex flex-center bg-dark text-white">
    <div class="text-center">
      <q-spinner-dots size="50px" color="primary" />
      <h2 class="text-h6 q-mt-md">Authenticating...</h2>
      <p class="text-caption text-grey">Please wait while we log you in.</p>
    </div>
  </q-page>
</template>

<script setup lang="ts">
  import { onMounted } from 'vue';
  import { useRouter } from 'vue-router';
  import { useAuthStore } from 'stores/AuthStore';
  import { useQuasar } from 'quasar';

  const router = useRouter();
  const authStore = useAuthStore();
  const $q = useQuasar();

  onMounted(async () => {
    const hash = window.location.hash.substring(1);
    const params = new URLSearchParams(hash);
    const accessToken = params.get('access_token');

    if (accessToken) {
      try {
        await authStore.loginWithDiscord(accessToken);
        $q.notify({ type: 'positive', message: 'Login Successful!', position: 'top' });
        void router.push('/Dashboard');
      } catch {
        $q.notify({ type: 'negative', message: 'Login Failed', position: 'top' });
        void router.push('/Login');
      }
    } else {
      void router.push('/Login');
    }
  });
</script>

<style scoped>
.auth-callback-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #1a1a2e 0%, #2d3748 100%);
}
</style>
