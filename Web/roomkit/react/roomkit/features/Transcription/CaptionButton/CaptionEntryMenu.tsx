import { IconInfo, TUIDropdownItem, TUIDropdownSeparator } from '../../../base';
import { useI18n } from '../../../i18n';
import { useCaptionEntryMenu } from './useCaptionEntryMenu';
import './CaptionEntryMenu.scss';

export interface CaptionEntryMenuProps {
  transcriptOpen: boolean;
}

export function CaptionEntryMenu(props: CaptionEntryMenuProps) {
  const { transcriptOpen } = props;
  const { t } = useI18n();
  const { showWaitHint, items } = useCaptionEntryMenu(transcriptOpen, () => {});

  return (
    <div className="asr-menu">
      {showWaitHint && (
        <div className="asr-menu-hint" role="note">
          <IconInfo size={14} />
          <span>{t('AITools.WaitHost')}</span>
        </div>
      )}
      {showWaitHint && <TUIDropdownSeparator />}
      {items.map((item, index) => (
        item.divider
          ? <TUIDropdownSeparator key={`divider-${index}`} />
          : (
            <TUIDropdownItem
              key={item.command ?? `item-${index}`}
              command={item.command}
              disabled={item.disabled}
              className={item.checked ? 'is-on' : undefined}
            >
              {item.icon ? <item.icon size={14} /> : null}
              <span>{item.label}</span>
            </TUIDropdownItem>
          )
      ))}
    </div>
  );
}

export default CaptionEntryMenu;
