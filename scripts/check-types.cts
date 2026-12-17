import { createElement } from 'react';
import client = require('exocor');
import server = require('exocor/server');
import 'exocor/style.css';

const provider: server.ExocorResolverProvider = 'gemini';
const source: client.IntentSource = provider;
server.createExocorResolverEndpoint({ provider });
createElement(client.SpatialProvider, { children: source, modalities: [] });
