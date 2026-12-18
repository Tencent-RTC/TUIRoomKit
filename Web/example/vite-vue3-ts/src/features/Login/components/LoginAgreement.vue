<template>
  <div ref="agreementRef" class="login-agreement">
    <TUICheckbox class="login-agreement-check" :model-value="checked" @change="emit('toggle')">
      {{ t('Login.AgreementPrefix') }}
      <a class="login-agreement-link" :href="TERMS_OF_SERVICE_URL">{{ t('Login.TermsOfService') }}</a>
      {{ t('Login.And') }}
      <a class="login-agreement-link" :href="PRIVACY_URL">{{ t('Login.PrivacyPolicy') }}</a>
    </TUICheckbox>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { TUICheckbox, useI18n } from '@tencentcloud/roomkit-web-vue3';

const props = defineProps<{
  checked: boolean;
  /** Bumped on each submit without the box checked; every change replays the shake. */
  shakeCount: number;
}>();

const emit = defineEmits<{
  toggle: [];
}>();

const PRIVACY_URL = 'https://web.sdk.qcloud.com/document/Tencent-IM-Privacy-Protection-Guidelines.html';
const TERMS_OF_SERVICE_URL = 'https://web.sdk.qcloud.com/document/Tencent-IM-User-Agreement.html';

const { t } = useI18n();
const agreementRef = ref<HTMLElement>();

const SHAKE_KEYFRAMES = [0, -4, 4, -4, 4, 0].map(offset => ({ transform: `translateX(${offset}px)` }));

watch(() => props.shakeCount, () => {
  agreementRef.value?.animate(SHAKE_KEYFRAMES, { duration: 360, easing: 'ease' });
});
</script>

<style lang="scss" scoped>
.login-agreement {
  font-size: var(--rk-fs-sm);
  line-height: 18px;
  color: var(--rk-text-tertiary);

  /*
   * Block-level, so the checkmark appearing doesn't shift the line's baseline.
   * Top-aligned so the box stays on the first line when the text wraps.
   */
  .login-agreement-check {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    font-size: inherit;
    line-height: inherit;

    :deep(.rk-checkbox-box) {
      margin-top: 1px;
    }
  }
}

.login-agreement-link {
  color: var(--rk-brand);
  text-decoration: none;

  &:hover {
    color: var(--rk-brand-hover);
  }
}
</style>
