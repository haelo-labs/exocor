import { useSpatialContext } from '../components/SpatialProvider';
import type { VoiceState } from '../types/index.js';

/** Returns live voice transcript and listening state. */
export function useVoice(): VoiceState {
  return useSpatialContext().voice;
}
