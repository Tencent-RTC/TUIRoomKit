import './NetworkSignalBars.scss';

export interface NetworkSignalBarsProps {
  level: string;
}

export function NetworkSignalBars(props: NetworkSignalBarsProps) {
  const { level } = props;
  return (
    <span className={`network-signal-bars network-signal-bars-${level}`}>
      <i />
      <i />
      <i />
    </span>
  );
}

export default NetworkSignalBars;
