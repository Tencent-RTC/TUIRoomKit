/**
 * Login page copy. The kit ships no login strings (the login UI belongs to the
 * access layer), so the demo keeps its own small zh-CN / en-US table and follows
 * the language selected through the kit i18n store.
 */

export interface LoginText {
  brandLine: string;
  title: string;
  leadUserId: string;
  userIdLabel: string;
  userIdPlaceholder: string;
  userIdRequired: string;
  userIdInvalid: string;
  agreementPrefix: string;
  privacy: string;
  agreementJoin: string;
  userAgreement: string;
  agreementRequired: string;
  submit: string;
  submitting: string;
  configMissing: string;
  loginFailed: string;
}

const zhCN: LoginText = {
  brandLine: '随时发起，或加入一场会议',
  title: '登录',
  leadUserId: '使用 UserID 继续',
  userIdLabel: 'UserID',
  userIdPlaceholder: '请输入 userID',
  userIdRequired: '请输入 userID',
  userIdInvalid: 'userID 仅支持字母、数字、下划线和连字符，最长 32 位',
  agreementPrefix: '我已阅读并同意',
  privacy: '隐私条例',
  agreementJoin: '和',
  userAgreement: '用户协议',
  agreementRequired: '请先阅读并勾选协议',
  submit: '登录',
  submitting: '登录中…',
  configMissing: '未配置应用凭据：请在 src/renderer/src/config/basic-info-config.ts 中填写 SDKAPPID 与 SDKSECRETKEY 后重新登录',
  loginFailed: '登录失败，请检查应用凭据与网络后重试',
};

const enUS: LoginText = {
  brandLine: 'Start a meeting, or join one',
  title: 'Log in',
  leadUserId: 'Continue with your UserID',
  userIdLabel: 'UserID',
  userIdPlaceholder: 'Please enter your userID',
  userIdRequired: 'User ID is required',
  userIdInvalid: 'userID may only contain letters, digits, underscores and hyphens, up to 32 characters',
  agreementPrefix: 'I have read and agree to the ',
  privacy: 'Privacy Policy',
  agreementJoin: ' and ',
  userAgreement: 'User Agreement',
  agreementRequired: 'Accept the agreements to continue',
  submit: 'Log in',
  submitting: 'Logging in…',
  configMissing: 'App credentials are missing. Fill SDKAPPID and SDKSECRETKEY in src/renderer/src/config/basic-info-config.ts, then log in again.',
  loginFailed: 'Login failed. Check the app credentials and your network, then try again.',
};

export function loginText(language: string): LoginText {
  return language === 'en-US' ? enUS : zhCN;
}
