<template>
  <section class="scheduled-list-mobile" :aria-label="t('Calendar.Region')">
    <div class="scheduled-list-mobile-scroll" aria-live="polite">
      <div
        v-if="!scheduledRoomGroups.length && !loadError && (isLoading || !hasLoaded)"
        class="scheduled-list-mobile-loading"
        role="status"
      >
        <TUILoading size="lg" :tip="t('Calendar.Loading')" />
      </div>
      <div v-else-if="loadError && !scheduledRoomGroups.length" class="scheduled-list-mobile-state" role="status">
        <p class="scheduled-list-mobile-state-text">
          {{ loadError }}
        </p>
        <TUIButton variant="ghost" size="sm" @click="getScheduledRoomList">
          {{ t('Calendar.Retry') }}
        </TUIButton>
      </div>
      <div v-else-if="!scheduledRoomGroups.length" class="scheduled-list-mobile-state">
        <IconAgendaEmpty class="scheduled-list-mobile-empty-art" />
        <p class="scheduled-list-mobile-empty-title">
          {{ t('Calendar.EmptyRecent') }}
        </p>
      </div>
      <template v-else>
        <div
          v-for="group in scheduledRoomGroups"
          :key="group.key"
          class="scheduled-list-mobile-group"
        >
          <div class="scheduled-list-mobile-group-label">
            {{ group.label }}
          </div>
          <div
            v-for="meeting in group.meetings"
            :key="meeting.roomId"
            class="scheduled-list-mobile-item"
            :class="`is-${meeting.status}`"
            role="button"
            tabindex="0"
            @click="emit('detail', meeting.roomId)"
            @keydown.enter="emit('detail', meeting.roomId)"
          >
            <div class="scheduled-list-mobile-time">
              <strong class="scheduled-list-mobile-time-h">{{
                meeting.startTimeText
              }}</strong>
              <span class="scheduled-list-mobile-time-d">{{
                meeting.statusText
              }}</span>
            </div>
            <div class="scheduled-list-mobile-body">
              <div class="scheduled-list-mobile-title" :title="meeting.roomName">
                {{ meeting.roomName }}
              </div>
              <div class="scheduled-list-mobile-meta">
                <span
                  v-if="meeting.isOwner"
                  class="scheduled-list-mobile-badge"
                >{{ t('Calendar.Owner') }}</span>
                <i
                  v-if="meeting.isOwner"
                  class="scheduled-list-mobile-meta-sep"
                  aria-hidden="true"
                />
                <span class="scheduled-list-mobile-meta-text">{{ meeting.timeRange }}</span>
                <i class="scheduled-list-mobile-meta-sep" aria-hidden="true" />
                <span class="scheduled-list-mobile-meta-text">{{ meeting.roomId }}</span>
              </div>
            </div>
            <TUIButton
              v-if="meeting.roomId"
              class="scheduled-list-mobile-join"
              variant="ghost"
              size="sm"
              @click.stop="emit('join', meeting.roomId)"
            >
              {{ t('Calendar.Join') }}
            </TUIButton>
          </div>
        </div>
      </template>
    </div>
  </section>
</template>
<script setup lang="ts">
import { IconAgendaEmpty, TUIButton, TUILoading, t } from '../../../base';
import { useScheduleList } from '../useScheduleList';
const emit = defineEmits<{
  join: [roomId: string];
  detail: [roomId: string];
}>();
const { scheduledRoomGroups, isLoading, hasLoaded, loadError, getScheduledRoomList } = useScheduleList();
</script>
<style scoped lang="scss" src="./ScheduledListMobile.scss"></style>
