import { useRoomParticipantState } from 'tuikit-atomicx-react/room';
import type { TranscriberLanguage, TranscriberMessage } from 'tuikit-atomicx-react/room';
import type { CaptionDisplayMode } from './constants';

type CaptionParticipant = {
  userId: string;
  nameCard?: string;
  userName?: string;
  avatarUrl?: string;
};

let participantList: CaptionParticipant[] = [];

/**
 * Name and avatar lookups read the room list captured by the latest caption render.
 * Call this from any component that uses `getDisplayName` or `getDisplayAvatar`.
 */
export function useCaptionParticipants() {
  const { participantList: list } = useRoomParticipantState();
  participantList = list;
  return list;
}

const getParticipant = (userId: string) => participantList.find(participant => participant.userId === userId);

export const getDisplayName = (userId: string) => {
  const participant = getParticipant(userId);
  return participant?.nameCard || participant?.userName || participant?.userId || userId;
};

export const getDisplayAvatar = (userId: string) => getParticipant(userId)?.avatarUrl || '';

/**
 * Concatenate consecutive caption turns without forcing a visual jump.
 * CJK and already-punctuated tails stay glued; Latin words get a space.
 */
export const joinCaptionText = (left: string, right: string): string => {
  if (!left) {
    return right;
  }
  if (!right) {
    return left;
  }
  const glueWithSpace = !/[\s\u3400-\u9fff。！？、，,；;：:]$/.test(left)
    && !/^[\s\u3400-\u9fff]/.test(right);
  return glueWithSpace ? `${left} ${right}` : `${left}${right}`;
};

/**
 * Picks the translation for `targetLanguage` from a message. Matches the exact
 * tag first, then the base language (`zh-cn` matches `zh`), and falls back to
 * the first translation. The fallback keeps members seeing the room-wide
 * translation when the owner's language choice differs from their local
 * preference, since translation config is room-wide but the preference is not.
 */
const getTranslationText = (message: TranscriberMessage, language: TranscriberLanguage | ''): string => {
  const translations = message.translationTexts ?? [];
  const target = String(language ?? '').trim().toLowerCase();
  if (!target || translations.length === 0) {
    return '';
  }
  const targetBase = target.split('-')[0];
  const matched = translations.find(item => (
    item.language === target || item.language.split('-')[0] === targetBase
  ));
  return (matched ?? translations[0]).text;
};

/**
 * Transcript and captions both read source first, then translation. `translation`
 * is empty when `mode` is `source-only` or the utterance has no target text.
 * The caption overlay always requests `bilingual` so hide can animate the
 * existing slot closed instead of deleting the string and snapping height.
 */
export const getRecordLines = (
  message: TranscriberMessage,
  targetLanguage: TranscriberLanguage | '',
  mode: CaptionDisplayMode,
): { source: string; translation: string } => {
  const source = message.sourceText;
  if (mode === 'source-only') {
    return { source, translation: '' };
  }
  return { source, translation: getTranslationText(message, targetLanguage) };
};
