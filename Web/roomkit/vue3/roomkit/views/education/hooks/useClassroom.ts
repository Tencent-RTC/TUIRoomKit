import { computed, ref, watch } from 'vue';
import { useLoginState, useRoomParticipantState, useRoomState } from 'tuikit-atomicx-vue3/room';
import type { RoomParticipant } from 'tuikit-atomicx-vue3/room';
import { useParticipantAutoLoad } from '../../../features/Participants/participantData';
import { readBoardAuthorized, readSwapped, setSwapped } from '../../../features/EduTools/classroomProtocol';

export type SeatRole = 'teacher' | 'student';

/** Classroom layout modes; the room id pattern decides which one a class runs. */
export enum ClassMode {
  /** One teacher and one student in the two-seat layout. */
  OneToOne = 'onetoone',
  /** One teacher and up to six students from the same list. */
  Small = 'small',
}

/** A small class shows this many students from list order. 1v1 keeps one seated student instead. */
const SMALL_CLASS_STUDENT_LIMIT = 6;

/** `edu_small_*` is a small (1v6) class. Every other room id, including `edu_1v1_*`, stays onetoone. */
export function parseClassMode(roomId?: string): ClassMode {
  return roomId?.startsWith('edu_small_') ? ClassMode.Small : ClassMode.OneToOne;
}

/** Portrait H5 small class fills every seat; an empty seat is `undefined`. PC and landscape show only who has joined. */
export function padStudentSeats(students: RoomParticipant[]): (RoomParticipant | undefined)[] {
  const missing = SMALL_CLASS_STUDENT_LIMIT - students.length;
  return missing > 0 ? [...students, ...Array.from({ length: missing }, () => undefined)] : students;
}

/**
 * Classroom state and the swap control. The classroom view calls it once and hands
 * the result to the board and the notices; the view remounts for every class,
 * so nothing here survives into the next one.
 *
 * The room owner is the teacher. Everyone else is a student. A 1v1 class keeps the
 * seated student until they leave. A small class shows the first six in list order.
 */
export function useClassroom() {
  // The participant list stays empty until something loads it.
  useParticipantAutoLoad();

  const { currentRoom } = useRoomState();
  const { localParticipant, participantList, participantWithScreen } = useRoomParticipantState();
  const { loginUserInfo } = useLoginState();

  const classMode = computed(() => parseClassMode(currentRoom.value?.roomId));
  const teacherId = computed(() => currentRoom.value?.roomOwner?.userId ?? '');
  const isTeacher = computed(() => !!teacherId.value && teacherId.value === loginUserInfo.value?.userId);

  /** The local entry carries live device state, so it replaces the list copy; list order is kept. */
  const members = computed(() => {
    const local = localParticipant.value;
    const list = participantList.value.map(item => (
      local && item.userId === local.userId ? local : item
    ));
    return local && !list.some(item => item.userId === local.userId) ? [...list, local] : list;
  });

  const teacher = computed(() => members.value.find(item => item.userId === teacherId.value));

  // 1v1: once seated, the student keeps the seat while still in the room.
  const seatedStudentId = ref('');
  watch([members, teacherId], ([list, ownerId]) => {
    if (!ownerId) {
      return;
    }
    const isStillSeated = list.some(item => item.userId === seatedStudentId.value && item.userId !== ownerId);
    if (!isStillSeated) {
      seatedStudentId.value = list.find(item => item.userId !== ownerId)?.userId ?? '';
    }
  }, { immediate: true });

  const students = computed(() => {
    if (classMode.value === ClassMode.OneToOne) {
      const seated = members.value.find(item => item.userId === seatedStudentId.value);
      return seated ? [seated] : [];
    }
    return members.value
      .filter(item => item.userId !== teacherId.value)
      .slice(0, SMALL_CLASS_STUDENT_LIMIT);
  });

  /** Moving the share out of the main area needs both pictures: the teacher present and a whiteboard or screen share up. */
  const hasTeacherAndShare = computed(() => !!teacher.value && !!participantWithScreen.value);
  const isSwapped = computed(() => readSwapped(teacher.value));
  const isShareInMain = computed(() => !(isSwapped.value && hasTeacherAndShare.value));
  const canToggleShareInMain = computed(() => isTeacher.value && hasTeacherAndShare.value);

  /** Undefined until the local entry loads, so the state found on entry is not read as a change. */
  const isSelfDrawingAllowed = computed(() => (
    localParticipant.value ? readBoardAuthorized(localParticipant.value) : undefined
  ));

  /** Trades the main area between the shared content and the teacher's camera. Teacher only. */
  async function toggleShareInMain() {
    if (isTeacher.value && teacher.value) {
      await setSwapped(teacher.value, !isSwapped.value);
    }
  }

  return {
    classMode,
    isTeacher,
    teacher,
    students,
    isShareInMain,
    canToggleShareInMain,
    isSelfDrawingAllowed,
    toggleShareInMain,
  };
}

export type Classroom = ReturnType<typeof useClassroom>;
