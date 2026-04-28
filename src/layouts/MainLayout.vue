<template>
  <q-layout view="lHh Lpr lFf">
    <q-header class="custom-header" bordered>
      <q-toolbar style="height: 100%">
        <!-- Mobile menu button -->
        <q-btn
          v-show="$q.screen.lt.md"
          flat
          dense
          round
          icon="menu_open"
          class="menu-btn mobile-menu-btn"
          @click="leftDrawerOpen = !leftDrawerOpen"
        >
          <q-tooltip> Open sidebar </q-tooltip>
        </q-btn>

        <q-toolbar-title class="text-weight-bolder tracking-tight">
          <div class="row items-center">
            <q-icon 
              name="candlestick_chart" 
              size="24px" 
              class="q-mr-sm"
              color="primary"
            />
            <span class="app-title">
              {{ languageStore.isThai ? 'Trading Journal' : 'Trading Journal' }}
            </span>
          </div>
        </q-toolbar-title>

        <!-- Language Toggle Button -->
        <q-btn
          flat
          dense
          round
          class="language-toggle-btn"
          :icon="languageStore.isThai ? 'translate' : 'language'"
          @click="toggleLanguage"
        >
          <q-tooltip class="bg-grey-9 text-white shadow-4">
            {{ languageStore.isThai ? 'Switch to English' : 'Switch to Thai' }}
          </q-tooltip>
        </q-btn>

        <!-- Privacy Mode Toggle Button -->
        <q-btn
          flat
          dense
          round
          class="privacy-toggle-btn"
          :icon="settingsStore.isPrivacyMode ? 'visibility_off' : 'visibility'"
          :color="settingsStore.isPrivacyMode ? 'warning' : 'grey-6'"
          @click="settingsStore.togglePrivacy"
        >
          <q-tooltip class="bg-grey-9 text-white shadow-4">
            {{ settingsStore.isPrivacyMode ? 'Disable Privacy Mode' : 'Enable Privacy Mode' }}
          </q-tooltip>
        </q-btn>
      </q-toolbar>
    </q-header>

    <q-drawer
      v-model="leftDrawerOpen"
      show-if-above
      bordered
      class="custom-drawer"
      :width="260"
      :mini="miniState"
      :mini-width="80"
    >
      <div class="column full-height">
        <!-- HEADER -->
        <div class="drawer-header row items-center justify-between q-px-md">
          <div class="row items-center">
            <!-- LOGO / MENU SWITCH -->
            <div
              class="icon-box flex flex-center cursor-pointer"
              @mouseenter="logoHover = true"
              @mouseleave="logoHover = false"
              @click="handleLogoClick"
            >
              <q-icon
                :name="
                  miniState ? (logoHover ? 'menu_open' : 'candlestick_chart') : 'candlestick_chart'
                "
                color="primary"
                size="20px"
              />

              <q-tooltip v-if="miniState"> Open sidebar </q-tooltip>
            </div>

            <div
              v-show="!miniState"
              class="text-subtitle1 text-weight-bolder text-main tracking-tight q-ml-sm"
            >
              Trading Journal
            </div>
          </div>

          <!-- Market Selector Dropdown -->
          <div v-show="!miniState" class="market-selector">
            <q-btn-dropdown
              flat
              dense
              rounded
              color="primary"
              icon="swap_horiz"
              :label="languageStore.isThai ? 'ตลาด' : 'Market'"
              class="market-dropdown"
            >
              <q-list>
                <q-item clickable v-close-popup @click="selectMarket('forex')">
                  <q-item-section avatar>
                    <q-icon name="currency_exchange" color="primary" />
                  </q-item-section>
                  <q-item-section>
                    <q-item-label>{{ languageStore.isThai ? 'Forex' : 'Forex' }}</q-item-label>
                    <q-item-label caption>{{ languageStore.isThai ? 'ตลาดแลกเปลี่ยน' : 'Foreign Exchange' }}</q-item-label>
                  </q-item-section>
                </q-item>
                
                <q-item clickable v-close-popup @click="selectMarket('stocks')">
                  <q-item-section avatar>
                    <q-icon name="trending_up" color="positive" />
                  </q-item-section>
                  <q-item-section>
                    <q-item-label>{{ languageStore.isThai ? 'หุ้น' : 'Stocks' }}</q-item-label>
                    <q-item-label caption>{{ languageStore.isThai ? 'ตลาดหลักทรัพย์' : 'Stock Market' }}</q-item-label>
                  </q-item-section>
                </q-item>
                
                <q-item clickable v-close-popup @click="selectMarket('features')">
                  <q-item-section avatar>
                    <q-icon name="star" color="warning" />
                  </q-item-section>
                  <q-item-section>
                    <q-item-label>{{ languageStore.isThai ? 'ฟีเจอร์' : 'Features' }}</q-item-label>
                    <q-item-label caption>{{ languageStore.isThai ? 'เครื่องมือพิเศษ' : 'Special Tools' }}</q-item-label>
                  </q-item-section>
                </q-item>
              </q-list>
            </q-btn-dropdown>
          </div>

          <q-btn
            v-show="!miniState"
            flat
            dense
            round
            icon="menu_open"
            class="menu-btn"
            @click="toggleMini"
          />
        </div>

        <!-- MENU -->
        <div class="col-grow q-py-md">
          <q-list class="q-px-sm sidebar-list">
            <EssentialLink v-for="link in linksList" :key="link.title" v-bind="link">
              <q-tooltip
                v-if="miniState"
                anchor="center right"
                self="center left"
                class="bg-black text-white"
              >
                {{ link.title }}
              </q-tooltip>
            </EssentialLink>
          </q-list>
        </div>

        <!-- LOGOUT -->
        <div class="q-pb-md">
          <q-separator class="custom-separator q-mb-sm q-mx-md" />

          <q-list class="q-px-sm">
            <q-item
              clickable
              v-ripple
              class="logout-btn q-pa-sm text-negative text-weight-bold"
              @click="handleLogout"
            >
              <q-item-section avatar style="min-width: 40px">
                <q-icon name="logout" size="22px" />

                <q-tooltip
                  v-if="miniState"
                  anchor="center right"
                  self="center left"
                  class="bg-black text-white"
                >
                  Logout
                </q-tooltip>
              </q-item-section>

              <q-item-section v-show="!miniState"> Logout </q-item-section>
            </q-item>
          </q-list>
        </div>
      </div>
    </q-drawer>

    <q-page-container class="page-container">
      <router-view />
    </q-page-container>
  </q-layout>

  <!-- Command Palette Component -->
  <CommandPalette />
  
  <!-- Privacy Mode Component -->
  <PrivacyMode />
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import EssentialLink, { type EssentialLinkProps } from 'components/EssentialLink.vue';
import { useLanguageStore } from 'stores/LanguageStore';
import { useSettingsStore } from 'stores/SettingsStore';
import CommandPalette from 'components/CommandPalette.vue';
import PrivacyMode from 'components/PrivacyMode.vue';
import { useKeyboardShortcuts } from '../composables/useKeyboardShortcuts';

const router = useRouter();
const $q = useQuasar();
const languageStore = useLanguageStore();
const settingsStore = useSettingsStore();

const linksList: EssentialLinkProps[] = [
  { title: 'Dashboard', icon: 'space_dashboard', link: 'Dashboard' },

  { title: 'Portfolios', icon: 'account_balance', link: 'Portfolio' },

  { title: 'Record', icon: 'add_circle', link: 'Record' },

  { title: 'Assets', icon: 'account_balance_wallet', link: 'Assets' },

  { title: 'Analytics', icon: 'insights', link: 'Analytics' },

  { title: 'News', icon: 'article', link: 'News' },

  { title: 'Classroom', icon: 'school', link: 'Classroom' },
];

function handleLogoClick() {
  // ถ้า mini → เปิด sidebar
  if (miniState.value) {
    miniState.value = false;
    leftDrawerOpen.value = true;
  }

  // ถ้า sidebar ปิด (มือถือ)
  else {
    leftDrawerOpen.value = !leftDrawerOpen.value;
  }
}
const leftDrawerOpen = ref(true);

const miniState = ref(false);

const logoHover = ref(false);

function toggleMini() {
  miniState.value = !miniState.value;
}

function toggleLanguage() {
  languageStore.toggleLanguage();
}

// Initialize keyboard shortcuts
useKeyboardShortcuts();

function handleLogout() {
  // 1. เตะ Token ทิ้ง และล้าง LocalStorage ทั้งหมด
  const savedDarkMode = localStorage.getItem('darkMode');

  // 2. ทิ้งระเบิด ล้างข้อมูลเก่าๆ ให้เกลี้ยง
  localStorage.clear();

  // 3. คืนค่า darkMode ถ้ามี
  if (savedDarkMode) {
    localStorage.setItem('darkMode', savedDarkMode);
  }

  // 4. ไปหน้า login
  void router.push('/Login');
}

// Market selection function
const selectMarket = (market: 'forex' | 'stocks' | 'features') => {
  console.log(`Selected market: ${market}`);
  
  // Navigate to respective pages
  switch (market) {
    case 'forex':
      void router.push('/Assets');
      break;
    case 'stocks':
      void router.push('/Record');
      break;
    case 'features':
      void router.push('/Analytics');
      break;
  }
};

onMounted(() => {
  languageStore.initializeLanguage();
});
</script>

<style>
/* ==========================================================
   CSS Variables (ปรับให้ตรงกับหน้า Dashboard & Analytics 100%)
========================================================== */
.q-layout {
  --bg-header: #ffffff;
  --bg-drawer: #ffffff; /* พื้นหลัง Sidebar สีเดียวกับการ์ด */
  --bg-page: #f8fafc; /* พื้นหลังของหน้าจอ */
  --text-main: #1e293b;
  --text-muted: #64748b;
  --border-color: #e2e8f0;
  --item-hover: #f1f5f9;
  --gradient-primary: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  --gradient-secondary: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);

  background-color: var(--bg-page);
  transition: all 0.3s ease;
}

.body--dark .q-layout {
  --bg-header: #1e293b;
  --bg-drawer: #1e293b;
  --bg-page: #0f172a;
  --text-main: #f8fafc;
  --text-muted: #94a3b8;
  --border-color: #334155;
  --item-hover: #334155;
  --gradient-primary: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  --gradient-secondary: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
}

/* ==========================================================
   Header Styles
========================================================== */
.custom-header {
  background: var(--bg-header) !important;
  color: var(--text-main) !important;
  border-bottom: 1px solid var(--border-color) !important;
  height: 64px;
  backdrop-filter: blur(10px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.app-title {
  font-size: 20px;
  font-weight: 600;
  background: var(--gradient-primary);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  text-fill-color: transparent;
}

.menu-btn,
.theme-toggle-btn,
.language-toggle-btn,
.privacy-toggle-btn {
  color: var(--text-muted);
  transition: color 0.2s ease;
}

.menu-btn:hover,
.theme-toggle-btn:hover,
.language-toggle-btn:hover,
.privacy-toggle-btn:hover {
  color: var(--text-main);
  background-color: var(--item-hover);
}

.privacy-toggle-btn.q-btn--active {
  color: var(--q-color-warning) !important;
}

/* ==========================================================
   Drawer (Sidebar) Styles
========================================================== */
.custom-drawer {
  background-color: var(--bg-drawer) !important;
  border-right: 1px solid var(--border-color) !important;
}
.q-drawer--mini .menu-btn {
  position: absolute;
  right: 6px;
}
/* ส่วนหัว Sidebar ที่สูงเท่ากับ Header เป๊ะๆ */
.drawer-header {
  height: 64px;
  border-bottom: 1px solid var(--border-color);
  background-color: transparent;

  padding-left: 14px;
  padding-right: 8px;
}

.q-drawer--mini .drawer-header {
  justify-content: center !important;
}
.icon-box {
  background: var(--gradient-primary);
  width: 34px;
  height: 34px;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
  transition: all 0.3s ease;
}

.icon-box:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(102, 126, 234, 0.4);
}

.page-container {
  background-color: var(--bg-page);
}

.custom-separator {
  background-color: var(--border-color);
  opacity: 0.8;
}

/* Typography Utilities */
.text-main {
  color: var(--text-main) !important;
}
.text-muted {
  color: var(--text-muted) !important;
}
.tracking-tight {
  letter-spacing: -0.02em;
}

/* ==========================================================
   Menu Items Customization
========================================================== */
.sidebar-list .q-item {
  border-radius: 12px !important;
  margin-bottom: 6px;
  min-height: 44px !important;
  padding: 8px 16px;
  color: var(--text-muted);
  transition: all 0.2s ease;
  font-weight: 500;
  border: 1px solid transparent;
}

.sidebar-list .q-item:hover {
  background-color: var(--item-hover);
  color: var(--text-main);
  border-color: var(--border-color);
  transform: translateX(4px);
}

.sidebar-list .q-item.q-router-link--exact-active {
  background: var(--gradient-primary);
  color: #ffffff;
  font-weight: 700;
  border-color: transparent;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

/* ==========================================================
   Logout Button
========================================================== */
.logout-btn {
  border-radius: 12px !important;
  min-height: 44px !important;
  padding: 8px 16px;
  background: var(--gradient-secondary);
  color: #ffffff !important;
  border: 1px solid transparent;
  transition: all 0.2s ease;
}

.logout-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(240, 147, 251, 0.4);
}
</style>
