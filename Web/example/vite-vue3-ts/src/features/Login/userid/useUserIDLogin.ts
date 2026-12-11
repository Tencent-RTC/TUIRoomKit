import { onMounted, reactive, ref } from 'vue';
import { TUIToast, useI18n } from '@tencentcloud/roomkit-web-vue3';
import { useLoginSession } from '../hooks/useLoginSession';
import type { LoginHandler } from '../types';

const USER_ID_PATTERN = /^[A-Za-z0-9_-]{1,32}$/;

export function useUserIDLogin(
  SDKAppID: number,
  generateUserSig: (userID: string) => string | Promise<string>,
  onLogin: LoginHandler,
  isAutoLoginEnabled: boolean,
) {
  const { t } = useI18n();
  const { autoLoginRecord, login, forgetAutoLogin } = useLoginSession(SDKAppID, 'userID', onLogin);

  const form = reactive({ userID: '', checked: false, isAutoLoginChecked: false });
  const errors = reactive({ userID: '' });
  const agreementShakeCount = ref(0);
  const isSubmitting = ref(false);

  async function loginAs(userID: string, isAutoLoginChecked: boolean): Promise<void> {
    isSubmitting.value = true;
    try {
      const userSig = await generateUserSig(userID);
      await login({ SDKAppID, userID, userSig: userSig || '' }, isAutoLoginChecked);
    } catch (error) {
      console.error('[UserIDLogin] generateUserSig failed:', error);
      forgetAutoLogin();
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
    await loginAs(form.userID, isAutoLoginEnabled && form.isAutoLoginChecked);
  }

  function toggleAgreement(): void {
    form.checked = !form.checked;
  }

  function clearError(value: string): void {
    if (value) {
      errors.userID = '';
    }
  }

  onMounted(() => {
    const record = autoLoginRecord();
    if (isAutoLoginEnabled && record) {
      form.userID = record.userID;
      loginAs(record.userID, true);
    }
  });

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
