export type LoginModel = 'phone' | 'userID';

export interface LoginUserInfo {
  SDKAppID: number;
  userID: string;
  userSig: string;
  token?: string;
}

export interface LoginOptions {
  loginModel: LoginModel;
  /** Keeps an auto login record so the next visit signs in by itself. */
  remember: boolean;
}

/** The form stays in the logging state until the returned promise settles. */
export type LoginHandler = (userInfo: LoginUserInfo, options: LoginOptions) => Promise<void>;
