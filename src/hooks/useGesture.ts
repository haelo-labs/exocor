import { useSpatialContext } from '../components/SpatialProvider';
import type { GestureState } from '../types/index.js';

/** Returns latest gesture classification and confidence. */
export function useGesture(): GestureState {
  return useSpatialContext().gesture;
}
