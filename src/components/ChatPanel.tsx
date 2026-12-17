import React, { useEffect, useMemo, useRef, useState } from 'react';
import { isSdkUiElement, SDK_UI_MARKER } from '../core/sdkUi';
import { insetStroke, resolveSdkTheme, type SdkTheme, type SdkThemeMode } from '../core/sdkTheme';
import type { Modality } from '../types';
import { SdkIcon } from './sdkIcons';

export type CommandHistoryStatus = 'planning' | 'executing' | 'done' | 'failed' | 'clarification';
export type CommandInputMethod = 'voice' | 'typed' | 'gaze';

export interface CommandTraceItem {
  id: string;
  label: string;
  at: number;
}

export interface CommandHistoryItem {
  id: string;
  command: string;
  status: CommandHistoryStatus;
  inputMethod: CommandInputMethod;
  createdAt: number;
  traces: CommandTraceItem[];
  message?: string;
}

interface ChatPanelProps {
  open: boolean;
  input: string;
  history: CommandHistoryItem[];
  canToggle: Record<Modality, boolean>;
  onInputChange: (value: string) => void;
  onModalityToggle: (modality: Modality) => void;
  onSubmit: (value: string) => void;
  onOpenChange: (open: boolean) => void;
  onClearHistory: () => void;
  onStop?: () => void;
  isResolving?: boolean;
  pendingClarificationQuestion?: string | null;
  modalitiesStatus: {
    voice: boolean;
    gaze: boolean;
    gesture: boolean;
  };
  themeMode?: SdkThemeMode;
}

const INPUT_METHOD_LABELS: Record<CommandInputMethod, string> = {
  voice: 'Voice',
  typed: 'Typed',
  gaze: 'Gaze'
};
const MODALITY_LABELS: Record<Modality, string> = {
  voice: 'Voice',
  gaze: 'Gaze',
  gesture: 'Gesture'
};

const PANEL_WIDTH = 'min(400px, calc(100% - 32px))';
const MODALITY_ORDER: Modality[] = ['gaze', 'gesture', 'voice'];

const HIDDEN_CONTROL_STYLE: React.CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  whiteSpace: 'nowrap',
  border: 0
};

interface ChatPanelErrorBoundaryState {
  hasError: boolean;
}

class ChatPanelErrorBoundary extends React.Component<{ children: React.ReactNode }, ChatPanelErrorBoundaryState> {
  override state: ChatPanelErrorBoundaryState = {
    hasError: false
  };

  static getDerivedStateFromError(): ChatPanelErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(): void {
    // Render fallback only.
  }

  override render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div
          {...SDK_UI_MARKER}
          style={{
            position: 'fixed',
            right: 16,
            bottom: 80,
            width: PANEL_WIDTH,
            zIndex: 2147483646,
            pointerEvents: 'none'
          }}
        >
          <div
            {...SDK_UI_MARKER}
            style={{
              pointerEvents: 'auto',
              borderRadius: 16,
              border: '0.5px solid rgba(255, 255, 255, 0.1)',
              background: '#262626',
              color: '#f4f4f4',
              padding: '12px 16px',
              fontSize: 12,
              lineHeight: '140%',
              fontWeight: 500,
              letterSpacing: '0.06px',
              boxShadow: '-2px 4px 24px rgba(0, 0, 0, 0.35)'
            }}
          >
            Exocor command panel unavailable.
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

function formatRelativeTimestamp(timestamp: number, now: number): string {
  const diffSeconds = Math.max(0, Math.round((now - timestamp) / 1000));
  if (diffSeconds < 10) {
    return 'just now';
  }
  if (diffSeconds < 60) {
    return `${diffSeconds}s ago`;
  }
  const minutes = Math.round(diffSeconds / 60);
  if (minutes < 60) {
    return `${minutes}m ago`;
  }
  const hours = Math.round(minutes / 60);
  if (hours < 24) {
    return `${hours}h ago`;
  }
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

function fallbackStatusMessage(status: Exclude<CommandHistoryStatus, 'clarification'>): string {
  if (status === 'planning') {
    return 'Planning...';
  }
  if (status === 'executing') {
    return 'Executing';
  }
  if (status === 'done') {
    return 'Completed';
  }
  return 'Request failed';
}

function getModalityToggleAriaLabel(modality: Modality, enabled: boolean): string {
  if (modality === 'voice') {
    return enabled ? 'Turn microphone off' : 'Turn microphone on';
  }

  return `Turn ${modality} ${enabled ? 'off' : 'on'}`;
}

function ModalityToggle({
  modality, enabled, theme, onToggle
}: {
  modality: Modality;
  enabled: boolean;
  theme: SdkTheme;
  onToggle: (modality: Modality) => void;
}): JSX.Element {
  return (
    <button
      {...SDK_UI_MARKER}
      data-exocor-action="toggle"
      data-exocor-text="caption-bold"
      type="button"
      onClick={() => onToggle(modality)}
      aria-label={getModalityToggleAriaLabel(modality, enabled)}
      aria-pressed={enabled}
      style={{
        '--exocor-surface': enabled ? theme.toggleActiveBackground : theme.toggleInactiveBackground,
        '--exocor-hover': enabled ? theme.toggleActiveHover : theme.toggleInactiveHover,
        '--exocor-stroke': enabled ? theme.toggleActiveBorder : theme.panelBorder,
        '--exocor-hover-stroke': enabled ? theme.toggleActiveHoverBorder : theme.panelBorder,
        color: enabled ? theme.toggleActiveText : theme.toggleInactiveText,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        padding: '4px 8px 4px 7px',
        borderRadius: 500
      } as React.CSSProperties}
    >
      <SdkIcon name={enabled ? 'toggleOn' : 'toggleOff'} themeMode={theme.mode} />
      {MODALITY_LABELS[modality]}
    </button>
  );
}

function TraceList({ traces, theme }: { traces: CommandTraceItem[]; theme: SdkTheme }): JSX.Element {
  return (
    <div
      data-exocor-text="caption"
      style={{
        background: theme.panelNestedSurface,
        boxShadow: `inset 0 0.5px 0 ${theme.panelBorder}`,
        padding: 12,
        color: theme.textSubtle
      }}
    >
      {Array.isArray(traces) && traces.length ? traces.map((trace, index) => {
        const last = index === traces.length - 1;
        return (
          <div key={trace?.id || index} style={{ display: 'flex', gap: 8 }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <span style={{ display: 'flex', alignItems: 'center', height: 17 }}>
                <SdkIcon name="bullet" themeMode={theme.mode} />
              </span>
              {!last && (
                <span style={{
                  flex: 1,
                  width: 1,
                  borderRadius: 500,
                  background: theme.mode === 'light' ? '#c6c6c6' : '#6f6f6f'
                }} />
              )}
            </div>
            <div style={{ flex: 1, minWidth: 0, paddingBottom: last ? 0 : 8 }}>
              {typeof trace?.label === 'string' ? trace.label : 'Trace event'}
            </div>
          </div>
        );
      }) : 'No trace captured.'}
    </div>
  );
}

function IntentDetails({ item, now, theme }: {
  item: CommandHistoryItem;
  now: number;
  theme: SdkTheme;
}): JSX.Element {
  const [expanded, setExpanded] = useState(false);
  const status = item.status === 'done' || item.status === 'failed' || item.status === 'planning'
    ? item.status
    : 'executing';
  const method = item.inputMethod === 'voice' || item.inputMethod === 'gaze' ? item.inputMethod : 'typed';
  const message = typeof item.message === 'string' && item.message ? item.message : fallbackStatusMessage(status);
  const time = Number.isFinite(item.createdAt) ? item.createdAt : now;
  const resultIcon = status === 'done' ? 'success' : status === 'failed' ? 'failed' : 'loading';

  return (
    <div
      style={{
        position: 'relative',
        background: theme.panelInsetSurface,
        borderRadius: 16,
        overflow: 'hidden',
        overflowWrap: 'anywhere'
      }}
    >
      <button
        {...SDK_UI_MARKER}
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded(previous => !previous)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'flex-end',
          gap: theme.mode === 'light' ? 16 : expanded ? 0 : 12,
          padding: 12,
          borderRadius: 16,
          textAlign: 'left'
        }}
      >
        <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span data-exocor-text="body-bold" style={{ color: theme.intentTitle }}>
              {typeof item.command === 'string' ? item.command : ''}
            </span>
            <span data-exocor-text="caption-bold" style={{ display: 'flex', gap: 8, color: theme.textSecondary }}>
              <span>{INPUT_METHOD_LABELS[method]}</span>
              <span aria-hidden="true">•</span>
              <span>{formatRelativeTimestamp(time, now)}</span>
            </span>
          </span>
          <span
            data-exocor-text="body-s-bold"
            style={{ display: 'flex', alignItems: 'center', gap: 8, color: theme.statusLineColor }}
          >
            <SdkIcon name={resultIcon} themeMode={theme.mode} />
            <span style={{ minWidth: 0 }}>{message}</span>
          </span>
        </span>
        <SdkIcon name={expanded ? 'down' : 'right'} themeMode={theme.mode} />
      </button>
      {expanded && <TraceList traces={item.traces} theme={theme} />}
      <div aria-hidden="true" style={{
        position: 'absolute', inset: 0, pointerEvents: 'none', borderRadius: 'inherit',
        boxShadow: insetStroke(theme.panelBorder)
      }} />
    </div>
  );
}

function ChatPanelContent({
  open,
  input,
  history,
  canToggle,
  onInputChange,
  onModalityToggle,
  onSubmit,
  onOpenChange,
  onClearHistory,
  onStop,
  isResolving = false,
  pendingClarificationQuestion = null,
  modalitiesStatus,
  themeMode = 'dark'
}: ChatPanelProps): JSX.Element {
  const theme = resolveSdkTheme(themeMode);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [clockNow, setClockNow] = useState(() => Date.now());
  const visibleHistory = useMemo(() => {
    if (!Array.isArray(history)) return [];
    return history
      .filter(item => item && typeof item === 'object' && item.status !== 'clarification')
      .sort((left, right) => left.createdAt - right.createdAt || String(left.id).localeCompare(String(right.id)));
  }, [history]);
  const hasHistory = visibleHistory.length > 0;
  const canSubmit = !isResolving && input.trim().length > 0;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent): void => {
      // Events from both the panel and launcher retarget to the closed shadow host.
      if (!(event.target instanceof Element && isSdkUiElement(event.target))) {
        onOpenChange(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) return;
    setClockNow(Date.now());
    const interval = window.setInterval(() => setClockNow(Date.now()), 15000);
    return () => window.clearInterval(interval);
  }, [open]);

  useEffect(() => {
    const area = scrollAreaRef.current;
    if (!open || !area) return;
    const frame = window.requestAnimationFrame(() => { area.scrollTop = area.scrollHeight; });
    return () => window.cancelAnimationFrame(frame);
  }, [open, visibleHistory.length, pendingClarificationQuestion]);

  const handleSubmit = (): void => {
    if (!canSubmit) return;
    onSubmit(input);
    window.requestAnimationFrame(() => inputRef.current?.focus());
  };

  return (
    <div
      {...SDK_UI_MARKER}
      aria-hidden={!open}
      onKeyDown={event => {
        if (event.key === 'Escape') onOpenChange(false);
      }}
      style={{
        position: 'fixed',
        right: 16,
        bottom: 80,
        width: PANEL_WIDTH,
        zIndex: 2147483646,
        pointerEvents: open ? 'auto' : 'none',
        visibility: open ? 'visible' : 'hidden',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 32,
        background: theme.panelSurface,
        color: theme.textPrimary,
        boxShadow: insetStroke(theme.panelBorder, theme.panelShadow),
        overflow: 'hidden',
        maxHeight: 'min(520px, calc(100% - 96px))',
        transform: open ? 'none' : 'translateY(18px)',
        opacity: open ? 1 : 0,
        transition: `transform 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease, visibility 0s ${open ? 0 : 180}ms`
      }}
    >
      <button type="button" aria-label="Close command panel" onClick={() => onOpenChange(false)} style={HIDDEN_CONTROL_STYLE} />

      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
        padding: hasHistory ? '16px 24px 16px 16px' : 16
      }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {MODALITY_ORDER.filter(key => canToggle[key]).map(key => (
            <ModalityToggle
              key={key}
              modality={key}
              enabled={modalitiesStatus[key]}
              theme={theme}
              onToggle={onModalityToggle}
            />
          ))}
        </div>
        {hasHistory && (
          <button
            {...SDK_UI_MARKER}
            type="button"
            onClick={onClearHistory}
            aria-label="Clear command history"
            data-exocor-action="clear"
            data-exocor-text="caption-bold"
            style={{
              '--exocor-surface': 'transparent',
              '--exocor-hover': theme.clearButtonHoverSurface,
              '--exocor-pressed': theme.clearButtonPressedSurface,
              color: theme.toggleInactiveText,
              borderRadius: 500,
              padding: '4px 8px'
            } as React.CSSProperties}
          >
            Clear
          </button>
        )}
      </div>

      <div
        data-exocor-scrollable="true"
        ref={scrollAreaRef}
        style={{ minHeight: 0, overflowY: 'auto', padding: '0 16px' }}
      >
        {hasHistory && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {visibleHistory.map((item, index) => (
              <IntentDetails key={item.id || index} item={item} now={clockNow} theme={theme} />
            ))}
          </div>
        )}
        {pendingClarificationQuestion ? (
          <div style={{
            display: 'flex', flexDirection: 'column', gap: 4, overflowWrap: 'anywhere',
            marginTop: hasHistory ? 16 : 0, padding: themeMode === 'light' ? '0 12px' : '0 8px'
          }}>
            <div data-exocor-text="caption-bold" style={{ color: theme.toggleInactiveText }}>
              Clarification needed
            </div>
            <div data-exocor-text="body" style={{ color: theme.intentTitle }}>
              {pendingClarificationQuestion}
            </div>
          </div>
        ) : !hasHistory && (
          <div
            data-exocor-text="caption-bold"
            style={{
              borderRadius: 16,
              boxShadow: insetStroke(theme.panelBorder),
              background: theme.panelInsetSurface,
              padding: 16,
              color: theme.textSecondary,
              textAlign: 'center'
            }}
          >
            Your history will appear here after your first intention
          </div>
        )}
      </div>

      <div style={{ padding: 16 }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8, borderRadius: 16,
          boxShadow: insetStroke(theme.inputBorder), background: theme.inputSurface,
          padding: '4px 4px 4px 16px'
        }}>
          <input
            ref={inputRef}
            {...SDK_UI_MARKER}
            data-exocor-chat-input="true"
            data-exocor-text="body"
            aria-label="Exocor command input"
            value={input}
            placeholder="Type your intent..."
            onChange={event => onInputChange(event.target.value)}
            onKeyDown={event => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                event.preventDefault();
                handleSubmit();
              }
            }}
            style={{
              '--exocor-chat-input-placeholder': theme.inputPlaceholder,
              flex: 1,
              minWidth: 0,
              height: 18,
              outline: 'none',
              color: theme.textPrimary,
              caretColor: theme.textPrimary
            } as React.CSSProperties}
          />
          <button
            {...SDK_UI_MARKER}
            type="button"
            disabled={!isResolving && !canSubmit}
            onClick={isResolving ? onStop : handleSubmit}
            aria-label={isResolving ? 'Stop command' : 'Send command'}
            data-exocor-action="send"
            style={{
              '--exocor-surface': theme.sendButtonSurface,
              '--exocor-hover': theme.sendButtonHoverSurface,
              '--exocor-pressed': theme.sendButtonPressedSurface,
              width: 32,
              height: 32,
              flexShrink: 0,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 12
            } as React.CSSProperties}
          >
            <SdkIcon name={isResolving ? 'stop' : 'send'} themeMode={themeMode} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function ChatPanel(props: ChatPanelProps): JSX.Element {
  return (
    <ChatPanelErrorBoundary>
      <ChatPanelContent {...props} />
    </ChatPanelErrorBoundary>
  );
}
