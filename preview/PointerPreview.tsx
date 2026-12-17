import React, { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { SdkThemeMode } from '../src/core/sdkTheme';
import { GazeOverlay } from '../src/components/GazeOverlay';
import { VoiceTranscriptBubble } from '../src/components/VoiceTranscriptBubble';

interface PointerPreviewProps {
  stage: RefObject<HTMLElement>;
  scene: string;
  themeMode: SdkThemeMode;
}

export function PointerPreview({ stage, scene, themeMode }: PointerPreviewProps) {
  const video = useRef<HTMLVideoElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const dragCursor = useRef<HTMLDivElement>(null);
  const [point, setPoint] = useState({ x: 0, y: 0 });
  const transcript = scene === 'transcript';
  const dragging = scene === 'drag';
  const hovering = scene === 'hover';

  // Use the same ref positioning as the pointer tracker, without starting a camera.
  useLayoutEffect(() => {
    const area = stage.current!;
    const position = () => {
      const x = Math.round(area.clientWidth / 2) - (transcript ? 70 : dragging ? 32 : 0);
      const y = Math.round(area.clientHeight / 2);
      cursor.current!.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      dragCursor.current!.style.transform = `translate3d(${x + 64}px, ${y + 22}px, 0)`;
      setPoint({ x, y });
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(area);
    return () => observer.disconnect();
  }, [stage, transcript, dragging]);

  return (
    <>
      <GazeOverlay
        visible
        isCalibrated
        videoRef={video}
        cursorRef={cursor}
        dragCursorRef={dragCursor}
        isPinching={scene === 'click' || dragging}
        isDragging={dragging}
        showDragCursor={dragging}
        gazeTarget={hovering ? 'target' : null}
        hoverRect={hovering ? { x: point.x - 79, y: point.y - 17, width: 158, height: 34 } : null}
        themeMode={themeMode}
      />
      <VoiceTranscriptBubble visible={transcript} transcript="I am the transcription" {...point} themeMode={themeMode} />
    </>
  );
}
