import type { CSSProperties, ReactNode } from 'react';
import { RoomParticipantRole, useLoginState, useRoomParticipantState, useRoomState } from 'tuikit-atomicx-react/room';
import { t, useI18n } from '../../../base/i18n';
import { useSilenceAll } from '../customMessage';
import { useChatChannel } from '../useChatChannel';
import ChatNoticeCard from './ChatNoticeCard';
import type { ChatMessageMetaScope } from './ChatMessage';
import MessageInputMobile from './MessageInputMobile';
import MessageInputPC from './MessageInputPC';
import MessageList from './MessageList';
import { CHAT_COMPOSER_KEY, provideChatComposer } from './useChatComposer';
import { useMessageActions } from './useMessageActions';
import './RoomChat.scss';

export interface RoomChatProps {
  /** Renders the touch list and the mobile composer. */
  mobile?: boolean;
  /** Mobile composer: the panel is on screen, so the keyboard may open. */
  isActive?: boolean;
  isShowNotice?: boolean;
  /** Notice editing permission supplied by the scene view. */
  canEditNotice?: boolean;
  /** Whether member notices render in this list. */
  isShowMemberNotice?: boolean;
  /** Hides the composer's toolbar row. */
  isHideOperator?: boolean;
  /** Hides message timestamps. */
  isHideTimestamp?: boolean;
  /** Tints the room owner's bubbles with the self-message accent. */
  isHighlightOwner?: boolean;
  /** Composer placeholder; the room default applies when unset. */
  placeholder?: string;
  /** Swaps the jump circle for an "N new messages" pill while rows land unread. */
  isShowNewMessages?: boolean;
  /** Scene chrome (the education title bar); the panel itself stays scene-agnostic. */
  headerSlot?: ReactNode;
  /** Replaces each message's timestamp after the sender name. */
  metaSlot?: (scope: ChatMessageMetaScope) => ReactNode;
  className?: string;
  style?: CSSProperties;
}

export function RoomChat(props: RoomChatProps) {
  const {
    mobile = false,
    isShowMemberNotice = false,
    isHideOperator = false,
    isHideTimestamp = false,
    isHighlightOwner = false,
    placeholder: placeholderProp,
    isShowNewMessages = false,
    headerSlot,
    metaSlot,
    className,
    style,
  } = props;
  const isActive = props.isActive ?? !mobile;

  useI18n();
  const { localParticipant } = useRoomParticipantState();
  const { currentRoom } = useRoomState();
  const { loginUserInfo } = useLoginState();

  const channel = currentRoom?.roomId || '';
  const canUseChatContext = Boolean(currentRoom?.roomId && loginUserInfo?.userId);
  const isHostOrAdmin = localParticipant?.role === RoomParticipantRole.Owner
    || localParticipant?.role === RoomParticipantRole.Admin;
  const { silenceAll } = useSilenceAll();
  const inputDisabled = (
    (silenceAll && !isHostOrAdmin)
    || Boolean(localParticipant?.isMessageDisabled)
    || Boolean(currentRoom?.isAllMessageDisabled && !isHostOrAdmin)
  );
  const placeholder = inputDisabled
    ? t('RoomChat.disabled_placeholder')
    : placeholderProp ?? t('RoomChat.input_placeholder');
  const messageActionList = useMessageActions();
  const composer = provideChatComposer();
  useChatChannel({ channel, isActive });

  return (
    <CHAT_COMPOSER_KEY.Provider value={composer}>
      {canUseChatContext && (
        <div
          key={channel}
          className={['chat-panel', mobile ? 'room-chat-mobile' : '', className].filter(Boolean).join(' ')}
          style={style}
          onDoubleClick={mobile ? event => event.stopPropagation() : undefined}
        >
          {headerSlot}
          {props.isShowNotice && <ChatNoticeCard channel={channel} canEdit={props.canEditNotice} />}
          <MessageList
            className="chat-panel-list"
            mobile={mobile}
            channel={channel}
            messageActionList={messageActionList}
            isShowMemberNotice={isShowMemberNotice}
            isHideTimestamp={isHideTimestamp}
            isHighlightOwner={isHighlightOwner}
            isShowNewMessages={isShowNewMessages}
            metaSlot={metaSlot}
          />
          {mobile
            ? (
              <MessageInputMobile
                className="chat-panel-input"
                channel={channel}
                placeholder={placeholder}
                disabled={inputDisabled}
                active={isActive}
              />
            )
            : (
              <MessageInputPC
                className="chat-panel-input"
                channel={channel}
                placeholder={placeholder}
                disabled={inputDisabled}
                isHideOperator={isHideOperator}
              />
            )}
        </div>
      )}
    </CHAT_COMPOSER_KEY.Provider>
  );
}

export default RoomChat;
