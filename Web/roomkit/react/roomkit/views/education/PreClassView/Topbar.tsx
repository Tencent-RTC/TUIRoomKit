import { useState } from 'react';
import type { ReactNode } from 'react';
import { IconLogout, TUIDialog, TUIPopover, useI18n } from '../../../base';
import eduIconUrl from './assets/roomkit-edu-icon.svg';
import ProfileUserId from './ProfileUserId';
import './Topbar.scss';

interface TopbarProps {
  userName?: string;
  userId?: string;
  avatarUrl?: string;
  actions?: ReactNode;
  onLogout: () => void;
}

export default function Topbar({ userName, userId, avatarUrl, actions, onLogout }: TopbarProps) {
  const { t } = useI18n();
  const [isProfileOpen, setProfileOpen] = useState(false);
  const [isLogoutOpen, setLogoutOpen] = useState(false);
  const displayName = userName || t('Preconference.Welcome');
  const avatar = <span className="preclass-avatar" aria-hidden="true">{avatarUrl ? <img src={avatarUrl} alt="" /> : Array.from(displayName)[0]?.toUpperCase()}</span>;
  return (
    <header className="preclass-topbar">
      <div className="preclass-brand">
        <img className="preclass-brand-mark" src={eduIconUrl} alt="" aria-hidden="true" draggable={false} />
        <span className="preclass-brand-name">
          RoomKit
          <em>· EDU</em>
        </span>
      </div>
      <div className="preclass-topbar-right">
        {actions}
        <TUIPopover
          open={isProfileOpen}
          onUpdateOpen={setProfileOpen}
          placement="bottom-end"
          padded={false}
          offset={8}
          contentSlot={(
            <div className="preclass-profile" role="dialog" aria-label={t('Preclass.Profile')}>
              <div className="preclass-profile-head">
                {avatar}
                <div className="preclass-profile-name">{displayName}</div>
              </div>
              {userId && <ProfileUserId userId={userId} size="sm" />}
              <button
                type="button"
                className="preclass-profile-logout"
                onClick={() => {
                  setProfileOpen(false);
                  setLogoutOpen(true);
                }}
              >
                <IconLogout size={16} />
                {t('Preconference.Logout')}
              </button>
            </div>
          )}
        >
          <button type="button" className={`preclass-who ${isProfileOpen ? 'is-open' : ''}`} aria-haspopup="dialog" aria-expanded={isProfileOpen}>
            {avatar}
            <span className="preclass-who-name">{displayName}</span>
          </button>
        </TUIPopover>
      </div>
      <TUIDialog
        open={isLogoutOpen}
        onUpdateOpen={setLogoutOpen}
        width="380px"
        title={t('Preconference.Logout')}
        confirmText={t('Preconference.Logout')}
        cancelText={t('Preclass.Cancel')}
        onConfirm={() => {
          setLogoutOpen(false);
          onLogout();
        }}
      >
        <p className="preclass-logout-desc">{t('Preclass.LogoutConfirm')}</p>
      </TUIDialog>
    </header>
  );
}
