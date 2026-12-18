import { useEffect, useRef } from 'react';
import { TUIMessageBox, t, useUIConfig } from '@tencentcloud/roomkit-web-react';
import { LoginEvent, useLoginState } from 'tuikit-atomicx-react/room';
import { useLocation, useNavigate } from 'react-router-dom';
import { endSession } from './features/Login';
import type { SessionEndReason } from './features/Login';
import { RouterView } from './router/index';
import type { RouterViewProps } from './router/index';
import './App.scss';

const EXIT_OVERLAY_TARGET = 'body';
export const THEME_STORAGE_KEY = 'tuiRoom-theme';

export function App(props: RouterViewProps) {
  const { uiConfig } = useUIConfig();
  const { subscribeEvent, unsubscribeEvent } = useLoginState();
  const navigate = useNavigate();
  const location = useLocation();
  const initialThemeRef = useRef(uiConfig.theme);

  // Mirrors a non-immediate watch: only real theme changes are persisted.
  useEffect(() => {
    if (uiConfig.theme === initialThemeRef.current) {
      return;
    }
    initialThemeRef.current = uiConfig.theme;
    localStorage.setItem(THEME_STORAGE_KEY, uiConfig.theme);
  }, [uiConfig.theme]);

  const latestRef = useRef({ navigate, path: location.pathname });
  latestRef.current = { navigate, path: location.pathname };

  useEffect(() => {
    function goToLogin(reason: SessionEndReason) {
      endSession(reason);
      if (latestRef.current.path !== '/login') {
        latestRef.current.navigate({ pathname: '/login' }, { replace: true });
      }
    }

    function onLoginExpired() {
      TUIMessageBox.alert({
        title: t('Login.Expired'),
        message: t('Login.ExpiredDescription'),
        appendTo: EXIT_OVERLAY_TARGET,
      });
      goToLogin('expired');
    }

    function onKickedOffline() {
      TUIMessageBox.alert({
        title: t('Login.KickedOffline'),
        message: t('Login.KickedOfflineDescription'),
        appendTo: EXIT_OVERLAY_TARGET,
      });
      goToLogin('kicked');
    }

    subscribeEvent(LoginEvent.onLoginExpired, onLoginExpired);
    subscribeEvent(LoginEvent.onKickedOffline, onKickedOffline);
    return () => {
      unsubscribeEvent(LoginEvent.onLoginExpired, onLoginExpired);
      unsubscribeEvent(LoginEvent.onKickedOffline, onKickedOffline);
    };
  }, []);

  return (
    <div id="app">
      <RouterView {...props} />
    </div>
  );
}

export default App;
