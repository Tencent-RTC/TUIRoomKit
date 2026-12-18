import { useMemo } from 'react';
import { setUIConfig as setBaseUIConfig, useUIConfig as useBaseUIConfig, useI18n } from '../../base';
import { roomKitState, useRoomKitState } from '../useRoomKitState';
import type { UIConfig } from '../roomkit/types';
import type { RoomKitUIConfig } from './types';

export function applyUIConfig(options: RoomKitUIConfig | UIConfig): void {
  setBaseUIConfig(options);
  const patch: Pick<UIConfig, 'participantViewUI' | 'widgetVisible' | 'shareLink' | 'contactList'> = {};
  if ('participantViewUI' in options) {
    patch.participantViewUI = options.participantViewUI;
  }
  if ('widgetVisible' in options) {
    patch.widgetVisible = options.widgetVisible ? { ...roomKitState.getSnapshot().widgetVisible, ...options.widgetVisible } : {};
  }
  if ('shareLink' in options) {
    patch.shareLink = options.shareLink;
  }
  if ('contactList' in options) {
    patch.contactList = options.contactList;
  }
  if (Object.keys(patch).length) {
    roomKitState.update(patch);
  }
}

export const setUIConfig: (options: UIConfig) => void = applyUIConfig;

export function useUIConfig() {
  const { uiConfig: base } = useBaseUIConfig();
  const { language } = useI18n();
  const { participantViewUI, widgetVisible, shareLink, contactList } = useRoomKitState();
  const uiConfig = useMemo(() => ({
    ...base, language, participantViewUI, widgetVisible, shareLink, contactList,
  }), [base, language, participantViewUI, widgetVisible, shareLink, contactList]);
  return { uiConfig, setUIConfig };
}
