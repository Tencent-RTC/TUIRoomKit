/** Demo-local copy. The kit locale has no Login.* namespace yet. */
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

const en: LoginText = {
  brandLine: 'Start a meeting, or join one',
  title: 'Log in',
  leadUserId: 'Continue with your UserID',
  userIdLabel: 'UserID',
  userIdPlaceholder: 'Please enter your userID',
  userIdRequired: 'User ID is required',
  userIdInvalid: 'userID may only contain letters, digits, underscores and hyphens, up to 32 characters',
  agreementPrefix: 'I have read and agree to the',
  privacy: 'Privacy Policy',
  agreementJoin: 'and',
  userAgreement: 'User Agreement',
  agreementRequired: 'Please accept the agreements first',
  submit: 'Log in',
  submitting: 'Logging in...',
  configMissing: 'Configure SDKAPPID and SDKSECRETKEY in basic-info-config.ts first',
  loginFailed: 'Sign-in failed, please check your credentials',
};

const zh: LoginText = {
  brandLine: '随时发起，或加入一场会议',
  title: '登录',
  leadUserId: '使用 UserID 继续',
  userIdLabel: 'UserID',
  userIdPlaceholder: '请输入 userID',
  userIdRequired: '请输入 userID',
  userIdInvalid: 'userID 仅支持字母、数字、下划线和连字符，最长 32 位',
  agreementPrefix: '我已阅读并同意',
  privacy: '隐私政策',
  agreementJoin: '与',
  userAgreement: '用户协议',
  agreementRequired: '请先勾选同意协议',
  submit: '登录',
  submitting: '登录中...',
  configMissing: '请先在 basic-info-config.ts 中配置 SDKAPPID 与 SDKSECRETKEY',
  loginFailed: '登录失败，请检查凭据配置',
};

export function loginText(language: string): LoginText {
  return language === 'zh-CN' ? zh : en;
}
