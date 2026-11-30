import type { LoginText } from '../../i18n/login';

const PRIVACY_URL = 'https://web.sdk.qcloud.com/document/Tencent-IM-Privacy-Protection-Guidelines.html';
const AGREEMENT_URL = 'https://web.sdk.qcloud.com/document/Tencent-IM-User-Agreement.html';

interface LoginAgreementProps {
  checked: boolean;
  error?: string;
  text: LoginText;
  onToggle: () => void;
}

function AgreementCheckIcon() {
  return (
    <svg viewBox="0 0 16 16" width={14} height={14} aria-hidden="true">
      <path
        d="M3.5 8.2l3 3 6-6.4"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LoginAgreement({ checked, error, text, onToggle }: LoginAgreementProps) {
  return (
    <div className="login-agreement-block">
      <div className={`login-agreement${error ? ' is-error' : ''}`}>
        <button
          type="button"
          aria-label="agreement"
          aria-pressed={checked}
          className={`login-checkbox${checked ? ' is-checked' : ''}`}
          onClick={onToggle}
        >
          {checked && <AgreementCheckIcon />}
        </button>
        <span className="login-agreement-text">
          {text.agreementPrefix}
          <a className="login-link" href={PRIVACY_URL} target="_blank" rel="noreferrer">{text.privacy}</a>
          {text.agreementJoin}
          <a className="login-link" href={AGREEMENT_URL} target="_blank" rel="noreferrer">{text.userAgreement}</a>
        </span>
      </div>
      {error && <span className="login-agreement-error">{error}</span>}
    </div>
  );
}

export default LoginAgreement;
