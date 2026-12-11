<template>
  <TUIDialog
    :open="open"
    :title="title"
    width="420px"
    confirm-text=""
    cancel-text=""
    closable
    :close-on-overlay="true"
    @update:open="$emit('update:open', $event)"
  >
    <div
      v-if="meeting"
      class="cal-share-card"
      :class="{ 'is-detail': mode === 'detail' }"
    >
      <div v-for="field in detailFields" :key="field.label" class="cal-share-row">
        <div class="cal-share-label">
          {{ field.label }}
        </div>
        <div class="cal-share-value">
          {{ field.value }}
        </div>
      </div>
      <div
        v-for="field in copyFields"
        :key="field.key"
        class="cal-share-row"
      >
        <div class="cal-share-label">
          {{ field.label }}
        </div>
        <div class="cal-share-value-row">
          <div
            class="cal-share-value"
            :class="{ 'cal-share-link': field.key === 'link' }"
          >
            {{ field.value }}
          </div>
          <TUIButton
            class="cal-share-copy"
            :class="{ 'is-copied': copiedFieldKey === field.key }"
            variant="ghost"
            size="sm"
            :title="field.copyLabel"
            :aria-label="field.copyLabel"
            @click="copyField(field.key, field.value)"
          >
            <IconCheck
              v-if="copiedFieldKey === field.key"
              :size="12"
            />
            <IconCopy
              v-else
              :size="12"
            />
          </TUIButton>
        </div>
      </div>
      <template v-if="mode === 'detail'">
        <div class="cal-share-row">
          <div class="cal-share-label">
            {{ t('Schedule.ShareAttendees') }}
          </div>
          <div class="cal-share-value cal-share-people-wrap">
            <span
              class="cal-share-people"
              :class="{ 'is-empty': !attendeeNamesText }"
              :title="attendeeNamesTitle"
            >{{ attendeeNamesText || t('Schedule.NoScheduledMembers') }}</span>
            <span class="cal-share-people-count">{{ attendeeCountText }}</span>
          </div>
        </div>
      </template>
    </div>
    <template
      v-if="mode !== 'detail'"
      #footer
    >
      <TUIButton
        class="cal-share-copy-all"
        variant="primary"
        block
        @click="copyAll"
      >
        {{ copiedFieldKey === 'all' ? t('Schedule.ShareCopied') : t('Schedule.ShareCopyAll') }}
      </TUIButton>
    </template>
  </TUIDialog>
</template>
<script setup lang="ts">
import { IconCheck, IconCopy, TUIButton, TUIDialog, t } from '../../../base';
import type { RoomInfo } from 'tuikit-atomicx-vue3/room';
import { useScheduleShare } from '../useScheduleDetail';
const props = defineProps<{
  open: boolean;
  meeting?: RoomInfo | null;
  mode?: 'invite' | 'success' | 'detail';
  hostName?: string;
}>();
defineEmits<{ 'update:open': [open: boolean] }>();
const {
  copiedFieldKey, mode, title, detailFields, copyFields, attendeeNamesText, attendeeCountText, attendeeNamesTitle, copyField, copyAll,
} = useScheduleShare(props);
</script>
<style scoped lang="scss" src="./ScheduleShareDialog.scss"></style>
<style lang="scss" src="./ScheduleShareDialog.global.scss"></style>
