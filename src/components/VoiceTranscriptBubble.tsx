import React from 'react';
import { SDK_UI_MARKER } from '../core/sdkUi';
import { insetStroke, resolveSdkTheme, type SdkThemeMode } from '../core/sdkTheme';

interface VoiceTranscriptBubbleProps {
  visible: boolean;
  transcript: string;
  x: number;
  y: number;
  themeMode?: SdkThemeMode;
}

/** Shows live captured voice transcript near the gaze cursor. */
export function VoiceTranscriptBubble({
  visible,
  transcript,
  x,
  y,
  themeMode = 'dark'
}: VoiceTranscriptBubbleProps): JSX.Element | null {
  const theme = resolveSdkTheme(themeMode);
  const text = transcript.trim();
  if (!visible || !text) {
    return null;
  }

  const anchorX = Number.isFinite(x) ? Math.round(x + 20) : 20;
  const anchorY = Number.isFinite(y) ? Math.round(y) : 20;
  const bubbleShadow = themeMode === 'light' ? '1px 2px 8px rgba(0, 0, 0, 0.18)' : undefined;

  return (
    <div
      {...SDK_UI_MARKER}
      data-exocor-text="caption-bold"
      aria-hidden="true"
      style={{
        position: 'fixed',
        left: `clamp(12px, ${anchorX}px, calc(100% - 12px))`,
        top: `clamp(24px, ${anchorY}px, calc(100% - 24px))`,
        transform: `translate(clamp(-100%, calc(100vw - ${anchorX + 12}px - 100%), 0px), -50%)`,
        zIndex: 2147483646,
        pointerEvents: 'none',
        width: 'max-content',
        maxWidth: 'min(300px, calc(100% - 24px))',
        borderRadius: 8,
        background: theme.panelSurface,
        color: theme.textPrimary,
        boxShadow: insetStroke(theme.panelBorder, bubbleShadow),
        padding: '4px 8px',
        whiteSpace: 'normal',
        wordBreak: 'break-word'
      }}
    >
      {text}
    </div>
  );
}
