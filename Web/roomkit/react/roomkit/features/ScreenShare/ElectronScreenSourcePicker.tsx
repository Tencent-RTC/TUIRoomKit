import { useEffect, useState, useSyncExternalStore } from 'react';
import { TUIButton, TUICheckbox, TUIDialog, TUILoading, useI18n } from '../../base';
import { getElectronScreenShareBridge } from './electronScreenSource';
import type { ScreenSource } from './electronScreenSource';
import { shareSystemAudio } from './useScreenShare';
import './ElectronScreenSourcePicker.scss';

interface PickerProps {
  onClose: () => void;
  onConfirm: (sourceId: string) => void;
}

export default function ElectronScreenSourcePicker({ onClose, onConfirm }: PickerProps) {
  const { t } = useI18n();
  const bridge = getElectronScreenShareBridge();
  const [sources, setSources] = useState<ScreenSource[]>();
  const [selectedId, setSelectedId] = useState('');
  const [failed, setFailed] = useState(false);
  const [denied, setDenied] = useState(false);
  const audio = useSyncExternalStore(shareSystemAudio.subscribe, shareSystemAudio.getSnapshot);

  useEffect(() => {
    if (!bridge || failed) return undefined;
    let cancelled = false;
    Promise.all([bridge.getSources(), bridge.getPermissionStatus?.()]).then(([list, permission]) => {
      if (cancelled) return;
      setDenied(permission === 'denied');
      setSources(list);
      setSelectedId(list.find(source => source.kind === 'screen')?.id ?? '');
    }).catch(() => {
      if (!cancelled) setFailed(true);
    });
    return () => {
      cancelled = true;
    };
  }, [bridge, failed]);

  function renderSources(kind: ScreenSource['kind']) {
    const items = sources?.filter(source => source.kind === kind);
    if (!items?.length) return null;
    return (
      <>
        <div>{t(kind === 'screen' ? 'ScreenShare.PickerScreens' : 'ScreenShare.PickerWindows')}</div>
        <div className="share-source-grid">
          {items.map((source, index) => {
            const label = kind === 'screen' ? t('ScreenShare.PickerDesktopIndex', { index: index + 1 }) : source.name;
            return (
              <button
                type="button"
                key={source.id}
                className="share-source-item"
                aria-pressed={selectedId === source.id}
                onClick={() => setSelectedId(source.id === selectedId ? '' : source.id)}
                title={label}
              >
                {source.thumbnail && <img src={source.thumbnail} alt="" loading="lazy" />}
                {label}
              </button>
            );
          })}
        </div>
      </>
    );
  }

  return (
    <TUIDialog
      open
      title={t('ScreenShare.PickerTitle')}
      width="720px"
      confirmText={t('ScreenShare.PickerShare')}
      cancelText={t('ScreenShare.Cancel')}
      confirmDisabled={!selectedId}
      onConfirm={() => onConfirm(selectedId)}
      onClose={onClose}
    >
      <div className="share-source-picker">
        {failed && (
          <div>
            {t('ScreenShare.PickerLoadFailed')}
            <TUIButton onClick={() => setFailed(false)}>{t('ScreenShare.PickerRetry')}</TUIButton>
          </div>
        )}
        {!failed && !sources && <TUILoading />}
        {sources?.length === 0 && (
          <div>
            {t(denied ? 'ScreenShare.PickerPermissionHint' : 'ScreenShare.PickerEmpty')}
            {denied && bridge?.openPermissionSettings && (
              <TUIButton onClick={() => void bridge.openPermissionSettings?.()}>{t('ScreenShare.PickerOpenSettings')}</TUIButton>
            )}
          </div>
        )}
        {renderSources('screen')}
        {renderSources('window')}
      </div>
      <TUICheckbox
        modelValue={audio}
        onUpdateModelValue={(value) => {
          shareSystemAudio.value = value;
        }}
      >
        {t('ScreenShare.PickerShareAudio')}
      </TUICheckbox>
    </TUIDialog>
  );
}
