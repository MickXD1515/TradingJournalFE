import { defineStore } from 'pinia';

export const useLanguageStore = defineStore('language', {
  state: () => ({
    currentLanguage: 'th', // 'th' หรือ 'en'
  }),

  getters: {
    isThai: (state) => state.currentLanguage === 'th',
    isEnglish: (state) => state.currentLanguage === 'en',
  },

  actions: {
    setLanguage(language: 'th' | 'en') {
      this.currentLanguage = language;
      localStorage.setItem('language', language);
    },

    toggleLanguage() {
      this.currentLanguage = this.currentLanguage === 'th' ? 'en' : 'th';
      localStorage.setItem('language', this.currentLanguage);
    },

    initializeLanguage() {
      const savedLanguage = localStorage.getItem('language');
      if (savedLanguage && (savedLanguage === 'th' || savedLanguage === 'en')) {
        this.currentLanguage = savedLanguage;
      } else {
        // ตรวจสอบภาษาเบราว์เซอร์
        const browserLang = navigator.language.toLowerCase();
        if (browserLang.includes('th')) {
          this.currentLanguage = 'th';
        } else {
          this.currentLanguage = 'en';
        }
      }
    },
  },
});
