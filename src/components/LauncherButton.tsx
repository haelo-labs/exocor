import React from 'react';
import { insetStroke, resolveSdkTheme, type SdkThemeMode } from '../core/sdkTheme';
import { SDK_UI_MARKER } from '../core/sdkUi';
import { StatusIndicator, type StatusIndicatorState } from './StatusIndicator';
import { SdkIcon } from './sdkIcons';

interface LauncherButtonProps {
  open: boolean;
  status?: StatusIndicatorState;
  onToggle: () => void;
  themeMode?: SdkThemeMode;
}

export function LauncherButton({
  open,
  status = 'idle',
  onToggle,
  themeMode = 'dark'
}: LauncherButtonProps): JSX.Element {
  const theme = resolveSdkTheme(themeMode);
  return (
    <div
      {...SDK_UI_MARKER}
      style={{
        position: 'fixed',
        right: 24,
        bottom: 24,
        zIndex: 2147483646,
        pointerEvents: 'none'
      }}
    >
      <button
        {...SDK_UI_MARKER}
        type="button"
        onClick={onToggle}
        data-exocor-action="launcher"
        aria-expanded={open}
        aria-label={open ? 'Close Exocor command panel' : 'Open Exocor command panel'}
        style={{
          pointerEvents: 'auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 48,
          height: 48,
          borderRadius: 16,
          '--exocor-surface': theme.panelSurface,
          '--exocor-hover': theme.hoverSurface,
          boxShadow: insetStroke(theme.panelBorder, theme.launcherShadow),
          cursor: 'pointer',
          padding: 0,
          color: theme.textPrimary
        } as React.CSSProperties}
      >
        {open ? <SdkIcon name="close" themeMode={themeMode} /> : <StatusIndicator status={status} themeMode={themeMode} />}
      </button>
    </div>
  );
}
