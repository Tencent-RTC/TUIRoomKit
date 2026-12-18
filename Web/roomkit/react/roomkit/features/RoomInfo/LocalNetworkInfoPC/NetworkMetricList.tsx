import { IconArrowRight, IconCam, IconMic, IconNet, IconShare } from '../../../base';
import { useI18n } from '../../../i18n';
import type { useLocalNetworkStatus, useQualityMonitor } from './useLocalNetworkStatus';
import './NetworkMetricList.scss';

export interface NetworkMetricListProps {
  network: ReturnType<typeof useLocalNetworkStatus>;
  /** H5 portrait sheet: larger type, the popup owns the side padding. */
  large?: boolean;
}

export function NetworkMetricList(props: NetworkMetricListProps) {
  const { network, large = false } = props;
  const { t } = useI18n();

  /**
   * Both loss figures share the one label the previous RoomKit used; the arrow tells the
   * direction apart, the way it did there.
   */
  const metrics = [
    { label: 'Network.Latency', value: network.delay, unit: 'ms', direction: null, tone: network.delayTone },
    ...network.loss.map(item => ({ ...item, label: 'Network.PacketLoss', unit: '%' })),
  ];

  return (
    <div className={['network-metric-list', large ? 'is-large' : ''].filter(Boolean).join(' ')}>
      {metrics.map(metric => (
        <div key={metric.direction ?? metric.label} className={metric.tone ? `network-metric is-${metric.tone}` : 'network-metric'}>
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
            {metric.value ?? '--'}
            {metric.value != null && <span className="network-metric-unit">{metric.unit}</span>}
          </span>
        </div>
      ))}
    </div>
  );
}

export default NetworkMetricList;

const STATUS_LABELS = {
  stability: 'QualityMonitor.StatusGood',
  fluctuation: 'QualityMonitor.StatusFair',
  lag: 'QualityMonitor.StatusWeak',
  disconnected: 'Network.Disconnected',
} as const;

type QualityMonitorProps = ReturnType<typeof useQualityMonitor> & { mobile?: boolean };

export function QualityMonitor({ network, audio, tables, mobile }: QualityMonitorProps) {
  const { t } = useI18n();
  return (
    <div className={mobile ? 'quality-monitor is-mobile' : 'quality-monitor'}>
      <section>
        <div className="stats-heading">
          <IconNet />
          {t('QualityMonitor.Network')}
          {network.status && (
            <span className={`stats-status ${network.status.level}`}>
              {t(STATUS_LABELS[network.status.level])}
            </span>
          )}
        </div>
        <div className="stats-grid">
          <div className="stats-tile">
            {t('Network.Latency')}
            <div className={`stats-value ${network.delayTone}`}>
              {network.delay ?? '--'}
              {network.delay != null && <small>ms</small>}
            </div>
          </div>
          <div className="stats-tile">
            {t('Network.Loss')}
            <div className="stats-value stats-loss">
              {network.loss.map(item => (
                <span key={item.direction} className={item.tone}>
                  <span className={item.direction}>{item.direction === 'up' ? '↑' : '↓'}</span>
                  {item.value == null ? '--' : `${item.value}%`}
                </span>
              ))}
            </div>
          </div>
          {network.usage.map(item => (
            <div key={item.label} className="stats-tile">
              {t(item.label)}
              <div className="stats-value">
                {item.value ?? '--'}
                {item.value != null && <small>kbps</small>}
              </div>
            </div>
          ))}
        </div>
      </section>
      <section>
        <div className="stats-heading">
          <IconMic />
          {t('Settings.TabAudio')}
        </div>
        <div className="stats-grid stats-audio">
          {audio.map(item => (
            <div key={item.label} className="stats-tile">
              {t(item.label)}
              <div className="stats-value">
                <span className={item.direction}>{item.direction === 'up' ? '↑' : '↓'}</span>
                {item.value ?? '--'}
                {item.value != null && <small>kbps</small>}
              </div>
            </div>
          ))}
        </div>
      </section>
      {tables.map((table, index) => (
        <section key={table.title}>
          <div className="stats-heading">
            {index === 0 ? <IconCam /> : <IconShare />}
            {t(table.title)}
          </div>
          <table aria-label={t(table.title)}>
            <thead>
              <tr>
                <th />
                <th>{t('Settings.Resolution')}</th>
                <th>{t('QualityMonitor.FrameRate')}</th>
                <th>{t('QualityMonitor.Bitrate')}</th>
              </tr>
            </thead>
            <tbody>
              {table.rows.map(row => (
                <tr key={row.label}>
                  <td>
                    <span className={row.direction}>{row.direction === 'up' ? '↑' : '↓'}</span>
                    {t(row.label)}
                  </td>
                  <td className={row.resolution ? undefined : 'muted'}>{row.resolution ?? '--'}</td>
                  <td className={row.fps == null ? 'muted' : row.fpsTone}>{row.fps == null ? '--' : `${row.fps} fps`}</td>
                  <td className={row.kbps == null ? 'muted' : undefined}>{row.kbps == null ? '--' : `${row.kbps} kbps`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}
