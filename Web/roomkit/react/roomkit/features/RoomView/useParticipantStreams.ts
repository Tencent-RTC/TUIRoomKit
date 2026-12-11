import { useEffect, useRef, useState } from 'react';
import { DeviceStatus, VideoStreamType, useRoomParticipantState } from 'tuikit-atomicx-react/room';
import type { RoomParticipant } from 'tuikit-atomicx-react/room';
import { useShareParticipants } from '../Whiteboard/WhiteboardState';
import { createParticipantComparator, nextSpeakerState } from './layoutRules';
import type { SpeakerState } from './layoutRules';

export type StreamInfo = {
  participant: RoomParticipant;
  streamType: VideoStreamType;
};

/** What a layout hands each tile's overlay slot; `tileRole` tells the stage from a strip thumb.
    `isStreamStopped` comes from RoomParticipantView: the stream shows no picture. */
export type TileSlotScope = StreamInfo & {
  tileRole?: 'stage' | 'thumb';
  isStreamStopped: boolean;
};

export function isCameraOff({ participant, streamType }: StreamInfo): boolean {
  return streamType === VideoStreamType.Camera && participant.cameraStatus !== DeviceStatus.On;
}

/** Sorted camera streams + optional screen share, for conference layout surfaces. */
export function useParticipantStreams() {
  const { localParticipant, participantList, participantWithScreen } = useShareParticipants();

  const cameraStreamList: StreamInfo[] = [...participantList]
    .sort(createParticipantComparator(localParticipant?.userId ?? ''))
    .map(participant => ({ participant, streamType: VideoStreamType.Camera }));

  const screenStream: StreamInfo | null = participantWithScreen
    ? { participant: participantWithScreen, streamType: VideoStreamType.Screen }
    : null;

  const participantStreamList = screenStream ? [screenStream, ...cameraStreamList] : cameraStreamList;

  return { cameraStreamList, screenStream, participantStreamList };
}

/**
 * Picks for surfaces that hold a single stream.
 * - speakerStream: the current speaker's camera, or self until anyone speaks.
 * - stageStream: a screen share first, then speakerStream.
 */
export function useSingleStageStream() {
  const { localParticipant, participantList, participantWithScreen } = useShareParticipants();
  const { speakingUsers } = useRoomParticipantState();

  const [speakerState, setSpeakerState] = useState<SpeakerState>({ speakerId: '', lastHeardAt: 0 });
  const localRef = useRef(localParticipant);
  localRef.current = localParticipant;

  useEffect(() => {
    const local = localRef.current;
    const mutedLocalUserId = local?.microphoneStatus === DeviceStatus.Off ? local.userId : '';
    setSpeakerState(state => nextSpeakerState(state, speakingUsers, Date.now(), mutedLocalUserId));
  }, [speakingUsers]);

  /** Nothing until someone speaks. */
  const { speakerId } = speakerState;
  const currentSpeaker = localParticipant?.userId === speakerId
    ? localParticipant
    : participantList.find(item => item.userId === speakerId);

  const speakerParticipant = currentSpeaker ?? localParticipant;
  const speakerStream: StreamInfo | null = speakerParticipant
    ? { participant: speakerParticipant, streamType: VideoStreamType.Camera }
    : null;

  const stageStream: StreamInfo | null = participantWithScreen
    ? { participant: participantWithScreen, streamType: VideoStreamType.Screen }
    : speakerStream;

  return { speakerStream, stageStream };
}
