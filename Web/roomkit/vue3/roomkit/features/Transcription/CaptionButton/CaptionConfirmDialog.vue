<template>
  <TUIDialog
    v-model:open="startConfirmVisible"
    :title="t('AITools.ConfirmStartTitle')"
    :width="420"
    :closable="isPC"
    :confirm-text="t('AITools.ConfirmStartOk')"
    :cancel-text="t('AITools.Cancel')"
    @confirm="submitStartASR"
  >
    <div class="asr-confirm" :class="{ 'is-h5': !isPC }">
      <p class="asr-confirm-desc">
        {{ t('AITools.ConfirmStartDesc') }}
      </p>
      <TUICheckbox v-model="showCaptionsOnStart">
        {{ t('AITools.ConfirmStartShowCaptions') }}
      </TUICheckbox>
    </div>
  </TUIDialog>

  <TUIDialog
    v-model:open="stopConfirmVisible"
    :width="420"
    :closable="isPC"
    :title="t('AITools.ConfirmStopTitle')"
    :confirm-text="t('AITools.ConfirmStopOk')"
    :cancel-text="t('AITools.ConfirmStopCancel')"
    @confirm="submitStopASR"
  >
    <p class="asr-confirm-desc">
      {{ t('AITools.ConfirmStopDesc') }}
    </p>
  </TUIDialog>
</template>

<script lang="ts" setup>
import { getPlatform } from '@tencentcloud/universal-api';
import { TUICheckbox, TUIDialog, t } from '../../../base';
import { useASRState } from '../useASRState';

const isPC = getPlatform() === 'pc';

const {
  startConfirmVisible,
  stopConfirmVisible,
  showCaptionsOnStart,
  submitStartASR,
  submitStopASR,
} = useASRState();
</script>

<style scoped lang="scss">
.asr-confirm {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
}

.asr-confirm-desc {
  margin: 0;
  font-size: var(--rk-fs-md);
  line-height: 22px;
  color: var(--rk-text-secondary);
}

/* The dialog body inherits secondary text color; the checkbox label stays primary. */
.asr-confirm :deep(.rk-checkbox) {
  color: var(--rk-text-primary);
}

.asr-confirm.is-h5 :deep(.rk-checkbox) {
  align-self: center;
}
</style>
