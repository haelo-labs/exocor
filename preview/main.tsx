import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Moon, RotateCcw, Sun } from 'lucide-react';
import type { SdkThemeMode } from '../src/core/sdkTheme';
import { ChatPanel, type CommandHistoryItem } from '../src/components/ChatPanel';
import { ClarificationPrompt } from '../src/components/ClarificationPrompt';
import { DiscoveryOverlay } from '../src/components/DiscoveryOverlay';
import { LauncherButton } from '../src/components/LauncherButton';
import { SdkShadowHost } from '../src/components/SdkShadowHost';
import { StatusToast, type StatusToastVariant } from '../src/components/StatusToast';
import { DEFAULT_MODALITIES, defaultActiveModalities, normalizeActiveModalities } from '../src/components/spatial-provider/modalityPreferences';
import { PointerPreview } from './PointerPreview';
import './preview.css';

const groups = {
  'Command panel': {
    panel: 'Default', history: 'History', empty: 'Empty', typing: 'Typing',
    clarification: 'Clarification', planning: 'Planning', executing: 'Executing', failed: 'Failed'
  },
  Launcher: { idle: 'Idle', listening: 'Listening', running: 'Executing' },
  'Status toast': { plan: 'Planning', execute: 'Executing', done: 'Done', error: 'Failed' },
  'Gaze and voice': { transcript: 'Transcript', hover: 'Hover', click: 'Click', drag: 'Drag' },
  Overlays: { question: 'Floating clarification', discovery: 'Discovery' }
};
const toasts: Record<string, StatusToastVariant> = { plan: 'planning', execute: 'executing', done: 'done', error: 'failed' };
const question = 'What compressor are you referring to?';
const sample = 'Create ticket for compressor #12';

function command(
  text: string,
  status: CommandHistoryItem['status'],
  message: string,
  minutes = 0,
  inputMethod: CommandHistoryItem['inputMethod'] = 'typed'
): CommandHistoryItem {
  const createdAt = Date.now() - minutes * 60_000;
  const steps = [`Command received from ${inputMethod}`, 'Planning workflow'];
  if (status !== 'planning') steps.push('Executing action');
  if (message) steps.push(message);
  return {
    id: String(createdAt), command: text, status, message, createdAt, inputMethod,
    traces: steps.map((label, index) => ({ id: String(index), label, at: createdAt + index }))
  };
}

function initialHistory(scene: string): CommandHistoryItem[] {
  const ticket = command(sample, 'done', 'Ticket created', 1, 'voice');
  switch (scene) {
    case 'empty': return [];
    case 'history': return [
      command('Show open tickets', 'done', 'Opened tickets', 14),
      command('Open compressor #12', 'done', 'Opened compressor #12', 8, 'gaze'),
      command('Assign it to Chris', 'failed', 'Could not find Chris', 3),
      ticket
    ];
    case 'clarification': return [command('Create a ticket for the compressor', 'planning', 'Clarification requested')];
    case 'failed': return [command(sample, 'failed', 'Compressor #12 was not found')];
    case 'planning':
    case 'executing': return [command(sample, scene, '')];
    default: return [ticket];
  }
}

// Keep the interactive preview offline. Only commands entered here advance automatically.
function Simulation({ scene, themeMode }: { scene: string; themeMode: SdkThemeMode }) {
  const [open, setOpen] = useState(scene in groups['Command panel']);
  const [input, setInput] = useState(scene === 'typing' ? sample : '');
  const [history, setHistory] = useState(() => initialHistory(scene));
  const [modalities, setModalities] = useState(() => defaultActiveModalities(DEFAULT_MODALITIES));
  const [prompt, setPrompt] = useState(scene === 'clarification' || scene === 'question');
  const [toast, setToast] = useState<StatusToastVariant | undefined>(toasts[scene]);
  const [running, setRunning] = useState(scene === 'planning' || scene === 'executing');
  const stage = useRef<HTMLElement>(null);
  const timers = useRef<number[]>([]);
  const cancel = () => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
  };
  useEffect(() => cancel, []);

  function updateLast(status: StatusToastVariant, message: string) {
    setHistory(items => items.map((item, index) => index === items.length - 1 ? {
      ...item, message, status,
      traces: [...item.traces, { id: status, label: message, at: Date.now() }]
    } : item));
  }

  function submit(value: string) {
    cancel();
    setInput('');
    setPrompt(false);
    setHistory(items => [...items, command(value, 'planning', '')]);
    setRunning(true);
    setToast('planning');
    timers.current = [
      window.setTimeout(() => { updateLast('executing', 'Executing action'); setToast('executing'); }, 1200),
      window.setTimeout(() => { updateLast('done', 'Completed'); setToast('done'); setRunning(false); }, 3400),
      window.setTimeout(() => setToast(undefined), 5400)
    ];
  }

  function stop() {
    cancel();
    setToast(undefined);
    setRunning(false);
    updateLast('failed', 'Stopped');
  }

  const listening = scene === 'listening' || scene === 'transcript';
  return (
    <main ref={stage} aria-label="SDK preview">
      <SdkShadowHost>
        <DiscoveryOverlay open={scene === 'discovery'} themeMode={themeMode} />
        {scene in groups['Gaze and voice'] && <PointerPreview stage={stage} scene={scene} themeMode={themeMode} />}
        <StatusToast open={!!toast} message="" variant={toast ?? 'done'} onDismiss={() => setToast(undefined)} themeMode={themeMode} />
        <ClarificationPrompt open={prompt && scene === 'question'} question={question} themeMode={themeMode} />
        <ChatPanel
          themeMode={themeMode}
          open={open}
          onOpenChange={setOpen}
          history={history}
          onClearHistory={() => { stop(); setHistory([]); setPrompt(false); }}
          pendingClarificationQuestion={prompt && scene === 'clarification' ? question : null}
          isResolving={running}
          input={input}
          onInputChange={setInput}
          onSubmit={submit}
          onStop={stop}
          canToggle={{ gaze: true, gesture: true, voice: true }}
          modalitiesStatus={modalities}
          onModalityToggle={key => {
            const next = { ...modalities, [key]: !modalities[key] };
            if (!next.gaze && key === 'gaze') next.gesture = false;
            setModalities(normalizeActiveModalities(DEFAULT_MODALITIES, next));
          }}
        />
        {scene !== 'discovery' && (
          <LauncherButton
            open={open}
            onToggle={() => setOpen(previous => !previous)}
            status={running || scene === 'running' ? 'executing' : listening ? 'listening' : 'idle'}
            themeMode={themeMode}
          />
        )}
      </SdkShadowHost>
    </main>
  );
}

const query = new URLSearchParams(location.search);
const requested = query.get('state') ?? '';
const initialScene = Object.values(groups).some(group => Object.keys(group).includes(requested)) ? requested : 'panel';

function Preview() {
  const [theme, setTheme] = useState<SdkThemeMode>(query.get('theme') === 'dark' ? 'dark' : 'light');
  const [scene, setScene] = useState(initialScene);
  const [revision, reset] = useState(0);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    if (location.protocol !== 'file:') {
      window.history.replaceState(null, '', `?state=${scene}&theme=${theme}`);
    }
  }, [theme, scene]);

  return (
    <>
      <aside onPointerDown={event => event.stopPropagation()}>
        <h1>Exocor <span>UI preview</span></h1>
        <div className="toolbar">
          <select aria-label="Preview state" value={scene} onChange={event => setScene(event.target.value)}>
            {Object.entries(groups).map(([label, states]) => (
              <optgroup key={label} label={label}>
                {Object.entries(states).map(([key, name]) => <option key={key} value={key}>{label} · {name}</option>)}
              </optgroup>
            ))}
          </select>
          <div className="themes" role="group" aria-label="Theme">
            <button aria-pressed={theme === 'light'} onClick={() => setTheme('light')} aria-label="Light">
              <Sun size={15} /><span>Light</span>
            </button>
            <button aria-pressed={theme === 'dark'} onClick={() => setTheme('dark')} aria-label="Dark">
              <Moon size={15} /><span>Dark</span>
            </button>
          </div>
          <button onClick={() => reset(revision + 1)} title="Reset preview" aria-label="Reset preview"><RotateCcw size={15} /></button>
        </div>
        <nav aria-label="Preview states">
          {Object.entries(groups).map(([label, states]) => (
            <section key={label} aria-label={label}>
              <h2>{label}</h2>
              {Object.entries(states).map(([key, name]) => (
                <button key={key} aria-pressed={key === scene} onClick={() => key === scene ? reset(revision + 1) : setScene(key)}>
                  {name}
                </button>
              ))}
            </section>
          ))}
        </nav>
        <small>
          Simulated commands · No device access
          {location.protocol !== 'file:' && <a href="/webcam.html">Open webcam playground ↗</a>}
        </small>
      </aside>
      <Simulation key={`${scene}-${revision}`} scene={scene} themeMode={theme} />
    </>
  );
}

createRoot(document.getElementById('root')!).render(<Preview />);
