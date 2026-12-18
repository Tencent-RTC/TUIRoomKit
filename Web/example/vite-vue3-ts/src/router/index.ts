import { createRouter, createWebHashHistory } from 'vue-router';
import Login from '@/views/login/LoginView.vue';
import { hasSession } from '../features/Login';

const routes = [
  {
    path: '/',
    redirect: '/home',
  },
  {
    path: '/login',
    component: Login,
  },
  {
    path: '/home',
    component: () => import('@/views/home/HomeView.vue'),
  },
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
});

let autoLogin: (() => Promise<boolean>) | null = null;

/** Lets the entry plug in auto login, so a remembered user skips the login page. The open source build has none. */
export function setAutoLogin(handler: () => Promise<boolean>): void {
  autoLogin = handler;
}

router.beforeEach(async (to, from, next) => {
  const isLoggedIn = hasSession() || Boolean(await autoLogin?.());
  if (to.path === '/login') {
    if (isLoggedIn) {
      next({ path: '/home', replace: true });
      return;
    }
    next();
    return;
  }
  if (!isLoggedIn) {
    next({ path: '/login', query: { redirect: to.fullPath }, replace: true });
    return;
  }
  next();
});

export default router;
