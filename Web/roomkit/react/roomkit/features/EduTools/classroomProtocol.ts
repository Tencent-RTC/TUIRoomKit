import { useRoomState } from 'tuikit-atomicx-react/room';
import type { RoomParticipant } from 'tuikit-atomicx-react/room';
import { TUIToast, t } from '../../base';
import { EDU_CLASS_EVENT_ID, sendNotice } from '../Chat/customMessage';
import { useParticipantMetaData, useWriteParticipantMetaData } from '../Participants/participantMetaData';

/**
 * Classroom state kept on participant metaData. Only the teacher writes it: class-wide
 * keys on the teacher, per-student keys on that student. atomicx has no room-level
 * metadata, and the engine caps each member's metaData at 60 characters.
 * The trophy count follows the same pattern and lives in `Trophy/trophyActions.ts`.
 */

/** On the teacher: the teacher's camera holds the main area and the shared content the side seat. */
const SWAP_KEY = 'edu.swap';
/** On the student: the teacher allows this student to draw on the shared content. */
const BOARD_AUTH_KEY = 'edu.boardAuth';

type MetaDataHolder = Pick<RoomParticipant, 'metaData'>;

export function readSwapped(teacher?: MetaDataHolder): boolean {
  return teacher?.metaData?.[SWAP_KEY] === '1';
}

export function readBoardAuthorized(student?: MetaDataHolder): boolean {
  return student?.metaData?.[BOARD_AUTH_KEY] === '1';
}

/**
 * React reads and writes metaData through hooks: the writer needs the live roster, and the
 * reader keeps a successful write visible when the engine does not echo it to the writer.
 */
export function useClassroomProtocol() {
  // `currentRoom` is a live getter, so the notice reads it through the state object after the await.
  const roomState = useRoomState();
  const readMetaData = useParticipantMetaData();
  const writeParticipantMetaData = useWriteParticipantMetaData();

  function isSwapped(teacher?: RoomParticipant): boolean {
    return !!teacher && readSwapped({ metaData: readMetaData(teacher) });
  }

  function isBoardAuthorized(student?: RoomParticipant): boolean {
    return !!student && readBoardAuthorized({ metaData: readMetaData(student) });
  }

  async function setSwapped(teacher: RoomParticipant, swapped: boolean): Promise<void> {
    await writeParticipantMetaData(teacher.userId, { [SWAP_KEY]: swapped ? '1' : '0' }, 'Participants.ActionFailure.failed');
  }

  /** Grants or revokes a student's drawing; the teacher is told, the class sees a chat line. */
  async function setBoardAuthorized(student: RoomParticipant, studentName: string, authorized: boolean): Promise<void> {
    const patch = { [BOARD_AUTH_KEY]: authorized ? '1' : '0' };
    if (!await writeParticipantMetaData(student.userId, patch, 'Participants.ActionFailure.failed')) {
      return;
    }
    TUIToast.success(t(authorized ? 'Education.AuthOnTeacher' : 'Education.AuthOffTeacher', { name: studentName }));
    // Fire-and-forget timeline line: a failed send drops the line, the
    // permission itself rides the student's metaData and stays authoritative.
    const roomId = roomState.currentRoom?.roomId;
    if (roomId) {
      void sendNotice(EDU_CLASS_EVENT_ID, roomId, authorized ? 'board-auth-on' : 'board-auth-off', {
        targetName: studentName,
      }).catch((error) => {
        console.error('[RoomKit.classroom] board notice failed:', error);
      });
    }
  }

  return { isSwapped, isBoardAuthorized, setSwapped, setBoardAuthorized };
}
