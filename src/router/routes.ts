import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('layouts/AuthLayout.vue'),
    children: [
      { path: '', redirect: '/login' },
      { path: 'Login', component: () => import('pages/LoginPage.vue') },
      { path: 'Register', component: () => import('pages/RegisterPage.vue') },
    ],
  },
  {
    path: '/',
    component: () => import('layouts/MainLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: 'Dashboard', component: () => import('pages/DashboardPage.vue') },
      { path: 'Portfolio', component: () => import('pages/PortfolioPage.vue') },
      { path: 'Upgrade', component: () => import('pages/UpgradePage.vue') },
      { path: 'Analytics', component: () => import('pages/AnalyticsPage.vue') },
      { path: 'Record', component: () => import('pages/RecordPage.vue') },
      { path: 'Assets', component: () => import('pages/AssetsPage.vue') },
      { path: 'Goals', component: () => import('pages/GoalsPage.vue') },
      { path: 'News', component: () => import('pages/NewsPage.vue') },
      { path: 'Classroom', component: () => import('pages/ClassroomPage.vue') },
      { path: 'Discover', component: () => import('pages/DiscoverPage.vue') },
    ],
  },

  {
    path: '/auth/callback',
    component: () => import('pages/AuthCallback.vue')
  },
  {
    path: '/:catchAll(.*)*',
    component: () => import('pages/ErrorNotFound.vue'),
  },
];

export default routes;
