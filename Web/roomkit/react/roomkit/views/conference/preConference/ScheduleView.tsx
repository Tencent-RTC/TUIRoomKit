import { useRoomKitState } from '../../../core/useRoomKitState';
import { useState } from 'react';
import { useLoginState } from 'tuikit-atomicx-react/room';
import { RoomKitProvider } from '../../../base';
import SchedulePanel from '../../../features/Schedule/SchedulePanel/SchedulePanel';
import { scheduleRoomWithId } from '../../../features/Schedule/scheduleActions';

interface ScheduleViewProps {
  roomId: string;
  defaultRoomName?: string;
  onClosed: () => void;
}

export default function ScheduleView({ roomId, defaultRoomName, onClosed }: ScheduleViewProps) {
  const { contactList } = useRoomKitState();
  const { loginUserInfo } = useLoginState();
  const [open, setOpen] = useState(true);
  return (
    <RoomKitProvider cover>
      <SchedulePanel
        contactList={contactList}
        open={open}
        onUpdateOpen={setOpen}
        userName={loginUserInfo?.userName || loginUserInfo?.userId || ''}
        defaultRoomName={defaultRoomName}
        schedule={input => scheduleRoomWithId(roomId, input)}
        onClosed={onClosed}
      />
    </RoomKitProvider>
  );
}
