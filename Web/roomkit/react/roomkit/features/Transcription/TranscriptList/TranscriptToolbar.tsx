import type { ReactNode } from 'react';
import { IconCopy, IconSearch, IconSettings, TUIInput, TUIPopover } from '../../../base';
import { useI18n } from '../../../i18n';
import './TranscriptToolbar.scss';

export interface TranscriptToolbarProps {
  asrOn: boolean;
  mobile?: boolean;
  settingsPressed?: boolean;
  keyword: string;
  searchOpen: boolean;
  onKeywordChange: (value: string) => void;
  onToggleSearch: () => void;
  onCloseSearch: () => void;
  onCopy: () => void;
  onSettings: () => void;
  onCloseSettings: () => void;
  settingsSlot?: ReactNode;
}

export function TranscriptToolbar(props: TranscriptToolbarProps) {
  const {
    asrOn,
    mobile = false,
    settingsPressed = false,
    keyword,
    searchOpen,
    onKeywordChange,
    onToggleSearch,
    onCloseSearch,
    onCopy,
    onSettings,
    onCloseSettings,
    settingsSlot,
  } = props;
  const { t } = useI18n();

  function onSettingsOpenChange(open: boolean) {
    if (open) {
      onSettings();
    } else {
      onCloseSettings();
    }
  }

  return (
    <div className={['transcript-toolbar', mobile ? 'transcript-toolbar-mobile' : ''].filter(Boolean).join(' ')}>
      {searchOpen
        ? (
          <TUIInput
            className="transcript-toolbar-search"
            modelValue={keyword}
            size="sm"
            autoFocus
            placeholder={t('AITools.SearchPlaceholder')}
            prefixSlot={<IconSearch size={14} />}
            onUpdateModelValue={value => onKeywordChange(String(value ?? ''))}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                onCloseSearch();
              }
            }}
          />
        )
        : (
          <span className={['transcript-toolbar-status', !asrOn ? 'is-off' : ''].filter(Boolean).join(' ')}>
            <i />
            {asrOn ? t('AITools.RecordStatusOn') : t('AITools.RecordStatusIdle')}
          </span>
        )}
      <div className="transcript-toolbar-actions">
        <button
          className={['transcript-toolbar-action', searchOpen ? 'is-on' : ''].filter(Boolean).join(' ')}
          type="button"
          aria-pressed={searchOpen}
          onClick={(event) => {
            event.stopPropagation();
            onToggleSearch();
          }}
        >
          <IconSearch size={16} />
        </button>
        <button
          className="transcript-toolbar-action"
          type="button"
          onClick={onCopy}
        >
          <IconCopy size={16} />
        </button>
        {settingsSlot != null
          ? (
            <TUIPopover
              open={settingsPressed}
              placement="bottom-end"
              padded={false}
              onUpdateOpen={onSettingsOpenChange}
              contentSlot={settingsSlot}
            >
              <button
                className={['transcript-toolbar-action', settingsPressed ? 'is-on' : ''].filter(Boolean).join(' ')}
                type="button"
                aria-pressed={settingsPressed}
              >
                <IconSettings size={16} />
              </button>
            </TUIPopover>
          )
          : (
            <button
              className="transcript-toolbar-action"
              type="button"
              onClick={onSettings}
            >
              <IconSettings size={16} />
            </button>
          )}
      </div>
    </div>
  );
}

export default TranscriptToolbar;
