import { useEffect, useState } from 'react';
import { TUIPopup } from '../../../base';
import { useI18n } from '../../../i18n';
import LocalNetworkInfoPC from '../LocalNetworkInfoPC/LocalNetworkInfoPC';
import NetworkMetricList from '../LocalNetworkInfoPC/NetworkMetricList';
import NetworkSignalBars from '../LocalNetworkInfoPC/NetworkSignalBars';
import { STABLE_NETWORK_STATUS, useLocalNetworkStatus } from '../LocalNetworkInfoPC/useLocalNetworkStatus';
import './LocalNetworkInfoMobile.scss';

export interface LocalNetworkInfoMobileProps {
  /** Education H5 passes this. Conference leaves it portrait and keeps the sheet. */
  orientation?: 'portrait' | 'landscape';
}

export function LocalNetworkInfoMobile(props: LocalNetworkInfoMobileProps) {
  const { orientation = 'portrait' } = props;
  const { t } = useI18n();
  const networkStatus = useLocalNetworkStatus();

  /**
   * The engine reports Unknown while nothing is published, which is the usual H5 entry
   * state with mic and camera off. The mobile topbar keeps the bars in place, so with
   * no report there is no sign of trouble to show.
   */
  const displayStatus = networkStatus.status ?? STABLE_NETWORK_STATUS;

  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setIsOpen(false);
  }, [orientation]);

  // Landscape opens the same popover as PC. Portrait keeps the bottom sheet.
  if (orientation === 'landscape') {
    return <LocalNetworkInfoPC showWhenUnknown />;
  }

  return (
    <>
      <div
        className="local-network-info-mobile"
        role="button"
        tabIndex={0}
        aria-label={t(displayStatus.label)}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            setIsOpen(!isOpen);
          }
        }}
      >
        <NetworkSignalBars level={displayStatus.level} />
      </div>

      <TUIPopup
        open={isOpen}
        height="auto"
        title={t(displayStatus.label)}
        onUpdateOpen={setIsOpen}
      >
        <NetworkMetricList network={networkStatus} large />
      </TUIPopup>
    </>
  );
}

export default LocalNetworkInfoMobile;
