import type { SdkThemeMode } from '../core/sdkTheme';
import bulletDark from '../assets/ui/bullet-dark.svg';
import bulletLight from '../assets/ui/bullet-light.svg';
import closeDark from '../assets/ui/close-dark.svg';
import closeLight from '../assets/ui/close-light.svg';
import downDark from '../assets/ui/down-dark.svg';
import downLight from '../assets/ui/down-light.svg';
import failedDark from '../assets/ui/failed-dark.svg';
import failedLight from '../assets/ui/failed-light.svg';
import gazeClickDark from '../assets/ui/gaze-click-dark.svg';
import gazeClickLight from '../assets/ui/gaze-click-light.svg';
import gazeDark from '../assets/ui/gaze-dark.svg';
import gazeLight from '../assets/ui/gaze-light.svg';
import loadingDark from '../assets/ui/loading-dark.svg';
import loadingLight from '../assets/ui/loading-light.svg';
import rightDark from '../assets/ui/right-dark.svg';
import rightLight from '../assets/ui/right-light.svg';
import sendDark from '../assets/ui/send-dark.svg';
import sendLight from '../assets/ui/send-light.svg';
import stopDark from '../assets/ui/stop-dark.svg';
import stopLight from '../assets/ui/stop-light.svg';
import successDark from '../assets/ui/success-dark.svg';
import successLight from '../assets/ui/success-light.svg';
import toggleOff from '../assets/ui/toggle-off.svg';
import toggleOnDark from '../assets/ui/toggle-on-dark.svg';
import toggleOnLight from '../assets/ui/toggle-on-light.svg';

const icons = {
  bullet: { light: bulletLight, dark: bulletDark },
  close: { light: closeLight, dark: closeDark },
  down: { light: downLight, dark: downDark },
  failed: { light: failedLight, dark: failedDark },
  gaze: { light: gazeLight, dark: gazeDark },
  gazeClick: { light: gazeClickLight, dark: gazeClickDark },
  loading: { light: loadingLight, dark: loadingDark },
  right: { light: rightLight, dark: rightDark },
  send: { light: sendLight, dark: sendDark },
  stop: { light: stopLight, dark: stopDark },
  success: { light: successLight, dark: successDark },
  toggleOn: { light: toggleOnLight, dark: toggleOnDark },
  toggleOff: { light: toggleOff, dark: toggleOff }
};

interface SdkIconProps {
  name: keyof typeof icons;
  themeMode: SdkThemeMode;
}

/** Keep the exported artboard dimensions, including the gaze cursor's glow. */
export function SdkIcon({ name, themeMode }: SdkIconProps): JSX.Element {
  return (
    <img
      alt=""
      aria-hidden="true"
      draggable={false}
      src={icons[name][themeMode]}
      style={{
        display: 'block',
        flexShrink: 0,
        pointerEvents: 'none',
        animation: name === 'loading' ? 'exocor-loading-pulse 1.05s ease-in-out infinite' : undefined
      }}
    />
  );
}
