<template>
  <LoginPage>
    <form class="login-form" @submit.prevent="submit">
      <LoginField :label="text.userIdLabel" :error="errors.userId">
        <input
          id="login-user-id"
          v-model.trim="userId"
          class="login-input"
          :class="{ 'is-error': errors.userId }"
          :placeholder="text.userIdPlaceholder"
          autocomplete="off"
          @input="errors.userId = ''"
        />
      </LoginField>

      <TUIButton class="login-submit" variant="primary" size="lg" block :loading="submitting" native-type="submit">
        {{ submitting ? text.submitting : text.submit }}
      </TUIButton>

      <LoginAgreement
        :checked="agreed"
        :error="errors.agreement"
        :text="text"
        @toggle="toggleAgreed"
      />

      <p v-if="errors.form" class="login-form-error">{{ errors.form }}</p>
    </form>
  </LoginPage>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { TUIButton, useI18n } from '@tencentcloud/roomkit-electron-vue3';
import LoginPage from '../features/Login/LoginPage.vue';
import LoginAgreement from '../features/Login/components/LoginAgreement.vue';
import LoginField from '../features/Login/components/LoginField.vue';
import { loginText } from '../i18n/login';
import { SDKAppID, generateUserSig, isCredentialsConfigured } from '../config/genTestUserSig';
import { login, setCredentials } from '../session';

const USER_ID_PATTERN = /^[A-Za-z0-9_-]{1,32}$/;
const router = useRouter();
const { language } = useI18n();
const text = computed(() => loginText(language.value));

const userId = ref('');
const agreed = ref(false);
const submitting = ref(false);
const errors = reactive({ userId: '', agreement: '', form: '' });

function toggleAgreed() {
  agreed.value = !agreed.value;
  if (agreed.value) {
    errors.agreement = '';
  }
}

async function submit() {
  errors.userId = '';
  errors.agreement = '';
  errors.form = '';

  if (!userId.value) {
    errors.userId = text.value.userIdRequired;
    return;
  }
  if (!USER_ID_PATTERN.test(userId.value)) {
    errors.userId = text.value.userIdInvalid;
    return;
  }
  if (!agreed.value) {
    errors.agreement = text.value.agreementRequired;
    return;
  }
  if (!isCredentialsConfigured()) {
    errors.form = text.value.configMissing;
    return;
  }

  submitting.value = true;
  try {
    setCredentials({
      sdkAppId: SDKAppID,
      userId: userId.value,
      userSig: generateUserSig(userId.value),
    });
    await login();
    router.push('/home');
  } catch (error) {
    console.error('[LoginView] login failed:', error);
    errors.form = text.value.loginFailed;
  } finally {
    submitting.value = false;
  }
}
</script>

<style lang="scss" scoped>
.login-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.login-submit {
  margin-top: 8px;
  font-weight: 500;
  -webkit-font-smoothing: antialiased;
}

.login-input {
  width: 100%;
  height: 46px;
  padding: 0 15px;
  font-size: 16px;
  color: var(--rk-text-primary);
  background-color: var(--rk-bg-muted);
  border: 1px solid var(--rk-border);
  border-radius: 8px;
  outline: none;
  transition: border-color 0.3s, box-shadow 0.3s;

  &::placeholder {
    font-size: 14px;
    color: var(--rk-text-tertiary);
  }

  &:focus {
    border-color: var(--rk-brand);
    box-shadow: 0 0 0 2px var(--rk-focus-ring);
  }

  &.is-error {
    border-color: var(--rk-danger);
  }

  &.is-error:focus {
    box-shadow: 0 0 0 2px var(--rk-focus-ring-danger);
  }
}

.login-form-error {
  margin: 0;
  font-size: var(--rk-fs-sm);
  line-height: 18px;
  color: var(--rk-danger);
}
</style>
