<template>
  <LoginPage>
    <UserIDLoginForm :sdk-app-id="SDKAPPID" :generate-user-sig="genTestUserSig" :on-login="handleLogin" />
  </LoginPage>
</template>

<script setup lang="ts">
import { TUIMessageBox, TUIToast, useI18n } from '@tencentcloud/roomkit-web-vue3';
import { useLoginState } from 'tuikit-atomicx-vue3/room';
import { useRouter, useRoute } from 'vue-router';
import { SDKAPPID, genTestUserSig } from '../../config/basic-info-config';
import { LoginPage, UserIDLoginForm, startSession } from '../../features/Login';
import type { LoginHandler } from '../../features/Login';

const { t } = useI18n();
const router = useRouter();
const route = useRoute();
const { login } = useLoginState();

const redirectAfterLogin = () => {
  const redirect = route.query.redirect as string | undefined;
  if (redirect) {
    return router.push(redirect);
  }
  const { from, ...query } = route.query;
  return router.push({ path: (from as string) || '/home', query });
};

// The form validates input and fetches credentials, then hands them over here.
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
    // Saved only after the SDK login succeeds, so a failed login leaves no session behind
    startSession(userInfo, options);
    await redirectAfterLogin();
  } catch (error) {
    console.error('[Login]', error);
    TUIToast.error({ message: t('Login.LoginFailed') });
  }
};
</script>
