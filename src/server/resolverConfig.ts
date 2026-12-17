import type { ExocorResolverProvider } from '../core/resolverModel.js';

export interface ExocorResolverEndpointOptions {
  provider?: ExocorResolverProvider;
  model?: string;
  apiKey?: string;
  debug?: boolean;
}

const KEY_NAMES = {
  anthropic: 'ANTHROPIC_API_KEY',
  openai: 'OPENAI_API_KEY',
  gemini: 'GEMINI_API_KEY'
} as const;

export function resolveConfig(
  options: ExocorResolverEndpointOptions,
  location: 'server' | 'local Exocor relay'
): { provider: ExocorResolverProvider; model?: string; apiKey: string } | { error: string } {
  const env = typeof process === 'undefined' ? {} : process.env;
  const envProvider = env.EXOCOR_PROVIDER?.trim();
  // An existing endpoint with an explicit apiKey is bound to Anthropic unless
  // the caller explicitly pairs the key with a different provider.
  const provider = options.provider ?? (options.apiKey ? 'anthropic' : envProvider || 'anthropic');
  if (provider !== 'anthropic' && provider !== 'openai' && provider !== 'gemini') {
    return { error: 'EXOCOR_PROVIDER must be anthropic, openai or gemini.' };
  }

  const keyName = KEY_NAMES[provider];
  const apiKey = options.apiKey?.trim() || env[keyName]?.trim();
  if (!apiKey) {
    return { error: `${keyName} is not configured on the ${location}.` };
  }

  const envModel = !envProvider || envProvider === provider ? env.EXOCOR_MODEL?.trim() : undefined;
  const model = options.model?.trim() || envModel;
  return { provider, model, apiKey };
}
