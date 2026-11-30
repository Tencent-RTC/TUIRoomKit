import type { ReactNode } from 'react';
import { RoomKitProvider, TUIButton, useI18n } from '@tencentcloud/roomkit-electron-react';
import loginArtSvg from '../../assets/login-art.svg?raw';
import logoUrl from '../../assets/logo.png';
import { loginText } from '../../i18n/login';
import './LoginPage.scss';

const LANGUAGE_STORAGE_KEY = 'tuiRoom-language';

export function LoginPage({ children }: { children?: ReactNode }) {
  const { language, setLanguage } = useI18n();
  const text = loginText(language);

  function toggleLanguage() {
    const next = language === 'en-US' ? 'zh-CN' : 'en-US';
    setLanguage(next);
    localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
  }

  return (
    <RoomKitProvider className="login-host">
      <div className="login-page">
        <TUIButton className="login-page-language" size="sm" onClick={toggleLanguage}>
          {language === 'en-US' ? 'English' : '中文'}
        </TUIButton>
        <aside className="login-page-stage">
          <div className="login-page-stage-inner">
            <div className="login-page-mark">
              <img className="login-page-logo" src={logoUrl} alt="" width={28} height={21} draggable={false} />
              <span>TUIRoomKit</span>
            </div>
            <p className="login-page-brand">{text.brandLine}</p>
            <span
              className="login-page-art"
              aria-hidden="true"
              dangerouslySetInnerHTML={{ __html: loginArtSvg }}
            />
          </div>
        </aside>
        <section className="login-page-card">
          <div className="login-page-mark login-page-card-mark">
            <img className="login-page-logo" src={logoUrl} alt="" width={28} height={21} draggable={false} />
            <span>TUIRoomKit</span>
          </div>
          <h1 className="login-page-title">{text.title}</h1>
          <p className="login-page-lead">{text.leadUserId}</p>
          <div className="login-page-body">{children}</div>
        </section>
      </div>
    </RoomKitProvider>
  );
}

export default LoginPage;
