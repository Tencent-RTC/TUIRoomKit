import { IconFlipCamera } from '../../../base';
import { useI18n } from '../../../i18n';
import { useFlipCamera } from '../useFlipCamera';
import './SwitchCameraButton.scss';

export function SwitchCameraButton() {
  const { t } = useI18n();
  const { isFlipping, flipCamera } = useFlipCamera();

  return (
    <button
      className={['switch-camera', isFlipping ? 'is-pending' : ''].filter(Boolean).join(' ')}
      type="button"
      disabled={isFlipping}
      aria-label={t('Device.FlipCamera')}
      onClick={() => {
        void flipCamera();
      }}
    >
      <IconFlipCamera size={20} />
    </button>
  );
}

export default SwitchCameraButton;
