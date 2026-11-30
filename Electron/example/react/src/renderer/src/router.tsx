import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { HashRouter, Navigate, Route, Routes, createSearchParams, useLocation, useNavigate } from 'react-router-dom';
import { LoginEvent, LoginStore } from 'tuikit-atomicx-react-electron';
import { TUIMessageBox, t } from '@tencentcloud/roomkit-electron-react';
import { hasCredentials, logout } from './session';
import { ConferencePage } from './views/ConferencePage';
import { HomeView } from './views/HomeView';
import { LoginView } from './views/LoginView';

/** Keeps the original destination in the query so login can return to it. */
export function LoginGuard({ children }: { children: ReactNode }) {
  const location = useLocation();
  if (!hasCredentials()) {
    const fullPath = `${location.pathname}${location.search}${location.hash}`;
    return (
      <Navigate
        to={{ pathname: '/login', search: `?${createSearchParams({ redirect: fullPath })}` }}
        replace
      />
    );
  }
  return <>{children}</>;
}

function RootRedirect() {
  const location = useLocation();
  return <Navigate to={{ pathname: '/home', search: location.search, hash: location.hash }} replace />;
}

function LoginInvalidationHandler() {
  const navigate = useNavigate();
  const isTerminatingRef = useRef(false);

  useEffect(() => {
    function terminate(title: string, message: string): void {
      if (isTerminatingRef.current || !hasCredentials()) {
        return;
      }
      isTerminatingRef.current = true;
      TUIMessageBox.alert({ title, message, appendTo: 'body' });
      navigate('/login', { replace: true });
      void logout()
        .catch(error => console.error('[LoginInvalidation] failed to destroy session:', error))
        .finally(() => { isTerminatingRef.current = false; });
    }

    const handleKickedOffline = () => terminate(t('Login.KickedOffline'), t('Login.KickedOfflineDescription'));
    const handleLoginExpired = () => terminate(t('Login.Expired'), t('Login.ExpiredDescription'));
    LoginStore.subscribeEvent(LoginEvent.KICKED_OFFLINE, handleKickedOffline);
    LoginStore.subscribeEvent(LoginEvent.LOGIN_EXPIRED, handleLoginExpired);
    return () => {
      LoginStore.unsubscribeEvent(LoginEvent.KICKED_OFFLINE, handleKickedOffline);
      LoginStore.unsubscribeEvent(LoginEvent.LOGIN_EXPIRED, handleLoginExpired);
    };
  }, [navigate]);

  return null;
}

export function RouterView() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginView />} />
      <Route path="/home" element={<LoginGuard><HomeView /></LoginGuard>} />
      <Route path="/conference" element={<LoginGuard><ConferencePage /></LoginGuard>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function AppRouter() {
  return (
    <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <LoginInvalidationHandler />
      <RouterView />
    </HashRouter>
  );
}
