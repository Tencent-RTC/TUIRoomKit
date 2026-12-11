<template>
  <TUIDialog
    :open="open"
    width="min(860px, calc(100vw - 40px))"
    height="min(68vh, 540px)"
    :style="bareStyle"
    :confirm-text="''"
    :cancel-text="''"
    @update:open="onOpenChange"
  >
    <template #header>
      <div class="edu-roster-head">
        <h2 class="edu-roster-title">
          {{ t('Education.Roster.Title') }}
        </h2>
        <button
          class="edu-roster-close"
          type="button"
          :aria-label="t('Education.Roster.Close')"
          @click="onOpenChange(false)"
        >
          <IconClose :size="12" />
        </button>
      </div>
    </template>

    <div
      class="edu-roster-body"
      :class="{ 'is-en': isEnglishWording }"
      :style="{ '--edu-roster-cols': String(columns.length) }"
    >
      <div class="edu-roster-tools">
        <span class="edu-roster-tab">
          {{ t('Education.Roster.Members') }}
          <em class="edu-roster-count">{{ joinedCountLabel }}</em>
        </span>
        <TUIInput
          v-model="searchKeyword"
          class="edu-roster-search"
          size="sm"
          :placeholder="t('Education.Roster.Search')"
          :maxlength="SEARCH_MAX"
          clearable
        >
          <template #prefix>
            <IconSearch :size="13" />
          </template>
        </TUIInput>
      </div>

      <div class="edu-roster-table">
        <div class="edu-roster-row is-head">
          <button
            class="edu-roster-sort"
            :class="{ 'is-active': sortKey === 'name' }"
            type="button"
            @click="setSort('name')"
          >
            {{ t('Education.Roster.Members') }}
          </button>
          <template v-for="column in columns" :key="column">
            <span v-if="column !== 'trophy'" class="edu-roster-head-cell">{{ columnLabel(column) }}</span>
            <span v-else class="edu-roster-sort-wrap" :class="{ 'is-active': sortKey === 'trophy' }">
              <button
                class="edu-roster-sort"
                :class="{ 'is-active': sortKey === 'trophy' }"
                type="button"
                @click="setSort('trophy')"
              >
                {{ columnLabel(column) }}
              </button>
              <span class="edu-roster-sort-carets">
                <button
                  class="edu-roster-sort-caret"
                  :class="{ 'is-on': sortKey === 'trophy' && sortAsc }"
                  type="button"
                  :aria-label="t('Education.Roster.SortAsc', { label: columnLabel(column) })"
                  @click="setSort('trophy', 'asc')"
                />
                <button
                  class="edu-roster-sort-caret is-desc"
                  :class="{ 'is-on': sortKey === 'trophy' && !sortAsc }"
                  type="button"
                  :aria-label="t('Education.Roster.SortDesc', { label: columnLabel(column) })"
                  @click="setSort('trophy', 'desc')"
                />
              </span>
            </span>
          </template>
        </div>

        <TUIList
          class="edu-roster-list"
          variant="plain"
          height="100%"
          :item-height="40"
        >
          <template #empty>
            <div class="edu-roster-empty" :class="{ 'is-search': isSearchEmpty }">
              <template v-if="isSearchEmpty">
                <IconSearchEmpty class="edu-roster-empty-art" />
                <div class="edu-roster-empty-title">
                  {{ t('Participants.SearchEmpty') }}
                </div>
                <div class="edu-roster-empty-desc">
                  {{ searchEmptyCopy.before }}<mark>{{ searchEmptyCopy.query }}</mark>{{ searchEmptyCopy.after }}
                </div>
                <button class="edu-roster-empty-clear" type="button" @click="clearSearch">
                  {{ t('Participants.ClearSearch') }}
                </button>
              </template>
              <template v-else>
                <IconMembers class="edu-roster-empty-icon" :size="40" />
                <span class="edu-roster-empty-text">{{ t('Participants.Empty') }}</span>
              </template>
            </div>
          </template>
          <EduRosterRow
            v-for="row in rows"
            :key="row.userId"
            :row="row"
            :columns="columns"
            :viewer-is-teacher="viewerIsTeacher"
          />
        </TUIList>
      </div>
    </div>

    <template #footer>
      <div class="edu-roster-foot">
        <TUIAvatar class="edu-roster-foot-avatar" :src="teacher.avatarUrl" :alt="teacher.name" :size="24" />
        <span class="edu-roster-foot-attend">{{ attendanceLabel }}</span>
        <label v-if="showMuteAll && canManageMembers" class="edu-roster-mute-all">
          <span>{{ t('Participants.MuteAll') }}</span>
          <TUISwitch
            size="sm"
            :model-value="microphoneControl.active"
            :aria-label="t('Participants.MuteAll')"
            @change="toggleAllMicrophone"
          />
        </label>
      </div>
    </template>
  </TUIDialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';
import {
  IconClose,
  IconMembers,
  IconSearch,
  IconSearchEmpty,
  TUIAvatar,
  TUIDialog,
  TUIInput,
  TUIList,
  TUISwitch,
  t,
  useI18n,
} from '../../../base';
import { useRoomParticipantState, useRoomState } from 'tuikit-atomicx-vue3/room';
import type { RoomParticipant, RoomUser } from 'tuikit-atomicx-vue3/room';
import { readTrophyCount } from '../../EduTools/Trophy/trophyActions';
import {
  matchesParticipantQuery,
  participantDisplayName,
  useParticipantAutoLoad,
  useParticipantPermission,
  useRoomControls,
} from '../../Participants/participantData';
import { useRoomControlActions } from '../../Participants/participantActions';
import EduRosterRow from './EduRosterRow.vue';
import type { EduRosterColumnKey, EduRosterRowData } from './EduRosterRow.vue';

/**
 * EDU onetoone class roster dialog, from the interaction design
 * (ClassRoster-edu). Only the education scene uses it, so the roster logic
 * lives here in the components instead of the shared participants data
 * layer: this file owns the member source, search, sorting
 * and the footer; the row component owns its own cell states. Shared
 * member-domain pieces (list loading, permissions, display names, search
 * matching) are imported from the participants data layer.
 *
 * The shell is TUIDialog with its spacing escape hatch zeroed so the content
 * owns the whole panel; the body is tools + fixed header row + TUIList for
 * the scrolling rows.
 */

const props = defineProps<{
  open: boolean;
  /** Small-class roster only. Students still stay hidden behind canManageMembers. */
  showMuteAll?: boolean;
}>();

const emit = defineEmits<{
  'update:open': [open: boolean];
}>();

/** Zero the dialog's built-in padding and gaps; slots own every pixel. */
const bareStyle: CSSProperties = {
  '--rk-dialog-padding': '0',
  '--rk-dialog-header-gap': '0',
  '--rk-dialog-footer-gap': '0',
};

function onOpenChange(open: boolean): void {
  emit('update:open', open);
}

useParticipantAutoLoad();
const { currentRoom, getScheduledAttendees } = useRoomState();
const { localParticipant, participantList } = useRoomParticipantState();
const { isLocal, isRoomOwner, canManageMembers } = useParticipantPermission();
const { microphoneControl } = useRoomControls();
const { toggleAllMicrophone } = useRoomControlActions({ education: true });

/** Non-zh wording falls back to English, so the roster widens for anything not zh. */
const { language } = useI18n();
const isEnglishWording = computed(() => !language.value.toLowerCase().startsWith('zh'));

/** In the onetoone classroom the room owner is the teacher. */
const viewerIsTeacher = isRoomOwner;

/**
 * Onetoone columns from ClassRoster-edu: whiteboard auth, then devices and trophy.
 * Mute and remove stay on the teacher view.
 */
const columns = computed<EduRosterColumnKey[]>(() => {
  if (!viewerIsTeacher.value) {
    return ['board', 'mic', 'cam', 'trophy'];
  }
  return ['board', 'mic', 'cam', 'trophy', 'mute', 'kick'];
});

// Search and sorting, driven by the header carets.
/** Matches the login userId ceiling so a full id still fits; names match by substring. */
const SEARCH_MAX = 32;
const searchKeyword = ref('');
type EduRosterSortKey = 'name' | 'trophy';
const sortKey = ref<EduRosterSortKey>('name');
const sortAsc = ref(true);

/** Switch column on caret click, or flip direction when the header is clicked. */
function setSort(key: EduRosterSortKey, direction?: 'asc' | 'desc') {
  if (direction === 'asc' || direction === 'desc') {
    sortKey.value = key;
    sortAsc.value = direction === 'asc';
    return;
  }
  if (sortKey.value === key) {
    sortAsc.value = !sortAsc.value;
    return;
  }
  sortKey.value = key;
  // The trophy list reads best from most awards down.
  sortAsc.value = key !== 'trophy';
}

/**
 * Booked users for this class. Loaded while the roster is open so students
 * who have not entered can still be listed (ClassRoster-edu offline rows).
 */
const scheduledAttendees = ref<RoomUser[]>([]);
let attendeeRequest = 0;

async function loadScheduledAttendees(roomId: string) {
  const request = ++attendeeRequest;
  const collected: RoomUser[] = [];
  try {
    let cursor = '';
    do {
      // The next page cursor comes back from this request, so the pages cannot run together.
      // eslint-disable-next-line no-await-in-loop
      const page = await getScheduledAttendees({ roomId, cursor });
      if (request !== attendeeRequest) return;
      collected.push(...page.attendees);
      cursor = page.cursor;
    } while (cursor);
    if (request === attendeeRequest) scheduledAttendees.value = collected;
  } catch (error) {
    console.error('[EduRoster] Failed to load scheduled attendees:', error);
    if (request === attendeeRequest) scheduledAttendees.value = [];
  }
}

watch(
  () => [props.open, currentRoom.value?.roomId ?? ''] as const,
  ([open, roomId], previous) => {
    if (!open || !roomId) return;
    if (previous && previous[1] !== roomId) scheduledAttendees.value = [];
    void loadScheduledAttendees(roomId);
  },
  { immediate: true },
);

/** The room owner (teacher) is pinned on top; students follow below. */
const teacherId = computed(() => currentRoom.value?.roomOwner?.userId ?? '');
const members = computed(() => {
  const local = localParticipant.value;
  const others = participantList.value.filter(item => item.userId !== local?.userId);
  return local ? [local, ...others] : others;
});
const teacherParticipant = computed(() =>
  members.value.find(item => item.userId === teacherId.value));
const students = computed(() => members.value.filter(item => item.userId !== teacherId.value));

function compareMembers(left: RoomParticipant, right: RoomParticipant): number {
  let result = 0;
  if (sortKey.value === 'trophy') {
    result = readTrophyCount(left) - readTrophyCount(right);
  }
  if (!result) {
    result = participantDisplayName(left).localeCompare(participantDisplayName(right), 'zh');
  }
  return sortAsc.value ? result : -result;
}

/** Placeholder ids left behind when a booked profile cannot be resolved. */
const INVALID_USER_ID = /#|not[_-]?found/i;

/** Booked students still outside the room. Joining removes them from this list. */
const absentMembers = computed(() => {
  const present = new Set(members.value.map(item => item.userId));
  const ownerId = teacherId.value;
  const seen = new Set<string>();
  return scheduledAttendees.value.flatMap((user) => {
    const userId = user.userId.trim();
    if (!userId || seen.has(userId) || present.has(userId) || userId === ownerId) return [];
    if (INVALID_USER_ID.test(userId)) return [];
    seen.add(userId);
    return [{
      userId,
      name: (user.userName || userId).trim() || userId,
      avatarUrl: user.avatarUrl || '',
    }];
  });
});

const rows = computed<EduRosterRowData[]>(() => {
  const toRow = (participant: RoomParticipant, isTeacher = false): EduRosterRowData => {
    const isSelf = isLocal(participant);
    return {
      participant,
      userId: participant.userId,
      name: participantDisplayName(participant),
      avatarUrl: participant.avatarUrl || '',
      isSelf,
      isTeacher,
      isOffline: false,
      trophyCount: readTrophyCount(participant),
    };
  };
  const studentRows = students.value
    .filter(participant => matchesParticipantQuery(participant, searchKeyword.value))
    .sort(compareMembers)
    .map(participant => toRow(participant));
  // Offline students stay under everyone in the room. Sorting only reorders
  // that group; it never pulls a missing student above one who has joined.
  const absentRows = absentMembers.value
    .filter((member) => {
      const keyword = searchKeyword.value.trim().toLowerCase();
      if (!keyword) return true;
      return member.name.toLowerCase().includes(keyword) || member.userId.toLowerCase().includes(keyword);
    })
    .sort((left, right) => {
      const result = left.name.localeCompare(right.name, 'zh');
      return sortAsc.value ? result : -result;
    })
    .map((member): EduRosterRowData => ({
      userId: member.userId,
      name: member.name,
      avatarUrl: member.avatarUrl,
      isSelf: false,
      isTeacher: false,
      isOffline: true,
      trophyCount: 0,
    }));
  // The teacher stays pinned first and is exempt from the column sorting.
  const teacher = teacherParticipant.value;
  const teacherRows = teacher && matchesParticipantQuery(teacher, searchKeyword.value)
    ? [toRow(teacher, true)]
    : [];
  return [...teacherRows, ...studentRows, ...absentRows];
});

const isSearchEmpty = computed(() => Boolean(searchKeyword.value.trim()) && rows.value.length === 0);

/** Split the description around the query so the keyword can be marked without v-html. */
const searchEmptyCopy = computed(() => {
  const query = searchKeyword.value.trim();
  const marker = '\u0000';
  const text = t('Participants.SearchEmptyDesc', { query: marker });
  const splitAt = text.indexOf(marker);
  if (splitAt < 0) {
    return { before: text, query, after: '' };
  }
  return {
    before: text.slice(0, splitAt),
    query,
    after: text.slice(splitAt + marker.length),
  };
});
/** In-room members over in-room plus booked students who have not entered. */
const onlineCount = computed(() => members.value.length);
const totalCount = computed(() => onlineCount.value + absentMembers.value.length);
const joinedCountLabel = computed(() => `(${onlineCount.value}/${totalCount.value})`);
const attendanceLabel = computed(() => t('Education.Roster.Attendance', {
  online: onlineCount.value,
  total: totalCount.value,
}));

/** Footer: the room owner record carries name and avatar. */
const teacher = computed(() => ({
  name: currentRoom.value?.roomOwner?.userName || currentRoom.value?.roomOwner?.userId || '',
  avatarUrl: currentRoom.value?.roomOwner?.avatarUrl || '',
}));

function columnLabel(column: EduRosterColumnKey): string {
  switch (column) {
    case 'mic':
      return t('Education.Roster.Microphone');
    case 'cam':
      return t('Education.Roster.Camera');
    case 'trophy':
      return t('Education.Roster.Trophy');
    case 'board':
      return t('Education.Roster.Authorize');
    case 'mute':
      return t('Education.Roster.Mute');
    case 'kick':
      return t('Education.Roster.Remove');
    default:
      return column;
  }
}

function clearSearch(): void {
  searchKeyword.value = '';
}
</script>

<style scoped lang="scss" src="./EduRoster.scss"></style>
<style lang="scss" src="./EduRoster.global.scss"></style>
