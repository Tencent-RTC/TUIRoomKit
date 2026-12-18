<template>
  <div v-if="invitation" class="room-invitation-mobile" role="dialog" aria-modal="true">
    <div class="room-invitation-mobile-card">
      <div class="room-invitation-mobile-tag">
        <i class="room-invitation-mobile-dot" />
        <span class="room-invitation-mobile-tag-text">{{ inviterName }} {{ t('RoomInvite.InvitesYou') }}</span>
      </div>

      <div class="room-invitation-mobile-sheet">
        <div class="room-invitation-mobile-topic">
          {{ invitation.roomName }}
        </div>
        <div class="room-invitation-mobile-key">
          <span>{{ t('Calendar.StatusLive') }}</span>
          <template v-if="invitation.participantCount">
            <span>·</span>
            <span>{{ t('RoomInvite.Attendees', { count: invitation.participantCount }) }}</span>
          </template>
        </div>
        <div v-if="scheduleSpan" class="room-invitation-mobile-span">
          {{ scheduleSpan }}
        </div>
        <div class="room-invitation-mobile-chips">
          <span v-if="invitation.hostName" class="room-invitation-mobile-chip">
            <span>{{ t('RoomInfo.Host') }}</span>
            <b>{{ invitation.hostName }}</b>
          </span>
          <span class="room-invitation-mobile-chip">
            <span>{{ t('RoomInvitation.Id') }}</span>
            <b>{{ formatRoomId(invitation.roomId) }}</b>
          </span>
        </div>
        <div class="room-invitation-mobile-hint">
          {{ t('RoomInvite.JoinHint') }}
        </div>
      </div>

      <div class="room-invitation-mobile-actions">
        <button type="button" class="room-invitation-mobile-btn is-decline" @click="reject">
          <span class="room-invitation-mobile-circle">
            <IconEndCall :size="30" />
          </span>
          <span class="room-invitation-mobile-label">
            {{ t('RoomInvite.Decline') }}<span v-if="countdown > 0" class="room-invitation-mobile-countdown">({{ countdown }}s)</span>
          </span>
        </button>
        <button type="button" class="room-invitation-mobile-btn is-accept" @click="accept">
          <span class="room-invitation-mobile-circle">
            <IconPhone :size="30" />
          </span>
          <span class="room-invitation-mobile-label">{{ t('RoomInvite.AcceptJoin') }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { IconEndCall, IconPhone, t } from '@tencentcloud/roomkit-web-vue3';
import { formatClock, formatDayLabel, formatRoomId } from '../../utils/meetingTime';
import { useRoomInvitation } from './useRoomInvitation';
import type { AcceptCallParams } from './useRoomInvitation';

/** Same limit as renaming a participant in the room. */
const INVITER_NAME_MAX = 10;

const emit = defineEmits<{
  accept: [params: AcceptCallParams];
}>();

const { incoming: invitation, countdown, accept, reject } = useRoomInvitation({
  onAcceptCall: params => emit('accept', params),
});

const inviterName = computed(() => {
  const chars = Array.from(invitation.value?.inviterName ?? '');
  return chars.length > INVITER_NAME_MAX ? `${chars.slice(0, INVITER_NAME_MAX).join('')}…` : chars.join('');
});

const scheduleSpan = computed(() => {
  const { scheduledStartTime: start, scheduledEndTime: end } = invitation.value ?? {};
  if (!start || !end) {
    return '';
  }
  return `${formatDayLabel(start)} ${formatClock(start)}–${formatClock(end)}`;
});
</script>

<style scoped lang="scss">
.room-invitation-mobile {
  position: fixed;
  inset: 0;
  z-index: 3000;
  display: flex;
  overflow: hidden;
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--rk-brand) 14%, var(--rk-bg-page)),
    var(--rk-bg-page) 72%
  );
}

.room-invitation-mobile-card {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 24px;
  align-items: center;
  padding: calc(82px + env(safe-area-inset-top)) 24px calc(70px + env(safe-area-inset-bottom));
  animation: room-invitation-mobile-rise 0.36s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes room-invitation-mobile-rise {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
}

.room-invitation-mobile-tag {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  max-width: 100%;
  padding: 8px 14px;
  color: var(--rk-brand);
  background: var(--rk-brand-soft);
  border-radius: var(--rk-radius-pill);
}

.room-invitation-mobile-dot {
  flex: none;
  width: 6px;
  height: 6px;
  background: var(--rk-brand);
  border-radius: 50%;
}

.room-invitation-mobile-tag-text {
  min-width: 0;
  overflow: hidden;
  font-size: var(--rk-fs-md);
  font-weight: 800;
  line-height: 20px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.room-invitation-mobile-sheet {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  margin: auto 0;
  text-align: center;
}

.room-invitation-mobile-topic {
  display: -webkit-box;
  overflow: hidden;
  font-size: 26px;
  font-weight: 600;
  line-height: 36px;
  color: var(--rk-text-primary);
  -webkit-line-clamp: 2;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
}

.room-invitation-mobile-key {
  display: flex;
  gap: 6px;
  margin-top: 20px;
  font-size: 20px;
  font-weight: 600;
  line-height: 28px;
  color: var(--rk-brand);
}

.room-invitation-mobile-span {
  margin-top: 10px;
  font-size: var(--rk-fs-lg);
  line-height: 22px;
  color: var(--rk-text-secondary);
}

.room-invitation-mobile-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
  margin-top: 28px;
}

.room-invitation-mobile-chip {
  display: inline-flex;
  gap: 6px;
  padding: 6px 12px;
  font-size: var(--rk-fs-md);
  line-height: 18px;
  color: var(--rk-text-secondary);
  background: var(--rk-bg-muted);
  border-radius: var(--rk-radius-pill);
}

.room-invitation-mobile-chip b {
  font-weight: 500;
  color: var(--rk-text-primary);
}

.room-invitation-mobile-hint {
  margin-top: 20px;
  font-size: var(--rk-fs-md);
  line-height: 20px;
  color: var(--rk-text-tertiary);
}

.room-invitation-mobile-actions {
  display: flex;
  justify-content: space-between;
  width: 100%;
}

.room-invitation-mobile-btn {
  display: flex;
  flex: 0 0 150px;
  flex-direction: column;
  gap: 14px;
  align-items: center;
  padding: 0;
  margin: 0;
  font: inherit;
  font-size: var(--rk-fs-md);
  line-height: 22px;
  color: var(--rk-text-secondary);
  cursor: pointer;
  background: transparent;
  border: 0;
  -webkit-tap-highlight-color: transparent;
}

.room-invitation-mobile-btn.is-accept {
  font-weight: 500;
  color: var(--rk-text-primary);
}

.room-invitation-mobile-circle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 72px;
  height: 72px;
  color: var(--rk-on-accent);
  border-radius: var(--rk-radius-pill);
  transition: transform 0.15s ease, filter 0.15s ease;
}

.room-invitation-mobile-btn.is-decline .room-invitation-mobile-circle {
  background: var(--rk-danger);
}

.room-invitation-mobile-btn.is-accept .room-invitation-mobile-circle {
  background: var(--rk-brand);
}

.room-invitation-mobile-btn:active .room-invitation-mobile-circle {
  filter: brightness(0.94);
  transform: scale(0.94);
}

.room-invitation-mobile-label {
  display: inline-flex;
  gap: 2px;
  align-items: center;
}

.room-invitation-mobile-countdown {
  font-variant-numeric: tabular-nums;
}

.rk-root[data-rk-theme='dark'] .room-invitation-mobile {
  background: color-mix(in srgb, var(--rk-bg-page) 70%, transparent);
  backdrop-filter: blur(24px) saturate(1.4);
}

.rk-root[data-rk-theme='dark'] .room-invitation-mobile-key {
  color: var(--rk-brand-fg);
}

@media (prefers-reduced-motion: reduce) {
  .room-invitation-mobile-card {
    animation: none;
  }

  .room-invitation-mobile-circle {
    transition: none;
  }
}
</style>
