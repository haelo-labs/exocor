import { createElement } from 'react';
import { SpatialProvider, type IntentSource } from 'exocor';
import { createExocorResolverEndpoint, type ExocorResolverProvider } from 'exocor/server';
import 'exocor/style.css';

const provider: ExocorResolverProvider = 'openai';
const source: IntentSource = provider;
createExocorResolverEndpoint({ provider });
createElement(SpatialProvider, { children: source, modalities: [] });
