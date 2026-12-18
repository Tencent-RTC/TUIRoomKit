import { IconClose, TUIIconButton } from '../../../base';
import { useI18n } from '../../../i18n';
import TopbarButton from '../../../layouts/TopbarButton';
import NetworkMetricList from './NetworkMetricList';
import NetworkSignalBars from './NetworkSignalBars';
import { STABLE_NETWORK_STATUS, useLocalNetworkStatus } from './useLocalNetworkStatus';
import './LocalNetworkInfoPC.scss';

export interface LocalNetworkInfoPCProps {
  /**
   * H5 landscape keeps the bars before the engine reports a quality.
   * PC leaves the chip out until a report arrives.
   */
  showWhenUnknown?: boolean;
}

export function LocalNetworkInfoPC(props: LocalNetworkInfoPCProps) {
  const { showWhenUnknown = false } = props;
  const { t } = useI18n();
  const networkStatus = useLocalNetworkStatus();

  /** Unknown has nothing to report, so the PC chip stays out of the topbar until stats arrive */
  const displayStatus = networkStatus.status ?? (showWhenUnknown ? STABLE_NETWORK_STATUS : null);

  if (!displayStatus) {
    return null;
  }

  return (
    <TopbarButton
      dropdownSlot={({ close }) => (
        <div className="local-network-panel">
          <header className="local-network-panel-head">
            <span className="local-network-panel-title">{t(displayStatus.label)}</span>
            <TUIIconButton className="local-network-panel-close" aria-label={t('Network.Close')} onClick={close}>
              <IconClose size={12} />
            </TUIIconButton>
          </header>
          <NetworkMetricList network={networkStatus} />
        </div>
      )}
    >
      {/* TopbarButton is already the chip and centres the bars. */}
      <NetworkSignalBars level={displayStatus.level} />
    </TopbarButton>
  );
}

export default LocalNetworkInfoPC;
