<template>
  <form class="login-form" @submit.prevent="submit">
    <LoginField label="UserID" :error="errors.userID">
      <TUIInput
        v-model="form.userID"
        :status="errors.userID ? 'error' : 'default'"
        :placeholder="t('Login.UserIdPlaceholder')"
        @input="clearError(form.userID)"
      />
    </LoginField>
    <div class="login-options">
      <TUICheckbox v-if="isAutoLoginEnabled" v-model="form.isAutoLoginChecked" class="login-auto-check">
        {{ t('Login.AutoLogin') }}
      </TUICheckbox>
      <LoginAgreement :checked="form.checked" :shake-count="agreementShakeCount" @toggle="toggleAgreement" />
    </div>
    <TUIButton class="login-submit" variant="primary" native-type="submit" block :disabled="isSubmitting">
      {{ isSubmitting ? t('Login.Logging') : t('Login.Title') }}
    </TUIButton>
  </form>
</template>

<script setup lang="ts">
import { TUIButton, TUICheckbox, TUIInput, useI18n } from '@tencentcloud/roomkit-web-vue3';
import LoginAgreement from '../components/LoginAgreement.vue';
import LoginField from '../components/LoginField.vue';
import type { LoginHandler } from '../types';
import { useUserIDLogin } from './useUserIDLogin';

const props = withDefaults(defineProps<{
  sdkAppId: number;
  generateUserSig: (userID: string) => string | Promise<string>;
  onLogin: LoginHandler;
  /** Shows "stay signed in for 30 days"; off for the GitHub demo. */
  isAutoLoginEnabled?: boolean;
}>(), {
  isAutoLoginEnabled: false,
});

const { t } = useI18n();
const {
  form,
  errors,
  agreementShakeCount,
  isSubmitting,
  submit,
  toggleAgreement,
  clearError,
} = useUserIDLogin(props.sdkAppId, props.generateUserSig, props.onLogin, props.isAutoLoginEnabled);
</script>

<style lang="scss" scoped src="../styles/form.scss"></style>
