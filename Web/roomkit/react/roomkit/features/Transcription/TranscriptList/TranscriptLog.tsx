import { forwardRef, useImperativeHandle } from 'react';
import { useAITranscriberState } from 'tuikit-atomicx-react/room';
import { IconTranscriptEmpty, TUIAvatar, TUIList, TUIListItem } from '../../../base';
import { useI18n } from '../../../i18n';
import { formatTimestampToTime } from '../../../utils/formatTimestamp';
import {
  getDisplayAvatar,
  getDisplayName,
  getRecordLines,
  useCaptionParticipants,
} from '../display';
import TypingDots from './TypingDots';
import type { CaptionDisplayMode } from '../constants';
import './TranscriptLog.scss';

interface RecordEntry {
  key: string;
  avatarUrl: string;
  speakerName: string;
  time: string;
  sourceText: string;
  translationText: string;
  isLive: boolean;
}

export interface TranscriptLogProps {
  targetLanguage?: string;
  captionMode?: CaptionDisplayMode;
  keyword?: string;
  /** H5 sheet: tighter padding and name line, dark jump button. */
  mobile?: boolean;
}

export interface TranscriptLogHandle {
  getLogSnapshot: () => { text: string; count: number };
}

export const TranscriptLog = forwardRef<TranscriptLogHandle, TranscriptLogProps>(
  (props, ref) => {
    const {
      targetLanguage = '',
      captionMode = 'bilingual',
      keyword = '',
      mobile = false,
    } = props;
    useCaptionParticipants();
    const { t } = useI18n();
    const { realtimeMessageList } = useAITranscriberState();
    const keywordLabel = keyword.trim();

    const visibleGroups = ((): RecordEntry[] => {
      const entries: RecordEntry[] = [];
      realtimeMessageList
        .filter(message => (
          Boolean(message.sourceText)
          && typeof message.timestamp === 'number'
          && Number.isFinite(message.timestamp)
        ))
        .sort((a, b) => a.timestamp - b.timestamp)
        .forEach((message, messageIndex) => {
          const speakerUserId = message.speakerUserId || 'unknown';
          const speakerName = getDisplayName(speakerUserId);
          const isLive = message.isCompleted === false;
          const { source, translation } = getRecordLines(
            message,
            targetLanguage,
            captionMode,
          );
          if (!source) {
            return;
          }

          const searchableTexts = [speakerName, source, translation];
          if (keyword && !searchableTexts.join('\n').toLowerCase().includes(keyword.toLowerCase())) {
            return;
          }

          entries.push({
            key: message.segmentId || `${speakerUserId}-${message.timestamp}-${messageIndex}`,
            avatarUrl: getDisplayAvatar(speakerUserId),
            speakerName,
            time: formatTimestampToTime(message.timestamp, 'HH:mm:ss'),
            sourceText: source,
            translationText: translation,
            isLive,
          });
        });
      return entries;
    })();

    const isSearchEmpty = Boolean(keywordLabel) && visibleGroups.length === 0;
    const isIdleEmpty = !keywordLabel && visibleGroups.length === 0;

    useImperativeHandle(ref, () => ({
      getLogSnapshot() {
        const text = visibleGroups.map((entry) => {
          const translation = entry.translationText ? `\n${entry.translationText}` : '';
          return `[${entry.time}] ${entry.speakerName}：${entry.sourceText}${translation}`;
        }).join('\n');
        return { text, count: visibleGroups.length };
      },
    }), [visibleGroups]);

    return (
      <div className={['transcript-list', mobile ? 'transcript-list-mobile' : ''].filter(Boolean).join(' ')}>
        {isSearchEmpty && (
          <div className="transcript-empty is-middle">
            {t('AITools.SearchNoResult', { keyword: keywordLabel })}
          </div>
        )}
        {!isSearchEmpty && isIdleEmpty && (
          <div className="transcript-empty is-middle">
            <IconTranscriptEmpty
              className="transcript-empty-icon"
              size={26}
            />
            <div>{t('AITools.TranscriptEmpty')}</div>
          </div>
        )}
        {!isSearchEmpty && !isIdleEmpty && (
          <div className="transcript-scroll">
            <TUIList
              className="transcript-log"
              variant="plain"
              height="100%"
              itemSize="auto"
              itemHeight={72}
              overscan={8}
              scrollbar
              stickToBottom={!keyword}
              atBottomThreshold={32}
              jumpToEnd
              jumpLabel={t('RoomChat.jump_to_latest')}
            >
              {visibleGroups.map(group => (
                <TUIListItem
                  key={group.key}
                  className="transcript-entry"
                >
                  <TUIAvatar
                    className="transcript-entry-avatar"
                    src={group.avatarUrl}
                    alt={group.speakerName}
                    size={24}
                  />
                  <div className="transcript-entry-main">
                    <div className="transcript-entry-head">
                      <span className="transcript-entry-name">
                        {group.speakerName}
                      </span>
                      <span className="transcript-entry-time">{group.time}</span>
                    </div>
                    <div className="transcript-entry-bubble">
                      <div className="transcript-entry-text">
                        {group.sourceText}
                        {group.isLive
                          ? <TypingDots className="transcript-typing" />
                          : null}
                      </div>
                      {group.translationText
                        ? (
                          <div className="transcript-entry-trans">
                            {group.translationText}
                            {group.isLive
                              ? <TypingDots className="transcript-typing" />
                              : null}
                          </div>
                        )
                        : null}
                    </div>
                  </div>
                </TUIListItem>
              ))}
            </TUIList>
          </div>
        )}
      </div>
    );
  },
);

TranscriptLog.displayName = 'TranscriptLog';

export default TranscriptLog;
