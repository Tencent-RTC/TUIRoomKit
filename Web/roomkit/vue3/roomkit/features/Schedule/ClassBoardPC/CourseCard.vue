<template>
  <article
    class="preclass-course"
    :class="{ 'is-live': live, 'is-compact': compact }"
    tabindex="0"
    @click="emit('open', course)"
    @keydown.enter.self.prevent="emit('open', course)"
  >
    <div class="preclass-course-when">
      <span class="preclass-course-mode" :class="MODE_TAG_CLASS[course.classMode]">{{ t(CLASS_MODES[course.classMode].label) }}</span>
      <b class="preclass-course-start">{{ formatClock(course.start) }}</b>
      <span class="preclass-course-end">{{ formatClock(course.end) }}</span>
    </div>
    <div class="preclass-course-main">
      <div class="preclass-course-head">
        <h3 class="preclass-course-title">
          {{ course.title }}
        </h3>
        <em class="preclass-course-status" :class="{ 'is-live': live }">
          {{ t(live ? 'Preclass.StatusLive' : 'Preclass.StatusIdle') }}
        </em>
      </div>
      <p class="preclass-course-sub">
        <span>{{ durationLabel(Math.round((course.end - course.start) / 60)) }}</span>
        <span class="preclass-course-id">
          {{ t('Preclass.RoomId') }} {{ course.roomId }}
          <button
            type="button"
            class="preclass-copy"
            :class="{ 'is-copied': copied === 'room' }"
            :aria-label="t('Preclass.CopyRoomId')"
            @click.stop="copy('room', course.roomId)"
          >
            <IconCheck v-if="copied === 'room'" :size="12" />
            <IconCopy v-else :size="12" />
          </button>
        </span>
      </p>
      <div class="preclass-course-foot">
        <span class="preclass-course-person">
          <i class="preclass-course-avatar">{{ course.teacherName.slice(0, 1) }}</i>
          <span>{{ course.teacherName }}</span>
        </span>
        <div class="preclass-course-ops" @click.stop>
          <span v-if="canManage && course.isMine" class="preclass-course-more">
            <CourseMoreMenu :live="live" @command="emit('more', course, $event)" />
          </span>
          <TUIButton
            class="preclass-course-op"
            variant="secondary"
            @click="copyInvite"
          >
            {{ copied === 'invite' ? t('Preclass.Copied') : t('Preclass.CopyInvite') }}
          </TUIButton>
          <TUIButton
            class="preclass-course-op"
            :variant="live ? 'primary' : 'secondary'"
            @click="emit('join', course.roomId)"
          >
            {{ t('Preclass.EnterClass') }}
          </TUIButton>
        </div>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { IconCheck, IconCopy, TUIButton, t } from '../../../base';
import CourseMoreMenu from './CourseMoreMenu.vue';
import { inviteText, useCopyFeedback } from '../classCopy';
import { durationLabel, formatClock } from '../classScheduleTime';
import { CLASS_MODES } from '../classMode';
import type { ClassCourse } from '../classTypes';
import type { CourseMoreCommand } from '../useClassSchedule';

const props = defineProps<{
  course: ClassCourse;
  link: string;
  canManage: boolean;
  /** Tighter foot actions and a press state, for the phone card list. */
  compact?: boolean;
}>();

const emit = defineEmits<{
  join: [roomId: string];
  open: [course: ClassCourse];
  more: [course: ClassCourse, command: CourseMoreCommand];
  /** The invite text reached the clipboard; hosts track sharing through it. */
  invite: [course: ClassCourse];
}>();

const { copied, copy } = useCopyFeedback();

async function copyInvite() {
  await copy('invite', inviteText(props.course, props.link));
  if (copied.value === 'invite') {
    emit('invite', props.course);
  }
}

const live = computed(() => props.course.status === 'live');

/** Class-mode tag skins: 1v1 orange, small green, large blue, per the design. */
const MODE_TAG_CLASS: Record<ClassCourse['classMode'], string> = {
  oneOnOne: 'is-1v1',
  small: 'is-small',
  large: 'is-large',
};
</script>

<style scoped lang="scss">
.preclass-course {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr);
  gap: 14px;
  padding: 12px;
  cursor: pointer;
  background: var(--pre-fill);
  border-radius: 14px;
  outline: none;
  transition: background 0.15s, box-shadow 0.15s;
}

.preclass-course:hover {
  background: var(--pre-fill-hover);
}

.preclass-course.is-compact:active {
  opacity: 0.92;
}

.preclass-course:focus-visible {
  box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--rk-brand) 60%, transparent);
}

.preclass-course-when {
  display: flex;
  flex-direction: column;
  gap: 2px;
  align-items: center;
  justify-content: center;
  padding: 10px 0;
  font-variant-numeric: tabular-nums;
  background: color-mix(in srgb, var(--rk-text-primary) 5%, transparent);
  border-radius: 10px;
}

.preclass-course.is-live .preclass-course-when {
  background: color-mix(in srgb, var(--rk-brand) 14%, transparent);
}

.preclass-course-mode {
  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 7px;
  margin-bottom: 6px;
  font-size: 12px;
  font-weight: 650;
  line-height: 1;
  letter-spacing: 0.02em;
  border-radius: 4px;
}

.preclass-course-mode.is-small {
  color: var(--rk-green-500);
  background: color-mix(in srgb, var(--rk-green-500) 14%, transparent);
}

.preclass-course-mode.is-large {
  color: var(--rk-blue-500);
  background: color-mix(in srgb, var(--rk-blue-500) 14%, transparent);
}

.preclass-course-mode.is-1v1 {
  color: var(--rk-orange-500);
  background: color-mix(in srgb, var(--rk-orange-500) 14%, transparent);
}

.preclass-course-start {
  font-size: 20px;
  font-weight: 650;
  line-height: 22px;
  color: var(--rk-text-primary);
}

.preclass-course-end {
  font-size: 14px;
  line-height: 16px;
  color: var(--rk-text-tertiary);
}

.preclass-course-main {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  padding: 2px 0;
}

.preclass-course-head {
  display: flex;
  gap: 10px;
  align-items: baseline;
  min-width: 0;
}

.preclass-course-title {
  flex: 0 1 auto;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  font-size: 16px;
  font-weight: 600;
  line-height: 20px;
  color: var(--rk-text-primary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.preclass-course-status {
  display: inline-flex;
  flex: none;
  gap: 5px;
  align-items: center;
  font-size: 14px;
  font-style: normal;
  line-height: 20px;
  color: var(--rk-text-tertiary);
}

.preclass-course-status.is-live {
  color: var(--rk-brand);
}

.preclass-course-status.is-live::before {
  width: 6px;
  height: 6px;
  content: '';
  background: var(--rk-brand);
  border-radius: 50%;
  animation: preclass-live-pulse 1.6s ease-out infinite;
}

@keyframes preclass-live-pulse {
  0% {
    box-shadow: 0 0 0 0 color-mix(in srgb, var(--rk-brand) 55%, transparent);
  }

  70%,
  100% {
    box-shadow: 0 0 0 6px color-mix(in srgb, var(--rk-brand) 0%, transparent);
  }
}

@media (prefers-reduced-motion: reduce) {
  .preclass-course-status.is-live::before {
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--rk-brand) 22%, transparent);
    animation: none;
  }
}

.preclass-course-more {
  display: inline-flex;
  flex: none;
  align-self: center;
}

.preclass-course-sub {
  display: flex;
  align-items: center;
  margin: 0;
  font-size: 14px;
  line-height: 18px;
  color: var(--rk-text-tertiary);
}

.preclass-course-sub > span:not(:last-child)::after {
  margin: 0 8px;
  content: '·';
  opacity: 0.6;
}

.preclass-course-id {
  display: inline-flex;
  gap: 4px;
  align-items: center;
}

.preclass-copy {
  display: grid;
  flex: none;
  place-items: center;
  width: 16px;
  height: 16px;
  padding: 0;
  color: var(--rk-text-tertiary);
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 4px;
}

.preclass-copy:hover {
  color: var(--rk-text-primary);
  background: var(--pre-fill);
}

.preclass-copy.is-copied {
  color: var(--rk-brand);
}

.preclass-course-foot {
  display: flex;
  gap: 16px;
  align-items: center;
  padding-top: 8px;
  margin-top: auto;
}

.preclass-course.is-compact .preclass-course-foot {
  gap: 8px;
}

.preclass-course-person {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  min-width: 0;
  font-size: 14px;
  line-height: 18px;
  color: var(--rk-text-secondary);
  white-space: nowrap;
}

.preclass-course-avatar {
  display: grid;
  flex: none;
  place-items: center;
  width: 20px;
  height: 20px;
  font-size: 12px;
  font-style: normal;
  font-weight: 600;
  color: var(--rk-brand);
  background: color-mix(in srgb, var(--rk-brand) 18%, transparent);
  border-radius: 50%;
}

.preclass-course-ops {
  display: flex;
  flex: none;
  gap: 8px;
  align-items: center;
  margin-left: auto;
}

.rk-btn.preclass-course-op {
  height: 32px;
  padding: 0 14px;
  font-size: 14px;
  font-weight: 500;
  border: 0;
  border-radius: 9px;
  transition: background 0.15s, filter 0.15s;
}

.preclass-course.is-compact .rk-btn.preclass-course-op {
  padding: 0 12px;
}

.rk-btn-secondary.preclass-course-op {
  background: var(--pre-fill-hover);
}

.rk-btn-secondary.preclass-course-op:hover:not(:disabled) {
  background: color-mix(in srgb, var(--rk-text-primary) 13%, transparent);
}

.rk-btn-primary.preclass-course-op {
  font-weight: 600;
}

.rk-btn-primary.preclass-course-op:hover:not(:disabled) {
  background: var(--rk-brand);
  filter: brightness(1.08);
}
</style>
