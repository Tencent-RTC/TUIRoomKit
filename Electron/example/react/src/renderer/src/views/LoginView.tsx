import { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { TUIButton, useI18n } from '@tencentcloud/roomkit-electron-react';
import { LoginPage } from '../features/Login/LoginPage';
import { LoginAgreement } from '../features/Login/LoginAgreement';
import { LoginField } from '../features/Login/LoginField';
import { SDKAppID, generateUserSig, isCredentialsConfigured } from '../config/genTestUserSig';
import { loginText } from '../i18n/login';
import { clearUserInfo, login, writeUserInfo } from '../session';

const USER_ID_PATTERN = /^[A-Za-z0-9_-]{1,32}$/;

interface LoginErrors {
  userId?: string;
  agreement?: string;
  form?: string;
}

export function LoginView() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { language } = useI18n();
  const text = loginText(language);
  const [userId, setUserId] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [errors, setErrors] = useState<LoginErrors>({});

  async function submit() {
    if (submittingRef.current) {
      return;
    }
    const next: LoginErrors = {};
    const userID = userId.trim();
    if (!userID) {
      next.userId = text.userIdRequired;
    } else if (!USER_ID_PATTERN.test(userID)) {
      next.userId = text.userIdInvalid;
    }
    if (!agreed) {
      next.agreement = text.agreementRequired;
    }
    if (!isCredentialsConfigured()) {
      next.form = text.configMissing;
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      writeUserInfo({ SDKAppID, userID, userSig: generateUserSig(userID) });
      await login();
      const redirect = searchParams.get('redirect');
      navigate(redirect || '/home', { replace: true });
    } catch (error) {
      console.error('[LoginView] sign-in failed:', error);
      clearUserInfo();
      setErrors({ form: text.loginFailed });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <LoginPage>
      <form
        className="login-form"
        onSubmit={event => {
          event.preventDefault();
          void submit();
        }}
      >
        <LoginField label={text.userIdLabel} error={errors.userId}>
          <input
            id="login-user-id"
            aria-label="user-id"
            className={`login-input${errors.userId ? ' is-error' : ''}`}
            value={userId}
            placeholder={text.userIdPlaceholder}
            autoComplete="off"
            onChange={event => {
              setUserId(event.target.value);
              setErrors(previous => ({ ...previous, userId: undefined }));
            }}
          />
        </LoginField>

        <TUIButton
          className="login-submit"
          variant="primary"
          size="lg"
          block
          loading={submitting}
          aria-label="login"
          onClick={() => { void submit(); }}
        >
          {submitting ? text.submitting : text.submit}
        </TUIButton>

        <LoginAgreement
          checked={agreed}
          error={errors.agreement}
          text={text}
          onToggle={() => {
            setAgreed(previous => !previous);
            setErrors(previous => ({ ...previous, agreement: undefined }));
          }}
        />
        {errors.form && <p className="login-form-error">{errors.form}</p>}
      </form>
    </LoginPage>
  );
}

export default LoginView;
