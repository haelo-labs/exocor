/**
 * Exocor SDK public entrypoint.
 */
export { SpatialProvider } from './components/SpatialProvider.js';
export { useVoice } from './hooks/useVoice.js';
export { useGaze } from './hooks/useGaze.js';
export { useGesture } from './hooks/useGesture.js';
export { useIntent } from './hooks/useIntent.js';
export { useDOMMap } from './hooks/useDOMMap.js';
export type {
  AppMap,
  AppMapRouteSummary,
  AppMapSummary,
  DOMCapabilityMap,
  DOMElementDescriptor,
  ExocorRedactionField,
  ExocorRedactionRule,
  ExocorTrustPolicy,
  ExocorToolDefinition,
  ExocorToolMetadata,
  ExocorToolParameter,
  ExocorToolSafety,
  GazeState,
  GestureState,
  IntentAction,
  IntentPlan,
  IntentSource,
  IntentState,
  IntentStep,
  Modality,
  ResolutionPriority,
  ResolvedIntent,
  RouteMap,
  SpatialProviderProps,
  VoiceState
} from './types/index.js';
