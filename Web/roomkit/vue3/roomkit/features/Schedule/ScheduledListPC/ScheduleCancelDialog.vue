<template>
  <TUIDialog
    :open="open"
    :title="t('Schedule.CancelRoom')"
    :width="isMobile ? '320px' : '380px'"
    confirm-text=""
    cancel-text=""
    :closable="false"
    :close-on-overlay="!busy"
    :close-on-esc="!busy"
    @update:open="$emit('update:open', $event)"
  >
    <p :class="isMobile ? 'meeting-detail-cancel-desc' : 'cal-cancel-desc'">
      {{ t('Schedule.CancelRoomDesc') }}
    </p>
    <template #footer>
      <div :class="isMobile ? 'meeting-detail-cancel-actions' : 'cal-cancel-actions'">
        <TUIButton
          :class="isMobile ? 'meeting-detail-cancel-btn' : 'cal-cancel-button'"
          variant="secondary"
          :disabled="busy"
          @click="$emit('update:open', false)"
        >
          {{ t('Schedule.CancelThink') }}
        </TUIButton>
        <TUIButton
          :class="isMobile ? 'meeting-detail-cancel-btn' : 'cal-cancel-button is-primary'"
          variant="primary"
          :disabled="busy"
          @click="$emit('confirm')"
        >
          {{ t('Schedule.CancelConfirm') }}
        </TUIButton>
      </div>
    </template>
  </TUIDialog>
</template>
<script setup lang="ts">
import { TUIButton, TUIDialog, t } from '../../../base';
defineProps<{
  open: boolean;
  busy?: boolean;
  isMobile?: boolean;
}>();
defineEmits<{
  'update:open': [open: boolean];
  'confirm': [];
}>();
</script>
<style scoped lang="scss" src="./ScheduleCancelDialog.scss"></style>
