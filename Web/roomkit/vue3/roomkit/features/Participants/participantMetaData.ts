import { useRoomParticipantState } from 'tuikit-atomicx-vue3/room';
import { toastRoomError } from '../../utils/roomError';

/**
 * Member-metadata access layer for the whole kit. A feature keeps
 * per-member state (trophy count, board permission, stars...) in
 * `participant.metaData`: one write and the engine syncs it to everyone,
 * late joiners read it from the roster, no extra signaling message.
 * Reads go straight to `participant.metaData`; this layer only writes
 * patches. What the values mean is each feature's own business.
 *
 * - Write: a patch merged over the store's latest synced record, queued
 *   per member so rapid writes run in issue order. The engine replaces
 *   the whole record, so without the merge one feature's write would
 *   wipe the keys every other feature owns.
 */

/** One write queue per member: rapid writes run in issue order, none dropped. */
const writeChains = new Map<string, Promise<boolean>>();

/**
 * Merges a patch into one member's metadata and writes it. Only the
 * patch's keys are overwritten; other keys keep the store's latest
 * synced values. Writes queue per member: rapid writes run one after
 * another in issue order, none dropped.
 *
 * A failure is logged and toasted here, with `fallback` as the wording
 * for codes without their own, and resolves false instead of rejecting;
 * the member's queue keeps serving the writes behind it.
 *
 * Deliberately not serialized through the shared participant busy lock:
 * that lock drops calls made while another member action runs, which
 * would lose rapid interactions.
 */
export function writeParticipantMetaData(
  userId: string,
  patch: Record<string, string>,
  fallback: string,
): Promise<boolean> {
  const { updateParticipantMetaData, participantList } = useRoomParticipantState();
  const previous = writeChains.get(userId) ?? Promise.resolve(true);
  const run = previous.then(async () => {
    const live = participantList.value.find(member => member.userId === userId)?.metaData ?? {};
    const merged = { ...live, ...patch };
    try {
      await updateParticipantMetaData({ userId, metaData: merged });
      return true;
    } catch (error) {
      console.error('[RoomKit.participants] metaData write failed:', error);
      toastRoomError(error, { fallback });
      return false;
    }
  });
  writeChains.set(userId, run);
  void run.then(() => {
    if (writeChains.get(userId) === run) {
      writeChains.delete(userId);
    }
  });
  return run;
}
