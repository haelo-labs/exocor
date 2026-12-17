import React, { useEffect, useRef, useState } from 'react';
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, Check, GripVertical, Hand, MousePointerClick, Move, ZoomIn, Keyboard, Mic } from 'lucide-react';

export const exercises = [
  { title: 'Gaze & pinch', icon: MousePointerClick, guide: 'Move your head slightly to aim at the target. Touch thumb to index finger, then release quickly.' },
  { title: 'Drag & drop', icon: Move, guide: 'Aim at the ticket and hold a pinch until the drag ring appears. Move your hand to your right and release over the box.' },
  { title: 'Two-hand zoom', icon: ZoomIn, guide: 'Pinch with both hands near the center of the video. Spread them to 110% or more, then bring them back to 100%.' },
  { title: 'Swipes', icon: Hand, guide: 'With one open hand, swipe left and right, then up-right from the center of the video. Pause a second between swipes.' },
  { title: 'Typed command', icon: Keyboard, guide: 'Open the Exocor panel at bottom right. Type “Turn green” and send it. Watch the color change here.' },
  { title: 'Voice command', icon: Mic, guide: 'Enable voice below, then turn on Voice in the Exocor panel. Say “Turn blue” and pause.' }
] as const;

export type Swipe = 'back' | 'forward' | 'escape';

// Keep the real swipe recognizer active without letting a practice gesture
// navigate away from localhost. Browser toolbar buttons work as usual.
export function usePracticeSwipes(enabled: boolean, report: (action: Swipe) => void) {
  useEffect(() => {
    if (!enabled) return;
    const { back, forward } = window.history;
    window.history.back = () => report('back');
    window.history.forward = () => report('forward');
    const onKey = (event: KeyboardEvent) => {
      if (!event.isTrusted && event.key === 'Escape') report('escape');
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.history.back = back;
      window.history.forward = forward;
      document.removeEventListener('keydown', onKey);
    };
  }, [enabled, report]);
}

type CheckProps = { pass: () => void; passed: boolean };

export function Pinch({ pass, passed }: CheckProps) {
  const [aimed, setAimed] = useState(false);
  const pressed = useRef(false);
  return (
    <button
      aria-label="Pinch target"
      className={'target ' + (passed ? 'hit' : aimed ? 'aimed' : '')}
      onPointerEnter={event => { if (!event.isTrusted) setAimed(true); }}
      onPointerLeave={event => { if (!event.isTrusted) setAimed(false); }}
      onPointerDown={event => { pressed.current = !event.isTrusted; }}
      onClick={event => {
        if (pressed.current && !event.isTrusted) pass();
        pressed.current = false;
      }}
    >
      <span>{passed ? <Check size={52} /> : <MousePointerClick size={48} strokeWidth={1.6} />}</span>
      <strong>{passed ? 'Pinch detected' : aimed ? 'Pinch now' : 'Aim here'}</strong>
    </button>
  );
}

export function Drag({ pass, passed, refreshPolicy }: CheckProps & { refreshPolicy: () => void }) {
  const ticket = useRef<HTMLDivElement>(null);
  const drop = useRef<HTMLDivElement>(null);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [over, setOver] = useState(false);

  useEffect(() => {
    const inside = (event: PointerEvent) => {
      const rect = drop.current?.getBoundingClientRect();
      return !!rect && event.clientX >= rect.left && event.clientX <= rect.right &&
        event.clientY >= rect.top && event.clientY <= rect.bottom;
    };
    const move = (event: PointerEvent) => {
      if (event.isTrusted || !origin.current || !event.buttons) return;
      const x = event.clientX - origin.current.x;
      const y = event.clientY - origin.current.y;
      if (ticket.current) ticket.current.style.transform = `translate(${x}px, ${y}px)`;
      setDragging(true);
      setOver(inside(event));
    };
    const release = (event: PointerEvent) => {
      if (!origin.current || event.isTrusted) return;
      if (inside(event)) pass();
      origin.current = null;
      if (ticket.current) ticket.current.style.transform = '';
      setDragging(false);
      setOver(false);
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', release);
    return () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', release);
    };
  }, [pass]);

  const card = (
    <div
      ref={ticket}
      className={'ticket' + (dragging ? ' moving' : '')}
      onPointerDown={event => {
        if (passed || event.isTrusted) return;
        origin.current = { x: event.clientX, y: event.clientY };
        // Exercise the trust-policy regression during every real drag.
        refreshPolicy();
      }}
    >
      <GripVertical size={18}/><span><small>EX–031</small>Webcam check</span>
    </div>
  );
  return (
    <div className="drag-track">
      <div className="slot">{!passed && card}</div>
      <ArrowRight size={24}/>
      <div ref={drop} className={'slot destination' + (over ? ' over' : '')}>{passed ? card : 'Drop here'}</div>
    </div>
  );
}

export function Zoom({ pass }: Pick<CheckProps, 'pass'>) {
  const [percent, setPercent] = useState(100);
  const expanded = useRef(false);
  useEffect(() => {
    const zoom = (event: WheelEvent) => {
      if (event.isTrusted || !event.ctrlKey || !event.deltaY) return;
      setPercent(current => Math.min(180, Math.max(50, current - event.deltaY / 8)));
    };
    document.addEventListener('wheel', zoom);
    return () => document.removeEventListener('wheel', zoom);
  }, []);
  useEffect(() => {
    // Require a visible change in both directions so hand jitter cannot pass the check.
    if (Math.round(percent) >= 110) expanded.current = true;
    if (expanded.current && Math.round(percent) <= 100) pass();
  }, [percent, pass]);
  return (
    <div className="zoom" style={{ transform: `scale(${percent / 100})` }}>
      <ArrowUpRight size={30}/><b>{Math.round(percent)}%</b><ArrowDownRight size={30}/>
    </div>
  );
}

export function Swipes({ seen }: { seen: Swipe[] }) {
  const choices = [
    { id: 'back', name: 'Back', icon: ArrowLeft },
    { id: 'forward', name: 'Forward', icon: ArrowRight },
    { id: 'escape', name: 'Escape', icon: ArrowUpRight }
  ] as const;
  return (
    <div className="swipes">
      {choices.map(({ id, name, icon: Icon }) => (
        <div key={id} className={seen.includes(id) ? 'seen' : ''}>
          {seen.includes(id) ? <Check /> : <Icon/>}{name}
        </div>
      ))}
    </div>
  );
}
