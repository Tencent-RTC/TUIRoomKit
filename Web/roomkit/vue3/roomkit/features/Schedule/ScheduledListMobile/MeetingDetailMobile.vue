<template>
  <div class="meeting-detail-mobile" :class="{ 'is-members': page === 'members' }">
    <section class="meeting-detail-page is-detail" :aria-hidden="page === 'members'">
      <header class="meeting-detail-nav">
        <button
          class="meeting-detail-back"
          type="button"
          :aria-label="t('Schedule.Back')"
          @click="emit('back')"
        >
          <IconChevron class="meeting-detail-back-icon" :size="22" />
        </button>
        <div class="meeting-detail-title">
          {{ t('Schedule.ShareTitleDetail') }}
        </div>
        <div v-if="canManage" class="meeting-detail-actions">
          <TUIDropdown placement="bottom-end" @command="handleMeetingCommand">
            <button
              class="meeting-detail-more"
              type="button"
              :aria-label="t('Calendar.More')"
            >
              <IconMore :size="20" />
            </button>
            <template #menu>
              <TUIDropdownItem command="cancel" danger>
                {{ t('Schedule.CancelRoom') }}
              </TUIDropdownItem>
            </template>
          </TUIDropdown>
        </div>
      </header>
      <div v-if="meeting" class="meeting-detail-body">
        <div class="meeting-detail-card">
          <div class="meeting-detail-row">
            <span class="meeting-detail-label">{{ t('Invitation.RoomName') }}</span>
            <span class="meeting-detail-value">
              <span class="meeting-detail-text">{{ meeting.roomName }}</span>
            </span>
          </div>
          <div class="meeting-detail-row">
            <span class="meeting-detail-label">{{ t('RoomInfo.Host') }}</span>
            <span class="meeting-detail-value">
              <TUIAvatar class="meeting-detail-face" :src="host.avatarUrl" :alt="host.userName" :size="24" />
              <span class="meeting-detail-text is-fit">{{ host.userName }}</span>
            </span>
          </div>
          <div v-for="field in timeFields" :key="field.label" class="meeting-detail-row">
            <span class="meeting-detail-label">{{ field.label }}</span>
            <span class="meeting-detail-value">
              <span class="meeting-detail-text">{{ field.value }}</span>
            </span>
          </div>
          <button
            v-if="scheduleAttendees.length"
            class="meeting-detail-row"
            type="button"
            @click="openMembers"
          >
            <span class="meeting-detail-label">{{ t('Schedule.Participants') }}</span>
            <span class="meeting-detail-value">
              <span class="meeting-detail-faces">
                <TUIAvatar
                  v-for="member in scheduleAttendees.slice(0, 3)"
                  :key="member.userId"
                  class="meeting-detail-face"
                  :src="member.avatarUrl"
                  :alt="member.userName"
                  :size="24"
                />
              </span>
              <span class="meeting-detail-text is-fit">{{ attendeeCountText }}</span>
              <IconChevron class="meeting-detail-chevron" :size="16" />
            </span>
          </button>
        </div>
        <div class="meeting-detail-card">
          <div v-for="field in copyFields" :key="field.key" class="meeting-detail-row">
            <span class="meeting-detail-label">{{ field.label }}</span>
            <span class="meeting-detail-value">
              <span class="meeting-detail-text">{{ field.display }}</span>
              <button
                class="meeting-detail-copy"
                :class="{ 'is-copied': copiedFieldKey === field.key }"
                type="button"
                :aria-label="field.copyLabel"
                @pointerdown.prevent
                @click="copyField(field.key, field.value)"
              >
                <IconCheck v-if="copiedFieldKey === field.key" class="meeting-detail-check" :size="16" />
                <IconCopy v-else :size="16" />
              </button>
            </span>
          </div>
        </div>
      </div>
      <footer class="meeting-detail-foot">
        <TUIButton class="meeting-detail-foot-btn" variant="secondary" size="lg" :disabled="!meeting" @click="copyInvite">
          {{ t('Schedule.CopyInvite') }}
        </TUIButton>
        <TUIButton class="meeting-detail-foot-btn" variant="primary" size="lg" :disabled="!meeting" @click="emit('join', roomId)">
          {{ t('Calendar.Enter') }}
        </TUIButton>
      </footer>
    </section>
    <section class="meeting-detail-page is-members" :aria-hidden="page !== 'members'">
      <header class="meeting-detail-nav">
        <button
          class="meeting-detail-back"
          type="button"
          :aria-label="t('Schedule.Back')"
          @click="page = 'detail'"
        >
          <IconChevron class="meeting-detail-back-icon" :size="22" />
        </button>
        <div class="meeting-detail-title">
          {{ t('Schedule.ParticipantsTitle', { count: scheduleAttendees.length }) }}
        </div>
      </header>
      <div class="meeting-detail-search">
        <TUIInput
          v-model="attendeeQuery"
          class="meeting-detail-search-input"
          size="sm"
          clearable
          :placeholder="t('Participants.SearchPlaceholder')"
        >
          <template #prefix>
            <IconSearch class="meeting-detail-search-icon" :size="14" />
          </template>
        </TUIInput>
      </div>
      <div class="meeting-detail-body" :class="{ 'is-empty': !filteredAttendees.length }">
        <ul v-if="filteredAttendees.length" class="meeting-detail-card">
          <li
            v-for="member in filteredAttendees"
            :key="member.userId"
            class="meeting-detail-row meeting-detail-member"
          >
            <TUIAvatar :src="member.avatarUrl" :alt="member.userName" :size="36" />
            <span class="meeting-detail-member-name">{{ member.userName }}</span>
            <span v-if="member.isHost" class="meeting-detail-tag">{{ t('RoomInfo.Host') }}</span>
          </li>
        </ul>
        <TUIEmptyState v-else :title="t('Participants.SearchEmpty')" />
      </div>
    </section>
    <ScheduleCancelDialog
      v-model:open="isCancelOpen"
      :busy="isCancelling"
      is-mobile
      @confirm="confirmCancel"
    />
  </div>
</template>
<script setup lang="ts">
import {
  IconCheck,
  IconChevron,
  IconCopy,
  IconMore,
  IconSearch,
  TUIAvatar,
  TUIButton,
  TUIDropdown,
  TUIDropdownItem,
  TUIEmptyState,
  TUIInput,
  t,
} from '../../../base';
import { useScheduleDetail } from '../useScheduleDetail';
import ScheduleCancelDialog from '../ScheduledListPC/ScheduleCancelDialog.vue';
const props = defineProps<{
  roomId: string;
}>();
const emit = defineEmits<{
  back: [];
  join: [roomId: string];
  cancelled: [roomId: string];
}>();
const {
  page, attendeeQuery, copiedFieldKey, isCancelOpen, isCancelling, meeting, host,
  scheduleAttendees, filteredAttendees, attendeeCountText, canManage, timeFields,
  copyFields, copyField, copyInvite, openMembers, handleMeetingCommand, confirmCancel,
} = useScheduleDetail(props, emit);
</script>
<style scoped lang="scss" src="./MeetingDetailMobile.scss"></style>
