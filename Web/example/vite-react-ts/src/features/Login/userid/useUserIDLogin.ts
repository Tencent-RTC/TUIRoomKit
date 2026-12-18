import { useState } from 'react';
import { TUIToast, useI18n } from '@tencentcloud/roomkit-web-react';
import type { LoginHandler } from '../types';

const USER_ID_PATTERN = /^[A-Za-z0-9_-]{1,32}$/;

export function useUserIDLogin(
  SDKAppID: number,
  generateUserSig: (userID: string) => string | Promise<string>,
  onLogin: LoginHandler,
  isAutoLoginEnabled: boolean,
) {
  const { t } = useI18n();

  const [form, setForm] = useState({ userID: '', checked: false, isAutoLoginChecked: false });
  const [errors, setErrors] = useState({ userID: '' });
  const [agreementShakeCount, setAgreementShakeCount] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function loginWithUserID(userID: string): Promise<void> {
    setIsSubmitting(true);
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
      setIsSubmitting(false);
    }
  }

  async function submit(): Promise<void> {
    if (isSubmitting) {
      return;
    }
    if (!form.checked) {
      setAgreementShakeCount(count => count + 1);
      return;
    }
    if (!form.userID) {
      setErrors({ userID: t('Login.UserIdRequired') });
      return;
    }
    if (!USER_ID_PATTERN.test(form.userID)) {
      setErrors({ userID: t('Login.UserIdInvalid') });
      return;
    }
    setErrors({ userID: '' });
    await loginWithUserID(form.userID);
  }

  function toggleAgreement(): void {
    setForm(prev => ({ ...prev, checked: !prev.checked }));
  }

  function setAutoLoginChecked(isAutoLoginChecked: boolean): void {
    setForm(prev => ({ ...prev, isAutoLoginChecked }));
  }

  function updateUserID(value: string): void {
    setForm(prev => ({ ...prev, userID: value }));
    if (value) {
      setErrors({ userID: '' });
    }
  }

  return {
    form,
    errors,
    agreementShakeCount,
    isSubmitting,
    submit,
    toggleAgreement,
    setAutoLoginChecked,
    updateUserID,
  };
}
