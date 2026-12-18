import { reactive, toRefs } from 'vue';
import { setUIConfig as setBaseUIConfig, useUIConfig as useBaseUIConfig } from '../../base';
import { useRoomKitState } from '../useRoomKitState';
import type { UIConfig } from '../roomkit/types';
import type { RoomKitUIConfig } from './types';

const roomKitState = useRoomKitState();
const uiConfig = reactive({
  ...toRefs(useBaseUIConfig().uiConfig),
  participantViewUI: roomKitState.participantViewUI,
  widgetVisible: roomKitState.widgetVisible,
  shareLink: roomKitState.shareLink,
  contactList: roomKitState.contactList,
});

export function applyUIConfig(options: RoomKitUIConfig | UIConfig): void {
  setBaseUIConfig(options);
  if ('participantViewUI' in options) {
    roomKitState.setParticipantViewUI(options.participantViewUI);
  }
  if ('widgetVisible' in options) {
    roomKitState.setWidgetVisible(options.widgetVisible);
  }
  if ('shareLink' in options) {
    roomKitState.setShareLink(options.shareLink);
  }
  if ('contactList' in options) {
    roomKitState.setContactList(options.contactList);
  }
}

/** @deprecated Use useUIConfig().setUIConfig or RoomKitManager.setUIConfig instead. */
export const setUIConfig: (options: UIConfig) => void = applyUIConfig;

export function useUIConfig() {
  return { uiConfig, setUIConfig };
}
