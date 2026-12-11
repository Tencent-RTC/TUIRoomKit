import { forwardRef, useImperativeHandle, useRef } from 'react';
import type { RoomInfo } from 'tuikit-atomicx-react/room';
import { useScheduledRoomActions } from '../useScheduleDetail';
import { useScheduleList } from '../useScheduleList';
import type { ScheduleCalendarExpose } from '../useScheduleList';
import MeetingCalendar from './MeetingCalendar';
import ScheduleCancelDialog from './ScheduleCancelDialog';
import ScheduleShareDialog from './ScheduleShareDialog';

export interface ScheduledListPCProps {
  onJoin?: (roomId: string) => void;
  onEdit?: (meeting: RoomInfo) => void;
}

export type ScheduledListPCExpose = ScheduleCalendarExpose;

export const ScheduledListPC = forwardRef<ScheduledListPCExpose, ScheduledListPCProps>((props, ref) => {
  const { onJoin, onEdit } = props;
  const { scheduledRoomList, currentUserId, now, isLoading, loadError, getScheduledRoomList } = useScheduleList();
  const {
    isShareOpen, setIsShareOpen, shareMeeting, shareMode, hostName, isCancelOpen, setIsCancelOpen, isCancelling,
    openShare, editScheduledRoom, openCancel, confirmCancel,
  } = useScheduledRoomActions(meeting => onEdit?.(meeting), scheduledRoomList);
  const calendar = useRef<ScheduleCalendarExpose>(null);
  useImperativeHandle(ref, () => ({ selectDate: (date: Date) => calendar.current?.selectDate(date) }));

  return (
    <>
      <MeetingCalendar
        ref={calendar}
        meetings={scheduledRoomList}
        now={now}
        currentUserId={currentUserId}
        loading={isLoading}
        error={loadError}
        onJoin={roomId => onJoin?.(roomId)}
        onRefresh={getScheduledRoomList}
        onEdit={editScheduledRoom}
        onShare={meeting => openShare(meeting, 'invite')}
        onDetail={meeting => openShare(meeting, 'detail')}
        onCancel={openCancel}
      />
      <ScheduleShareDialog open={isShareOpen} onUpdateOpen={setIsShareOpen} meeting={shareMeeting} mode={shareMode} hostName={hostName} />
      <ScheduleCancelDialog open={isCancelOpen} onUpdateOpen={setIsCancelOpen} busy={isCancelling} onConfirm={confirmCancel} />
    </>
  );
});

ScheduledListPC.displayName = 'ScheduledListPC';

export default ScheduledListPC;
