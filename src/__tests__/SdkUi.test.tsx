import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ChatPanel } from '../components/ChatPanel';
import { LauncherButton } from '../components/LauncherButton';
import { SdkShadowHost } from '../components/SdkShadowHost';
import { StatusToast } from '../components/StatusToast';
import { VoiceTranscriptBubble } from '../components/VoiceTranscriptBubble';

const panelProps = {
  open: true,
  input: '',
  history: [],
  canToggle: { gaze: true, gesture: true, voice: true },
  modalitiesStatus: { gaze: true, gesture: true, voice: false },
  onInputChange: vi.fn(),
  onModalityToggle: vi.fn(),
  onSubmit: vi.fn(),
  onOpenChange: vi.fn(),
  onClearHistory: vi.fn()
};

describe('SDK UI', () => {
  it('shares a private font across shadow roots and keeps the UI stylesheet scoped', () => {
    render(
      <>
        <SdkShadowHost><ChatPanel {...panelProps} /></SdkShadowHost>
        <SdkShadowHost><ChatPanel {...panelProps} /></SdkShadowHost>
      </>
    );
    const hosts = screen.getAllByTestId('exocor-sdk-root');
    expect(document.head.querySelectorAll('#exocor-geist-font')).toHaveLength(1);
    expect(document.head.querySelector('#exocor-geist-font')?.textContent).toContain('@font-face');
    expect(document.head.querySelector('#exocor-sdk-ui-styles')).toBeNull();
    for (const host of hosts) {
      const css = host.shadowRoot?.querySelector('style')?.textContent;
      expect(css).toContain('font-synthesis: none');
      expect(css).not.toContain('@import');
      expect(host.shadowRoot?.querySelector('[data-exocor-action="clear"]')).toBeNull();
    }
  });

  it('lets the launcher handle its own click without also dispatching an outside close', () => {
    const onOpenChange = vi.fn();
    const onToggle = vi.fn();
    render(
      <SdkShadowHost>
        <ChatPanel {...panelProps} onOpenChange={onOpenChange} />
        <LauncherButton open onToggle={onToggle} />
      </SdkShadowHost>
    );
    const root = screen.getByTestId('exocor-sdk-root').shadowRoot!;
    const launcher = root.querySelector('[data-exocor-action="launcher"]')!;
    fireEvent.pointerDown(launcher, { composed: true });
    fireEvent.click(launcher);
    expect(onToggle).toHaveBeenCalledOnce();
    expect(onOpenChange).not.toHaveBeenCalled();
    fireEvent.pointerDown(document.body);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('keeps expansion across a theme change and shows the right text styles for results and traces', () => {
    const history = [{
      id: 'ticket', createdAt: Date.now(), inputMethod: 'typed' as const, command: 'Create a ticket',
      status: 'done' as const, message: 'Ticket created', traces: [{ id: 'step', label: 'Form submitted', at: Date.now() }]
    }];
    const panel = (themeMode: 'light' | 'dark') =>
      <ChatPanel {...panelProps} history={history} themeMode={themeMode} pendingClarificationQuestion="Which ticket?" />;
    const { rerender } = render(panel('light'));
    expect(screen.getByText('Clear').getAttribute('aria-label')).toBe('Clear command history');
    expect(screen.getByText('Which ticket?').dataset.exocorText).toBe('body');
    expect(screen.getByText('Ticket created').closest('[data-exocor-text]')?.getAttribute('data-exocor-text')).toBe('body-s-bold');
    const details = screen.getByRole('button', { name: /Create a ticket/ });
    fireEvent.click(details);
    expect(details.getAttribute('aria-expanded')).toBe('true');
    rerender(panel('dark'));
    expect(screen.getByText('Form submitted')).toBeTruthy();
    expect(within(details).getByText('Create a ticket').dataset.exocorText).toBe('body-bold');
    fireEvent.click(details);
    expect(screen.queryByText('Form submitted')).toBeNull();
  });

  it('renders the short planning label while exposing the full progress message', () => {
    render(
      <>
        <StatusToast open message="Planning the next action" variant="planning" onDismiss={vi.fn()} />
        <VoiceTranscriptBubble visible transcript="  Open this  " x={60} y={100} />
      </>
    );
    expect(screen.getByRole('status', { name: 'Planning the next action' }).textContent).toBe('Planning workflow');
    expect(screen.getByText('Open this').dataset.exocorText).toBe('caption-bold');
  });
});
