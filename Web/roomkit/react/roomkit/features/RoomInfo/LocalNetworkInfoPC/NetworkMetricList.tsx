import { useDeviceState } from 'tuikit-atomicx-react/room';
import { IconArrowRight } from '../../../base';
import { useI18n } from '../../../i18n';
import './NetworkMetricList.scss';

export interface NetworkMetricListProps {
  /** H5 portrait sheet: larger type, the popup owns the side padding. */
  large?: boolean;
}

export function NetworkMetricList(props: NetworkMetricListProps) {
  const { large = false } = props;
  const { t } = useI18n();
  const { networkInfo } = useDeviceState();

  /**
   * Both loss figures share the one label the previous RoomKit used; the arrow tells the
   * direction apart, the way it did there.
   */
  const metrics = [
    { id: 'delay', label: 'Network.Latency', value: networkInfo?.delay ?? 0, unit: 'ms', direction: null },
    { id: 'up', label: 'Network.PacketLoss', value: networkInfo?.upLoss ?? 0, unit: '%', direction: 'up' },
    { id: 'down', label: 'Network.PacketLoss', value: networkInfo?.downLoss ?? 0, unit: '%', direction: 'down' },
  ];

  return (
    <div className={['network-metric-list', large ? 'is-large' : ''].filter(Boolean).join(' ')}>
      {metrics.map(metric => (
        <div key={metric.id} className="network-metric">
          <span className="network-metric-label">
            {t(metric.label)}
            {metric.direction && (
              <IconArrowRight
                size={14}
                className={`network-metric-arrow network-metric-arrow-${metric.direction}`}
              />
            )}
          </span>
          <span className="network-metric-value">
            {metric.value}
            <span className="network-metric-unit">{metric.unit}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

export default NetworkMetricList;
