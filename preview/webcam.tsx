import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowRight, Check, CircleCheck, Crosshair, Moon, RotateCcw, ScanFace, Square, Sun, Video
} from 'lucide-react';
import { SpatialProvider, useSpatialContext } from '../src/components/SpatialProvider';
import type { ExocorToolDefinition, ExocorTrustPolicy, Modality } from '../src/types';
import mark from '../src/assets/entry-point-icon.svg';
import { Drag, exercises, Pinch, Swipes, usePracticeSwipes, Zoom, type Swipe } from './Exercises';
import './webcam.css';

const cameraInputs: Modality[] = ['gaze', 'gesture'];
const allInputs: Modality[] = [...cameraInputs, 'voice'];
const relay = 'http://127.0.0.1:8787';
type Session = ReturnType<typeof useSpatialContext>;
type Color = 'blue' | 'green' | 'neutral';

function Camera({ session }: { session?: Session }) {
  const preview = useRef<HTMLVideoElement>(null);
  const tracker = session?.tracking;
  const active = tracker?.isTracking;
  useEffect(() => {
    const video = preview.current;
    if (!active || !video || !tracker?.videoRef.current) return;
    video.srcObject = tracker.videoRef.current.srcObject;
    return () => { video.srcObject = null; };
  }, [active, tracker?.videoRef]);
  const status = !tracker ? 'Camera off' : tracker.error ? 'Camera unavailable' :
    tracker.status === 'Idle' ? 'Camera paused' : tracker.status;
  return (
    <div className="camera">
      <video muted autoPlay playsInline ref={preview} aria-label="Camera preview" />
      {!active && <ScanFace size={46} strokeWidth={1.2}/>}
      <span className="camera-state"><i className={active ? 'live' : ''}/>{status}</span>
      {active && <button className="recenter" onClick={tracker.recalibrate} title="Recalibrate" aria-label="Recalibrate">
        <Crosshair size={17} />
      </button>}
    </div>
  );
}

function useRun() {
  const [step, setStep] = useState(0);
  const [since, setSince] = useState(Date.now);
  const [results, setResults] = useState<number[]>([]);
  const [swipes, setSwipes] = useState<Swipe[]>([]);
  const [color, setColor] = useState<Color>('neutral');
  const [label, setLabel] = useState('');
  const [withVoice, setWithVoice] = useState(false);
  const [provider, setProvider] = useState('');
  const [running, setRunning] = useState(false);
  const [revision, setRevision] = useState(0);
  const pass = useCallback(() => {
    setResults(old => old.includes(step) ? old : [...old, step]);
  }, [step]);
  const swipe = useCallback((action: Swipe) => {
    if (step === 3) setSwipes(old => old.includes(action) ? old : [...old, action]);
  }, [step]);
  usePracticeSwipes(running, swipe);
  useEffect(() => {
    if (step === 3 && swipes.length === 3) pass();
  }, [pass, step, swipes]);

  function select(index: number) {
    if (index !== 4) setProvider('');
    if (index !== 5) setWithVoice(false);
    setStep(index);
    setSince(Date.now());
    setColor('neutral');
    setLabel('');
  }
  function reset() {
    select(0);
    setResults([]);
    setSwipes([]);
  }
  function stop() {
    setRunning(false);
    setWithVoice(false);
    setProvider('');
  }
  return {
    step, select, since, results, pass, reset, swipes, color, setColor, label, setLabel,
    running, start: () => setRunning(true), stop, withVoice, setWithVoice, provider, setProvider,
    revision, refreshPolicy: () => setRevision(n => n + 1)
  };
}
type Run = ReturnType<typeof useRun>;

function LiveWorkspace({ run }: { run: Run }) {
  const session = useSpatialContext();
  const { step, color, since, pass } = run;
  const command = session.latestCommand;
  useEffect(() => {
    if (!command || command.createdAt < since || command.status !== 'done') return;
    if (step === 4 && command.inputMethod === 'typed' && color === 'green') pass();
    if (step === 5 && command.inputMethod === 'voice' && color === 'blue') pass();
  }, [command, step, since, color, pass]);
  return <Workspace run={run} session={session}/>;
}

function Relay({ run }: { run: Run }) {
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef<AbortController>();
  useEffect(() => () => pending.current?.abort(), []);
  async function connect() {
    const request = new AbortController();
    pending.current = request;
    const timeout = window.setTimeout(() => request.abort(), 3500);
    setBusy(true);
    try {
      const response = await fetch(relay + '/health', {
        signal: request.signal, credentials: 'omit', redirect: 'error'
      });
      const result = await response.json();
      if (request.signal.aborted) return;
      const provider = result.data?.provider;
      if (!response.ok || !result.ok || !['anthropic', 'openai', 'gemini'].includes(provider)) throw new Error();
      run.setProvider(provider);
      setNotice('');
    } catch {
      setNotice('Start the configured relay with node bin/exocor.js dev, then retry.');
    } finally {
      clearTimeout(timeout);
      setBusy(false);
    }
  }
  return (
    <div className="relay" data-face-ignore="true">
      {run.provider ? <>
        <span>Using {run.provider}. Try “Set the sample label to Launch”.</span>
        <button onClick={() => run.setProvider('')}>Disconnect</button>
      </> : <>
        <span>{notice || 'Optional AI test. The relay sends commands and page context to your provider. Charges may apply.'}</span>
        <button disabled={busy || !run.running} onClick={event => {
          if (event.isTrusted) void connect();
        }}>{busy ? 'Checking…' : 'Connect relay'}</button>
      </>}
    </div>
  );
}

function Workspace({ run, session }: { run: Run; session?: Session }) {
  const { step, results, pass, running } = run;
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  const complete = results.includes(step);
  const exercise = exercises[step];
  const tracker = session?.tracking;
  const speechSupported = ['SpeechRecognition', 'webkitSpeechRecognition'].some(name => typeof Reflect.get(window, name) === 'function');
  const feedback = !session ? 'Start the camera to begin. Video stays on this device.' :
    tracker?.error ? tracker.error + ' Check site permissions and your connection, then stop and restart.' :
    !session.activeModalities.gesture && step < 4 ? 'Open the Exocor panel and turn Gesture on.' :
    tracker?.status === 'Idle' && step < 4 ? 'Camera paused. Check your webcam, stop the session and restart.' :
    (!session.gaze.isCalibrated || tracker?.status === 'Face not detected') && step < 4 ? 'Face the camera and hold still while the cursor centers.' :
    session.intent.isResolving && step >= 4 ? 'Waiting for the current command to finish…' :
    complete ? 'Passed · ' + exercise.title :
    step === 1 && tracker?.isDragging ? 'Dragging · Release over the dashed box.' :
    step < 4 && session.gesture.gesture === 'pinch' ? 'Pinch detected' :
    step === 3 ? 'Practice swipes stay on this page.' :
    step === 5 && !speechSupported ? 'Speech recognition unavailable. Try Chrome.' :
    step === 5 && session.voice.isListening ? session.voice.transcript || 'Listening for an English command…' :
    step === 5 && run.withVoice ? 'Switch Voice on in the panel. Allow microphone access if prompted.' :
    step >= 4 ? session.intent.progressMessage || 'Open the panel at bottom right.' :
    'Tracking · Use your hands. Mouse input does not count.';

  function theme() {
    document.documentElement.classList.toggle('dark', !dark);
    setDark(!dark);
  }
  return (
    <>
      <header data-face-ignore="true">
        <div className="wordmark"><img src={mark} alt="" />Exocor</div>
        <span className="page-name">Webcam playground</span>
        <div className="actions">
          <button onClick={theme} aria-label={dark ? 'Light mode' : 'Dark mode'}>{dark ? <Sun/> : <Moon/>}</button>
          <button onClick={run.reset} aria-label="Reset checks"><RotateCcw/><span>Reset</span></button>
          <button className={running ? 'stop' : 'start'} onClick={event => {
            if (running) run.stop();
            else if (event.isTrusted) run.start();
          }}>
            {running ? <Square fill="currentColor" /> : <Video/>}
            {running ? 'Stop session' : 'Start camera'}
          </button>
        </div>
      </header>
      <main>
        <aside data-face-ignore="true">
          <Camera session={session}/>
          <nav aria-label="Webcam checks">
            <h2>Checks <span>{results.length} / {exercises.length}</span></h2>
            {exercises.map(({ title, icon: Icon }, index) => (
              <button key={title} aria-current={index === step ? 'step' : undefined} onClick={() => run.select(index)}>
                <Icon size={18}/>{title}
                {results.includes(index) ? <CircleCheck className="done" aria-label="Passed" size={17}/> : <i/>}
              </button>
            ))}
          </nav>
          <a href="/">UI preview <ArrowRight size={14}/></a>
        </aside>
        <article>
          <div className="heading" data-face-ignore="true">
            <span>CHECK 0{step + 1}</span>
            <h1>{exercise.title}</h1>
            <p>{exercise.guide}</p>
          </div>
          {step === 4 && <Relay run={run}/>}
          {step === 5 && <div className="relay" data-face-ignore="true">
            <span>Speech recognition may send audio to your browser’s speech service.</span>
            <button disabled={!running || !speechSupported} onClick={event => {
              if (event.isTrusted) run.setWithVoice(!run.withVoice);
            }}>{run.withVoice ? 'Disable voice' : 'Enable voice'}</button>
          </div>}
          <section aria-label={exercise.title + ' practice area'} className={'field' + (complete ? ' complete' : '')} key={run.since}>
            {step === 0 && <Pinch passed={complete} pass={pass}/>}
            {step === 1 && <Drag passed={complete} pass={pass} refreshPolicy={run.refreshPolicy}/>}
            {step === 2 && <Zoom pass={pass}/>}
            {step === 3 && <Swipes seen={run.swipes}/>}
            {step >= 4 && <div className={'sample ' + run.color}>{run.label || (run.color === 'neutral' ? 'Sample' : run.color)}</div>}
          </section>
          <footer data-face-ignore="true">
            <span role="status">{complete && <Check size={16}/>}{feedback}</span>
            {step < exercises.length - 1 ?
              <button onClick={() => run.select(step + 1)}>Next check <ArrowRight size={15}/></button> :
              <button onClick={results.length === exercises.length ? run.stop : () => run.select(exercises.findIndex((_, i) => !results.includes(i)))}>
                {results.length === exercises.length ? 'Finish' : 'Review remaining'}
              </button>}
          </footer>
        </article>
      </main>
    </>
  );
}

function Playground() {
  const run = useRun();
  const { setColor, setLabel, provider, revision } = run;
  const tools = useMemo<ExocorToolDefinition[]>(() => [
    { id: 'turnGreen', description: 'Turn green', handler: () => setColor('green') },
    { id: 'turnBlue', description: 'Turn blue', handler: () => setColor('blue') },
    ...(provider ? [{
      id: 'setSampleLabel', description: 'Set the sample label',
      parameters: [{ name: 'label', description: 'Text to display on the sample', required: true }],
      handler: ({ label }: Record<string, unknown>) => {
        if (typeof label === 'string') setLabel(label.slice(0, 40));
      }
    }] : [])
  ], [provider, setColor, setLabel]);
  const policy = useMemo<ExocorTrustPolicy>(() => ({
    features: { remoteResolver: !!provider, appMapDiscovery: false, reactHints: false, routerHints: false },
    neverScan: ['[data-face-ignore="true"]']
  }), [provider, revision]);

  if (!run.running) return <Workspace run={run}/>;
  return (
    <SpatialProvider
      modalities={run.withVoice ? allInputs : cameraInputs}
      tools={tools}
      trustPolicy={policy}
      backendUrl={relay + '/api/exocor/resolve'}
    >
      <LiveWorkspace run={run}/>
    </SpatialProvider>
  );
}

createRoot(document.getElementById('root')!).render(<Playground/>);
