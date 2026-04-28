import { boot } from 'quasar/wrappers';

import { createPinia } from 'pinia';

export default boot(({ app }) => {
  // ตรวจสอบว่ามี Pinia อยู่แล้วหรือไม่
  if (!app.config.globalProperties.$pinia) {
    const pinia = createPinia();
    app.use(pinia);
    app.config.globalProperties.$pinia = pinia;
  }
});