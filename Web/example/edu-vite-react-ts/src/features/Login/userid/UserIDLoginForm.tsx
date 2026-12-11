import type { FormEvent } from 'react';
import { TUIButton, TUICheckbox, TUIInput, useI18n } from '@tencentcloud/roomkit-web-react';
import LoginAgreement from '../components/LoginAgreement';
import LoginField from '../components/LoginField';
import type { LoginHandler } from '../types';
import { useUserIDLogin } from './useUserIDLogin';
import '../styles/form.scss';

interface UserIDLoginFormProps {
  sdkAppId: number;
  generateUserSig: (userID: string) => string | Promise<string>;
  onLogin: LoginHandler;
  /** Shows "stay signed in for 30 days"; off for the GitHub demo. */
  isAutoLoginEnabled?: boolean;
}

export function UserIDLoginForm({ sdkAppId, generateUserSig, onLogin, isAutoLoginEnabled = false }: UserIDLoginFormProps) {
  const { t } = useI18n();
  const {
    form,
    errors,
    agreementShakeCount,
    isSubmitting,
    submit,
    toggleAgreement,
    setAutoLoginChecked,
    updateUserID,
  } = useUserIDLogin(sdkAppId, generateUserSig, onLogin, isAutoLoginEnabled);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit();
  }

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      <LoginField label="UserID" error={errors.userID}>
        <TUIInput
          modelValue={form.userID}
          status={errors.userID ? 'error' : 'default'}
          placeholder={t('Login.UserIdPlaceholder')}
          onInput={value => updateUserID(String(value ?? ''))}
        />
      </LoginField>
      <div className="login-options">
        {isAutoLoginEnabled && (
          <TUICheckbox className="login-auto-check" modelValue={form.isAutoLoginChecked} onUpdateModelValue={setAutoLoginChecked}>
            {t('Login.AutoLogin')}
          </TUICheckbox>
        )}
        <LoginAgreement checked={form.checked} shakeCount={agreementShakeCount} onToggle={toggleAgreement} />
      </div>
      <TUIButton className="login-submit" variant="primary" nativeType="submit" block disabled={isSubmitting}>
        {isSubmitting ? t('Login.Logging') : t('Login.Title')}
      </TUIButton>
    </form>
  );
}

export default UserIDLoginForm;
