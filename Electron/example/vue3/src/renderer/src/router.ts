import { createRouter, createWebHashHistory } from 'vue-router';
import { hasCredentials } from './session';
import ConferencePage from './views/ConferencePage.vue';
import HomeView from './views/HomeView.vue';
import LoginView from './views/LoginView.vue';

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/home' },
    { path: '/login', component: LoginView },
    { path: '/home', component: HomeView },
    { path: '/conference', component: ConferencePage },
  ],
});

router.beforeEach((to) => {
  if (to.path !== '/login' && !hasCredentials()) {
    return '/login';
  }
  return true;
});
