import React from 'react';
import { insetStroke, resolveSdkTheme, type SdkThemeMode } from '../core/sdkTheme';
import { SDK_UI_MARKER } from '../core/sdkUi';

interface ClarificationPromptProps {
  open: boolean;
  question: string | null;
  themeMode?: SdkThemeMode;
}

export function ClarificationPrompt({
  open,
  question,
  themeMode = 'dark'
}: ClarificationPromptProps): JSX.Element | null {
  if (!open || !question) {
    return null;
  }

  const theme = resolveSdkTheme(themeMode);
  const borderRadius = themeMode === 'light' ? 24 : 16;
  const padding = themeMode === 'light' ? '16px 24px' : '16px 24px 17px';

  return (
    <div
      {...SDK_UI_MARKER}
      style={{
        position: 'fixed',
        left: '50%',
        top: 24,
        transform: 'translateX(-50%)',
        zIndex: 2147483646,
        pointerEvents: 'none',
        width: 'max-content',
        maxWidth: 'min(760px, calc(100% - 48px))'
      }}
    >
      <div
        {...SDK_UI_MARKER}
        style={{
          display: 'inline-flex',
          alignItems: 'flex-start',
          borderRadius,
          background: theme.clarificationSurface,
          boxShadow: insetStroke(theme.clarificationBorder, theme.clarificationShadow),
          color: theme.textPrimary,
          padding,
          maxWidth: '100%'
        }}
      >
        <div
          {...SDK_UI_MARKER}
          data-exocor-text="h2"
          style={{
            color: theme.textPrimary,
            whiteSpace: 'normal',
            wordBreak: 'break-word'
          }}
        >
          {question}
        </div>
      </div>
    </div>
  );
}
