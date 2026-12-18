import { TUIMessageBox, TUIToast, useI18n } from '@tencentcloud/roomkit-web-react';
import { useLoginState } from 'tuikit-atomicx-react/room';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { SDKAPPID, genTestUserSig } from '../../config/basic-info-config';
import { LoginPage, UserIDLoginForm, startSession } from '../../features/Login';
import type { LoginHandler } from '../../features/Login';

export function LoginView() {
  const { t } = useI18n();
  const { login } = useLoginState();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const redirectAfterLogin = () => {
    const redirect = searchParams.get('redirect');
    if (redirect) {
      navigate(redirect);
      return;
    }
    const query = new URLSearchParams(searchParams);
    const from = query.get('from');
    query.delete('from');
    const search = query.toString();
    navigate({ pathname: from || '/home', search: search ? `?${search}` : '' });
  };

  const handleLogin: LoginHandler = async (userInfo, options) => {
    if (!SDKAPPID) {
      TUIMessageBox.alert({
        title: t('Login.Error'),
        message: t('Login.PleaseConfigureSDKAPPID'),
      });
      return;
    }
    try {
      await login({ sdkAppId: userInfo.SDKAppID, userId: userInfo.userID, userSig: userInfo.userSig });
      startSession(userInfo, options);
      redirectAfterLogin();
    } catch (error) {
      console.error('[Login]', error);
      TUIToast.error({ message: t('Login.LoginFailed') });
    }
  };

  return (
    <LoginPage>
      <UserIDLoginForm sdkAppId={SDKAPPID} generateUserSig={genTestUserSig} onLogin={handleLogin} />
    </LoginPage>
  );
}

export default LoginView;
