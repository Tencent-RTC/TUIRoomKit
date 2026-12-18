import { reactive, ref } from 'vue';
import { TUIToast, useI18n } from '@tencentcloud/roomkit-web-vue3';
import type { LoginHandler } from '../types';

const USER_ID_PATTERN = /^[A-Za-z0-9_-]{1,32}$/;

export function useUserIDLogin(
  SDKAppID: number,
  generateUserSig: (userID: string) => string | Promise<string>,
  onLogin: LoginHandler,
  isAutoLoginEnabled: boolean,
) {
  const { t } = useI18n();

  const form = reactive({ userID: '', checked: false, isAutoLoginChecked: false });
  const errors = reactive({ userID: '' });
  const agreementShakeCount = ref(0);
  const isSubmitting = ref(false);

  async function loginWithUserID(userID: string): Promise<void> {
    isSubmitting.value = true;
    try {
      const userSig = await generateUserSig(userID);
      await onLogin(
        { SDKAppID, userID, userSig: userSig || '' },
        { loginModel: 'userID', remember: isAutoLoginEnabled && form.isAutoLoginChecked },
      );
    } catch (error) {
      console.error('[UserIDLogin] generateUserSig failed:', error);
      TUIToast.error({ message: (error as Error)?.message || t('Login.LoginFailed') });
    } finally {
      isSubmitting.value = false;
    }
  }

  async function submit(): Promise<void> {
    if (isSubmitting.value) {
      return;
    }
    if (!form.checked) {
      agreementShakeCount.value += 1;
      return;
    }
    if (!form.userID) {
      errors.userID = t('Login.UserIdRequired');
      return;
    }
    if (!USER_ID_PATTERN.test(form.userID)) {
      errors.userID = t('Login.UserIdInvalid');
      return;
    }
    errors.userID = '';
    await loginWithUserID(form.userID);
  }

  function toggleAgreement(): void {
    form.checked = !form.checked;
  }

  function clearError(value: string): void {
    if (value) {
      errors.userID = '';
    }
  }

  return {
    form,
    errors,
    agreementShakeCount,
    isSubmitting,
    submit,
    toggleAgreement,
    clearError,
  };
}
