<template>
  <div class="schedule-dialog">
    <TUIDialog
      :open="open"
      :title="isEditing ? t('Schedule.EditTitle') : t('Schedule.Title')"
      width="540px"
      confirm-text=""
      cancel-text=""
      :closable="!isSubmitting"
      :close-on-overlay="!isSubmitting"
      :close-on-esc="!isSubmitting"
      @update:open="$emit('update:open', $event)"
    >
      <form class="schedule-body" @submit.prevent="submit">
        <fieldset class="schedule-fields" :disabled="isSubmitting">
          <div class="sch-field">
            <label class="sch-label" :for="topicId">{{ t('Schedule.Topic') }}</label>
            <TUIInput
              :id="topicId"
              v-model="roomName"
              class="sch-topic-card"
              :placeholder="t('Schedule.TopicPlaceholder')"
              :maxlength="TOPIC_MAX"
            />
          </div>
          <div class="sch-field">
            <span class="sch-label">{{ t('Schedule.Start') }}</span>
            <div class="sch-time-row">
              <TUIDatePicker
                :model-value="date"
                disable-past
                :weekdays="weekdays"
                :prev-month-label="t('Schedule.PrevMonth')"
                :next-month-label="t('Schedule.NextMonth')"
                :format-month="formatScheduleMonth"
                @change="date = $event"
              >
                <template #default="{ open: isDatePickerOpen }">
                  <div class="sch-time-card" :class="{ 'is-open': isDatePickerOpen }">
                    <span class="sch-time-icon"><IconCalendar :size="14" /></span>
                    <span class="sch-time-value-text">{{ formatScheduleDate(date) }}</span>
                  </div>
                </template>
              </TUIDatePicker>
              <TUISelect class="sch-select" :model-value="time" @change="time = String($event)">
                <TUIOption v-for="slot in slots" :key="slot" :value="slot" />
              </TUISelect>
            </div>
          </div>
          <div class="sch-field">
            <span class="sch-label">{{ t('Schedule.Duration') }}</span>
            <TUISelect class="sch-select" :model-value="duration" @change="duration = Number($event)">
              <TUIOption
                v-for="minutes in DURATION_MINUTES"
                :key="minutes"
                :value="minutes"
                :label="durationLabel(minutes)"
              />
            </TUISelect>
          </div>
          <div class="sch-field">
            <span class="sch-label">{{ t('Schedule.Timezone') }}</span>
            <TUISelect class="sch-select" :model-value="timezone" @change="timezone = $event as TimezoneValue">
              <TUIOption v-for="zone in TIMEZONE_VALUES" :key="zone" :value="zone" :label="timezoneLabel(zone)" />
            </TUISelect>
          </div>
          <ScheduleAttendeeField ref="attendeeField" v-model="scheduleAttendees" :known-names="knownAttendeeNames" :load-contact-list="loadContactList" />
          <div v-if="!isEditing" class="sch-policy">
            <div class="sch-field sch-field-opts">
              <span class="sch-label">{{ t('Schedule.Security') }}</span>
              <div class="sch-check-col">
                <TUICheckbox :model-value="isPasswordProtected" @change="setPasswordProtected(!isPasswordProtected)">
                  {{ t('Schedule.RoomPassword') }}
                </TUICheckbox>
                <div v-if="isPasswordProtected" class="sch-pw-wrap">
                  <TUIInput
                    class="sch-pw-field"
                    :model-value="password"
                    type="password"
                    show-password
                    :status="hasPasswordError ? 'error' : 'default'"
                    :maxlength="PASSWORD_LENGTH"
                    :placeholder="t('Schedule.PasswordPlaceholder', { length: PASSWORD_LENGTH })"
                    @update:model-value="setPassword"
                  />
                  <div v-if="hasPasswordError" class="sch-pw-hint is-on">
                    {{ t('Schedule.Error.Password', { length: PASSWORD_LENGTH }) }}
                  </div>
                </div>
              </div>
            </div>
            <div class="sch-field sch-field-opts">
              <span class="sch-label">{{ t('Schedule.Members') }}</span>
              <div class="sch-check-col">
                <TUICheckbox v-model="isAllMicrophoneDisabled">
                  {{ t('Schedule.OptionMuteAll') }}
                </TUICheckbox>
                <TUICheckbox v-model="isAllCameraDisabled">
                  {{ t('Schedule.MuteVideo') }}
                </TUICheckbox>
              </div>
            </div>
          </div>
        </fieldset>
      </form>
      <template #footer>
        <div class="schedule-footer">
          <TUIButton class="footer-button" variant="secondary" :disabled="isSubmitting" @click="$emit('update:open', false)">
            {{ t('Schedule.Cancel') }}
          </TUIButton>
          <TUIButton class="footer-button is-primary" variant="primary" :disabled="isSubmitting" @click="submit">
            {{ isSubmitting ? t('Schedule.Submitting') : (isEditing ? t('Schedule.Save') : t('Schedule.Confirm')) }}
          </TUIButton>
        </div>
      </template>
    </TUIDialog>
    <ScheduleShareDialog v-model:open="isShareOpen" :meeting="shareMeeting" mode="success" :host-name="userName" />
  </div>
</template>
<script setup lang="ts">
import { computed, getCurrentInstance, ref, watch } from 'vue';
import type { RoomInfo } from 'tuikit-atomicx-vue3/room';
import { IconCalendar, TUIButton, TUICheckbox, TUIDatePicker, TUIDialog, TUIInput, TUIOption, TUISelect, t } from '../../../base';
import ScheduleShareDialog from '../ScheduledListPC/ScheduleShareDialog.vue';
import type { ContactLoader } from '../../Participants/contactData';
import { useScheduleForm } from '../useScheduleForm';
import ScheduleAttendeeField from './ScheduleAttendeeField.vue';
import { PASSWORD_LENGTH, TOPIC_MAX } from './scheduleForm';
import type { ScheduleOutcome, ScheduleRoomInput } from './scheduleForm';
import {
  DURATION_MINUTES, TIMEZONE_VALUES, WEEKDAY_SHORT_KEYS, durationLabel,
  formatScheduleDate, formatScheduleMonth, timeSlots, timezoneLabel,
} from './scheduleUtils';
import type { TimezoneValue } from './scheduleUtils';

const props = defineProps<{
  loadContactList?: ContactLoader;
  open: boolean;
  userName: string;
  meeting?: RoomInfo | null;
  /** Prefills the topic of a new booking; ignored while editing `meeting`. */
  defaultRoomName?: string;
  /** Replaces the built-in booking and update; omit it to let RoomKit call the engine. */
  schedule?: (input: ScheduleRoomInput) => Promise<ScheduleOutcome>;
}>();
const emit = defineEmits<{
  'update:open': [open: boolean];
  'scheduled': [roomId: string, input: ScheduleRoomInput];
  /** The panel and its follow-up share dialog are both closed. */
  'closed': [];
}>();
const topicId = `meeting-topic-${getCurrentInstance()?.uid}`;
const attendeeField = ref<{ flushInput: () => void } | null>(null);
const {
  roomName, date, time, duration, timezone, scheduleAttendees,
  isPasswordProtected, password, hasPasswordError, isAllMicrophoneDisabled, isAllCameraDisabled,
  isSubmitting, isEditing, knownAttendeeNames, isShareOpen, shareMeeting,
  setPasswordProtected, setPassword, submit,
} = useScheduleForm(props, emit, () => attendeeField.value?.flushInput());
watch(() => props.open || isShareOpen.value, (isVisible, wasVisible) => {
  if (wasVisible && !isVisible) {
    emit('closed');
  }
});
const slots = timeSlots();
const weekdays = computed(() => WEEKDAY_SHORT_KEYS.map(key => t(key)));
</script>
<style scoped lang="scss" src="./SchedulePanel.scss"></style>
<style lang="scss" src="./SchedulePanel.global.scss"></style>
