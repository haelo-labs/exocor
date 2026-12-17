import React from 'react';
import { SDK_UI_MARKER } from '../core/sdkUi';
import { insetStroke, resolveSdkTheme, type SdkThemeMode } from '../core/sdkTheme';

export type StatusToastVariant = 'planning' | 'executing' | 'done' | 'failed';

interface StatusToastProps {
  open: boolean;
  message: string;
  variant: StatusToastVariant;
  onDismiss: () => void;
  themeMode?: SdkThemeMode;
}

const LABELS: Record<StatusToastVariant, string> = {
  planning: 'Planning workflow',
  executing: 'Executing',
  done: 'Done',
  failed: 'Failed'
};

export function StatusToast({
  open,
  message,
  variant,
  onDismiss,
  themeMode = 'dark'
}: StatusToastProps): JSX.Element {
  const theme = resolveSdkTheme(themeMode);
  const isFailed = variant === 'failed';

  return (
    <div
      {...SDK_UI_MARKER}
      aria-hidden={!open}
      role="status"
      aria-label={message || LABELS[variant]}
      onClick={onDismiss}
      style={{
        position: 'fixed',
        left: '50%',
        top: 20,
        transform: 'translateX(-50%)',
        zIndex: 2147483646,
        pointerEvents: 'none'
      }}
    >
      <div
        {...SDK_UI_MARKER}
        data-exocor-text="body-bold"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          minHeight: 34,
          padding: '8px 16px',
          borderRadius: 12,
          background: isFailed ? theme.toastFailedSurface : theme.toastSurface,
          color: isFailed ? theme.toastFailedText : theme.toastText,
          boxShadow: insetStroke(isFailed ? theme.toastFailedBorder : theme.toastBorder, theme.launcherShadow),
          transform: open ? 'translateY(0)' : 'translateY(-12px)',
          opacity: open ? 1 : 0,
          transition: 'transform 180ms ease-out, opacity 160ms ease-out'
        }}
      >
        {LABELS[variant]}
      </div>
    </div>
  );
}
