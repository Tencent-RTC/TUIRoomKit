import { useEffect, useRef } from 'react';
import { TUICheckbox, useI18n } from '@tencentcloud/roomkit-web-react';
import './LoginAgreement.scss';

const PRIVACY_URL = 'https://web.sdk.qcloud.com/document/Tencent-IM-Privacy-Protection-Guidelines.html';
const TERMS_OF_SERVICE_URL = 'https://web.sdk.qcloud.com/document/Tencent-IM-User-Agreement.html';

const SHAKE_KEYFRAMES = [0, -4, 4, -4, 4, 0].map(offset => ({ transform: `translateX(${offset}px)` }));

interface LoginAgreementProps {
  checked: boolean;
  /** Bumped on each submit without the box checked; every change replays the shake. */
  shakeCount: number;
  onToggle: () => void;
}

export function LoginAgreement({ checked, shakeCount, onToggle }: LoginAgreementProps) {
  const { t } = useI18n();
  const agreementRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (shakeCount > 0) {
      agreementRef.current?.animate(SHAKE_KEYFRAMES, { duration: 360, easing: 'ease' });
    }
  }, [shakeCount]);

  return (
    <div ref={agreementRef} className="login-agreement">
      <TUICheckbox className="login-agreement-check" modelValue={checked} onChange={onToggle}>
        {t('Login.AgreementPrefix')}
        {' '}
        <a className="login-agreement-link" href={TERMS_OF_SERVICE_URL}>{t('Login.TermsOfService')}</a>
        {' '}
        {t('Login.And')}
        {' '}
        <a className="login-agreement-link" href={PRIVACY_URL}>{t('Login.PrivacyPolicy')}</a>
      </TUICheckbox>
    </div>
  );
}

export default LoginAgreement;
