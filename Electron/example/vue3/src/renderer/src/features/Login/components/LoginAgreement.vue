<template>
  <div class="login-agreement-block">
    <div class="login-agreement" :class="{ 'is-error': error }">
      <button
        type="button"
        class="login-checkbox"
        :class="{ 'is-checked': checked }"
        :aria-pressed="checked"
        :aria-label="text.agreementRequired"
        @click="emit('toggle')"
      >
        <svg v-if="checked" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path
            d="M3.5 8.2l3 3 6-6.4"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
      <span class="login-agreement-text">
        {{ text.agreementPrefix }}
        <a class="login-link" :href="PRIVACY_URL" target="_blank" rel="noreferrer">{{ text.privacy }}</a>
        {{ text.agreementJoin }}
        <a class="login-link" :href="AGREEMENT_URL" target="_blank" rel="noreferrer">{{ text.userAgreement }}</a>
      </span>
    </div>
    <span v-if="error" class="login-agreement-error">{{ error }}</span>
  </div>
</template>

<script setup lang="ts">
import type { LoginText } from '../../i18n/login';

defineProps<{
  checked: boolean;
  error?: string;
  text: LoginText;
}>();

const emit = defineEmits<{
  toggle: [];
}>();

const PRIVACY_URL = 'https://web.sdk.qcloud.com/document/Tencent-IM-Privacy-Protection-Guidelines.html';
const AGREEMENT_URL = 'https://web.sdk.qcloud.com/document/Tencent-IM-User-Agreement.html';
</script>

<style lang="scss" scoped>
.login-agreement-block {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.login-agreement {
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
}

.login-checkbox {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  margin-top: 1px;
  padding: 0;
  color: var(--rk-text-inverse);
  cursor: pointer;
  background: transparent;
  border: 1px solid var(--rk-border-strong);
  border-radius: 4px;
}

.login-checkbox.is-checked {
  background: var(--rk-brand);
  border-color: var(--rk-brand);
}

.login-agreement.is-error .login-checkbox {
  border-color: var(--rk-danger);
}

.login-agreement-text {
  margin-left: 8px;
  font-size: var(--rk-fs-sm);
  line-height: 20px;
  color: var(--rk-text-tertiary);
}

.login-agreement-error {
  font-size: var(--rk-fs-sm);
  line-height: 18px;
  color: var(--rk-danger);
}

.login-link {
  margin: 0 4px;
  color: var(--rk-brand);
  text-decoration: none;

  &:hover {
    color: var(--rk-brand-hover);
  }
}
</style>
