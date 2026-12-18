import { ref, shallowReadonly, shallowRef } from 'vue';
import type { Component } from 'vue';
import type { ContactListProvider, ShareLink, WidgetVisible } from './roomkit/types';
import type { CoursewareItem, RoomKitContact, RoomKitInterceptorAction, RoomKitInterceptorHandler } from './roomkitManager/types';

type InterceptorAction = `${RoomKitInterceptorAction}`;

const participantViewUI = shallowRef<Component>();
const widgetVisible = ref<WidgetVisible>({});
const shareLink = shallowRef<ShareLink>();
const contactList = shallowRef<ContactListProvider>();
const coursewareList = shallowRef<readonly CoursewareItem[]>([]);
const interceptors = new Map<InterceptorAction, Set<RoomKitInterceptorHandler>>();

function setParticipantViewUI(component?: Component) {
  participantViewUI.value = component;
}

function setWidgetVisible(visible?: WidgetVisible) {
  widgetVisible.value = visible ? { ...widgetVisible.value, ...visible } : {};
}

function setShareLink(link?: ShareLink) {
  shareLink.value = link;
}

function setContactList(provider?: RoomKitContact[] | ContactListProvider) {
  if (Array.isArray(provider)) {
    const contacts = [...provider];
    contactList.value = () => contacts;
  } else {
    contactList.value = provider;
  }
}

function setCoursewareList(files: CoursewareItem[]) {
  coursewareList.value = files.map(file => ({ ...file }));
}

function addInterceptor(action: InterceptorAction, handler: RoomKitInterceptorHandler): () => void {
  const handlers = interceptors.get(action) ?? new Set<RoomKitInterceptorHandler>();
  interceptors.set(action, handlers);
  handlers.add(handler);
  let removed = false;
  return () => {
    if (!removed) {
      handlers.delete(handler);
      removed = true;
    }
  };
}

function runInterceptors(action: InterceptorAction): Promise<boolean> | undefined {
  const handlers = interceptors.get(action);
  return handlers?.size ? runHandlers(action, handlers) : undefined;
}

async function runHandlers(action: InterceptorAction, handlers: Set<RoomKitInterceptorHandler>): Promise<boolean> {
  try {
    for (const handler of [...handlers]) {
      // eslint-disable-next-line no-await-in-loop
      if (await handler() === false || interceptors.get(action) !== handlers) {
        return false;
      }
    }
    return true;
  } catch (error) {
    console.error(`[RoomKitManager.onWill] ${action} interceptor failed; the action was cancelled:`, error);
    return false;
  }
}

function reset() {
  interceptors.forEach(handlers => handlers.clear());
  interceptors.clear();
  coursewareList.value = [];
  contactList.value = undefined;
  shareLink.value = undefined;
}

const roomKitState = {
  participantViewUI,
  widgetVisible,
  shareLink,
  contactList,
  coursewareList: shallowReadonly(coursewareList),
  setParticipantViewUI,
  setWidgetVisible,
  setShareLink,
  setContactList,
  setCoursewareList,
  addInterceptor,
  runInterceptors,
  reset,
} as const;

export function useRoomKitState() {
  return roomKitState;
}
