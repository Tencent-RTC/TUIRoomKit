import { onBeforeUnmount, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { LoginEvent, LoginStore } from 'tuikit-atomicx-vue3-electron';
import { TUIMessageBox, t } from '@tencentcloud/roomkit-electron-vue3';
import { hasCredentials, logout } from './session';

export function useLoginInvalidation(): void {
  const router = useRouter();
  const { subscribeEvent, unsubscribeEvent } = LoginStore;
  let isTerminating = false;

  function terminate(title: string, message: string): void {
    if (isTerminating || !hasCredentials()) {
      return;
    }
    isTerminating = true;
    TUIMessageBox.alert({ title, message, appendTo: 'body' });
    void (async () => {
      try {
        await router.replace('/login');
      } catch (error) {
        console.error('[LoginInvalidation] failed to open login page:', error);
      }
      try {
        await logout();
      } catch (error) {
        console.error('[LoginInvalidation] failed to destroy session:', error);
      } finally {
        isTerminating = false;
      }
    })();
  }

  const handleKickedOffline = () => terminate(t('Login.KickedOffline'), t('Login.KickedOfflineDescription'));
  const handleLoginExpired = () => terminate(t('Login.Expired'), t('Login.ExpiredDescription'));

  onMounted(() => {
    subscribeEvent(LoginEvent.KICKED_OFFLINE, handleKickedOffline);
    subscribeEvent(LoginEvent.LOGIN_EXPIRED, handleLoginExpired);
  });

  onBeforeUnmount(() => {
    unsubscribeEvent(LoginEvent.KICKED_OFFLINE, handleKickedOffline);
    unsubscribeEvent(LoginEvent.LOGIN_EXPIRED, handleLoginExpired);
  });
}
