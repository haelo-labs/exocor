import Anthropic from '@anthropic-ai/sdk';
import type { ModelIntentSource } from '../types/index.js';
import { readServerEvents } from './serverEvents';

export const DEFAULT_RESOLVER_MODELS = {
  anthropic: 'claude-haiku-5-5',
  openai: 'gpt-6-luna',
  gemini: 'gemini-3.5-flash-lite'
} as const;

export type ExocorResolverProvider = keyof typeof DEFAULT_RESOLVER_MODELS;

export interface ResolverModelOptions {
  provider?: ExocorResolverProvider;
  model?: string;
  apiKey?: string;
  signal?: AbortSignal;
}

interface ModelPrompt {
  system: string;
  user: string;
  maxTokens: number;
}

export interface ResolverModel {
  source: ModelIntentSource;
  complete(prompt: ModelPrompt): Promise<string>;
  stream(prompt: ModelPrompt): AsyncIterable<string>;
}

function anthropicModel(apiKey: string, model: string, signal?: AbortSignal): ResolverModel {
  const client = new Anthropic({ apiKey });
  const params = ({ system, user, maxTokens }: ModelPrompt) => ({
    model,
    max_tokens: maxTokens,
    system,
    messages: [{ role: 'user' as const, content: user }],
    // Haiku 5.5 uses adaptive thinking and rejects temperature.
    ...(model === DEFAULT_RESOLVER_MODELS.anthropic ? { output_config: { effort: 'low' as const } } : {})
  });

  function checkStopReason(reason: string | null) {
    if (reason && reason !== 'end_turn' && reason !== 'stop_sequence') {
      throw new Error('Claude returned an incomplete response.');
    }
  }

  return {
    source: 'claude',
    async complete(prompt) {
      const message = await client.messages.create(params(prompt), { signal });
      checkStopReason(message.stop_reason);
      return message.content.filter((block) => block.type === 'text').map((block) => block.text).join('\n');
    },
    async *stream(prompt) {
      const events = await client.messages.create({ ...params(prompt), stream: true }, { signal });
      for await (const event of events) {
        if (event.type === 'message_delta') checkStopReason(event.delta.stop_reason);
        if (event.type === 'message_stop') return;
        if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
          yield event.delta.text;
        }
      }
      throw new Error('Claude stream ended before completion.');
    }
  };
}

// Use the runtime's fetch for the additional providers. Keys stay in headers,
// and the request body cannot select a destination or supply extra parameters.
async function post(
  url: string,
  auth: Record<string, string>,
  body: Record<string, unknown>,
  signal?: AbortSignal
): Promise<Response> {
  const response = await fetch(url, {
    method: 'POST',
    redirect: 'error',
    headers: { ...auth, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error(`Model request failed (HTTP ${response.status}).`);
  }
  return response;
}

interface OutputItem {
  type: string;
  content?: { type: string; text?: string }[];
}

function outputText(items: OutputItem[], itemType: string, textType: string): string {
  return items
    .filter((item) => item.type === itemType)
    .flatMap((item) => item.content || [])
    .filter((part) => part.type === textType && typeof part.text === 'string')
    .map((part) => part.text)
    .join('\n');
}

interface ResponseEvent {
  type: string;
  delta?: string;
  response?: { status?: string };
}

function openaiModel(apiKey: string, model: string, signal?: AbortSignal): ResolverModel {
  const request = ({ system, user, maxTokens }: ModelPrompt, stream: boolean) => post(
    'https://api.openai.com/v1/responses',
    { Authorization: `Bearer ${apiKey}` },
    {
      model,
      instructions: system,
      input: user,
      max_output_tokens: maxTokens,
      ...(model === DEFAULT_RESOLVER_MODELS.openai ? { reasoning: { effort: 'none' } } : {}),
      store: false,
      stream
    },
    signal
  );

  return {
    source: 'openai',
    async complete(prompt) {
      const response = await request(prompt, false);
      const { status, output } = await response.json();
      return status === 'completed' ? outputText(output, 'message', 'output_text') : '';
    },
    async *stream(prompt) {
      const response = await request(prompt, true);
      for await (const event of readServerEvents<ResponseEvent>(response)) {
        if (event.type === 'response.completed') {
          if (event.response?.status && event.response.status !== 'completed') {
            throw new Error('OpenAI returned an incomplete response.');
          }
          return;
        }
        if (event.type === 'response.output_text.delta' && typeof event.delta === 'string') {
          yield event.delta;
        }
        if (event.type === 'response.failed' || event.type === 'response.incomplete' || event.type === 'error') {
          throw new Error('OpenAI generation failed.');
        }
      }
      throw new Error('OpenAI stream ended before completion.');
    }
  };
}

interface InteractionEvent {
  event_type: string;
  index?: number;
  step?: { type: string };
  delta?: { type: string; text?: string };
  interaction?: { status?: string };
}

function geminiModel(apiKey: string, model: string, signal?: AbortSignal): ResolverModel {
  const request = ({ system, user, maxTokens }: ModelPrompt, stream: boolean) => post(
    'https://generativelanguage.googleapis.com/v1beta/interactions',
    { 'x-goog-api-key': apiKey },
    {
      model,
      system_instruction: system,
      input: user,
      generation_config: { max_output_tokens: maxTokens },
      store: false,
      stream
    },
    signal
  );

  return {
    source: 'gemini',
    async complete(prompt) {
      const response = await request(prompt, false);
      const { status, steps } = await response.json();
      return status === 'completed' ? outputText(steps, 'model_output', 'text') : '';
    },
    async *stream(prompt) {
      const response = await request(prompt, true);
      // Only model_output steps can contain plans. Ignore thought summaries.
      const outputs = new Set<number>();
      for await (const event of readServerEvents<InteractionEvent>(response)) {
        if (event.event_type === 'interaction.completed') {
          if (event.interaction?.status && event.interaction.status !== 'completed') {
            throw new Error('Gemini returned an incomplete response.');
          }
          return;
        }
        if (event.event_type === 'error' || event.event_type === 'interaction.failed') {
          throw new Error('Gemini generation failed.');
        }
        if (typeof event.index !== 'number') continue;
        if (event.event_type === 'step.start' && event.step?.type === 'model_output') outputs.add(event.index);
        if (event.event_type === 'step.stop') outputs.delete(event.index);
        if (
          event.event_type === 'step.delta' &&
          outputs.has(event.index) &&
          event.delta?.type === 'text' &&
          typeof event.delta.text === 'string'
        ) {
          yield event.delta.text;
        }
      }
      throw new Error('Gemini stream ended before completion.');
    }
  };
}

export function createResolverModel(options: ResolverModelOptions): ResolverModel | null {
  const { provider = 'anthropic', apiKey, signal } = options;
  if (!apiKey) return null;
  const model = options.model || DEFAULT_RESOLVER_MODELS[provider];
  const providers = { anthropic: anthropicModel, openai: openaiModel, gemini: geminiModel };
  return providers[provider](apiKey, model, signal);
}
