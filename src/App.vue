<template>
  <router-view />
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useQuasar } from 'quasar';
import { useAuthStore } from 'stores/AuthStore';
import { useLanguageStore } from 'stores/LanguageStore';

const $q = useQuasar();
const auth = useAuthStore();
const languageStore = useLanguageStore();

// เรียกใช้งาน authentication และ language ตอนเปิดเว็บ
// Force dark mode and initialize auth/language on app start
onMounted(() => {
  $q.dark.set(true); // Force dark mode globally
  auth.initializeAuth();
  languageStore.initializeLanguage();
});
</script>
