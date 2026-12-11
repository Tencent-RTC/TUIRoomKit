<template>
  <section class="calendar-card" :aria-label="t('Calendar.Region')">
    <header class="cal-header">
      <h2 class="cal-title">
        <i class="cal-title-dot" />{{ t('Calendar.Title') }}
      </h2>
      <div class="cal-nav" :class="{ 'is-hidden': loading }">
        <TUIButton
          class="cal-nav-btn"
          variant="ghost"
          size="sm"
          :aria-label="t('Calendar.PreviousWeek')"
          :disabled="!canPrevWeek"
          @click="moveWeek(-7)"
        >
          <IconChevron class="previous" :size="14" />
        </TUIButton>
        <TUIButton
          class="cal-nav-btn"
          variant="ghost"
          size="sm"
          :aria-label="t('Calendar.NextWeek')"
          :disabled="!canNextWeek"
          @click="moveWeek(7)"
        >
          <IconChevron class="next" :size="14" />
        </TUIButton>
        <TUIButton
          class="cal-nav-btn cal-nav-btn-text"
          variant="ghost"
          size="sm"
          @click="goToday"
        >
          {{ t('Calendar.Today') }}
        </TUIButton>
      </div>
    </header>
    <div v-if="!loading" class="cal-days">
      <div
        v-for="day in days"
        :key="day.key"
        class="cal-day"
        :class="{
          active: selectedDate === day.key,
          today: day.key === todayKey,
          'has-event': eventDays.has(day.key),
        }"
        :aria-pressed="selectedDate === day.key"
        :aria-label="day.label"
        @click="selectVisibleDay(day.key)"
      >
        <span class="cal-day-wk">{{
          day.weekday
        }}</span>
        <span class="cal-day-num">{{ day.day }}</span>
        <i class="cal-day-dot" />
      </div>
    </div>
    <div class="cal-list" aria-live="polite">
      <div
        v-if="loading"
        class="cal-list-loading"
        role="status"
      >
        <TUILoading size="lg" :tip="t('Calendar.Loading')" />
      </div>
      <div
        v-else-if="error"
        class="cal-list-empty"
        role="status"
      >
        <span class="cal-empty-icon"><IconCalendar :size="18" /></span>
        <p>{{ error }}</p>
        <TUIButton
          class="cal-empty-action"
          variant="ghost"
          size="sm"
          @click="$emit('refresh')"
        >
          {{ t('Calendar.Retry') }}
        </TUIButton>
      </div>
      <div v-else-if="!visibleMeetings.length" class="cal-list-empty">
        <span class="cal-empty-icon"><IconCalendar :size="18" /></span>
        <p>{{ t('Calendar.EmptyDay') }}</p>
      </div>
      <template v-else>
        <article
          v-for="meeting in visibleMeetings"
          :key="meeting.roomId"
          class="cal-item"
          :class="`is-${meeting.status}`"
        >
          <div class="cal-item-time">
            <strong class="cal-item-time-h">{{
              meeting.startTimeText
            }}</strong><span class="cal-item-time-d">{{
              meeting.statusText
            }}</span>
          </div>
          <i class="cal-item-bar" aria-hidden="true" />
          <div class="cal-item-body">
            <h3 class="cal-item-title" :title="meeting.roomName">
              {{ meeting.roomName }}
            </h3>
            <div class="cal-item-meta">
              <span
                v-if="meeting.isOwner"
                class="cal-item-badge"
              >{{ t('Calendar.Owner') }}</span>
              <i
                v-if="meeting.isOwner"
                class="cal-item-meta-sep"
                aria-hidden="true"
              />
              <span class="cal-item-meta-text">{{ meeting.timeRange }}</span>
              <i
                class="cal-item-meta-sep"
                aria-hidden="true"
              />
              <span class="cal-item-meta-text">{{ meeting.roomId }}</span>
            </div>
          </div>
          <div
            v-if="meeting.roomId && meeting.status !== 'ended'"
            class="cal-item-actions"
          >
            <TUIDropdown
              class="cal-item-more"
              placement="bottom"
              @command="handleMeetingCommand($event, meeting)"
            >
              <TUIButton
                class="cal-item-icon"
                variant="ghost"
                size="sm"
                :title="t('Calendar.More')"
                :aria-label="t('Calendar.More')"
              >
                <IconMore :size="16" />
              </TUIButton>
              <template #menu>
                <TUIDropdownItem command="detail">
                  {{ t('Schedule.ViewDetail') }}
                </TUIDropdownItem>
                <TUIDropdownItem
                  v-if="meeting.canManage"
                  command="edit"
                >
                  {{ t('Schedule.EditRoom') }}
                </TUIDropdownItem>
                <TUIDropdownItem
                  v-if="meeting.canManage"
                  command="cancel"
                  danger
                >
                  {{ t('Schedule.CancelRoom') }}
                </TUIDropdownItem>
              </template>
            </TUIDropdown>
            <TUIButton
              class="cal-item-icon cal-item-share"
              variant="ghost"
              size="sm"
              :title="t('Calendar.Share')"
              :aria-label="t('Calendar.Share')"
              @click="$emit('share', meeting)"
            >
              <IconExternalLink :size="15" />
            </TUIButton>
            <TUIButton
              class="cal-item-join"
              variant="ghost"
              size="sm"
              @click="$emit('join', meeting.roomId)"
            >
              {{ t('Calendar.Join') }}
            </TUIButton>
          </div>
        </article>
      </template>
    </div>
  </section>
</template>
<script setup lang="ts">
import {
  IconCalendar, IconChevron, IconExternalLink, IconMore,
  TUIButton, TUIDropdown, TUIDropdownItem, TUILoading, t,
} from '../../../base';
import { useScheduleCalendar } from '../useScheduleList';
import type { ScheduledRoom } from '../useScheduleList';
const props = defineProps<{
  meetings: ScheduledRoom[];
  now: number;
  currentUserId?: string;
  loading?: boolean;
  error?: string;
}>();
const emit = defineEmits<{
  (event: 'join', roomId: string): void;
  (event: 'refresh'): void;
  (event: 'share' | 'detail' | 'edit' | 'cancel', meeting: ScheduledRoom): void;
}>();
const {
  selectedDate, todayKey, days, eventDays, canPrevWeek, canNextWeek, visibleMeetings,
  selectVisibleDay, selectDate, moveWeek, goToday, handleMeetingCommand,
} = useScheduleCalendar(props, (command, room) => emit(command, room));
defineExpose({ selectDate });
</script>
<style scoped lang="scss" src="./MeetingCalendar.scss"></style>
