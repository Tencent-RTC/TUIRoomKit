import {
  DeviceStatus,
  VideoStreamType,
  useDeviceState,
  useLoginState,
} from 'tuikit-atomicx-react/room';
import type { RoomParticipant } from 'tuikit-atomicx-react/room';
import { IconMark, TUIButton } from '../../../base';
import { useI18n } from '../../../i18n';
import { useWhiteboardState } from '../WhiteboardState';
import type { WhiteboardToolbarApps } from '../WhiteboardState';
import { toastRoomError } from '../../../utils/roomError';
import './AnnotationButton.scss';

export interface AnnotationButtonProps {
  participant: RoomParticipant;
  streamType: VideoStreamType;
  toolBarApps?: WhiteboardToolbarApps;
}

export function AnnotationButton(props: AnnotationButtonProps) {
  const { participant, streamType, toolBarApps } = props;
  const { t } = useI18n();
  const { loginUserInfo } = useLoginState();
  const { screenStatus } = useDeviceState();
  const { isAnnotationOn, startAnnotation, stopAnnotation } = useWhiteboardState();

  const isLocal = participant.userId === loginUserInfo?.userId;
  /** A local share tile without a real screen share is the local board, whose toolbar stays open. */
  const isLocalBoard = isLocal && screenStatus === DeviceStatus.Off;
  const isShareTile = streamType === VideoStreamType.Screen && !isLocalBoard;

  function toggle() {
    const isStopping = isAnnotationOn;
    const run = isStopping ? stopAnnotation() : startAnnotation(toolBarApps ? { toolBarApps } : undefined);
    run.catch((error: unknown) => {
      console.warn('[AnnotationButton] toggle annotation failed:', error);
      toastRoomError(error, { fallback: isStopping ? 'Whiteboard.AnnotationStopFailed' : 'Whiteboard.AnnotationStartFailed' });
    });
  }

  if (!isShareTile) {
    return null;
  }
  return (
    <TUIButton
      className="annotation-button"
      variant="primary"
      size="sm"
      iconSlot={<IconMark size={16} />}
      onClick={(event) => {
        event.stopPropagation();
        toggle();
      }}
    >
      {isAnnotationOn ? t('Whiteboard.EndAnnotation') : t('Whiteboard.Annotation')}
    </TUIButton>
  );
}

export default AnnotationButton;
