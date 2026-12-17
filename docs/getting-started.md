# Getting started

This guide follows `main`. For the published package, see the [0.2.1 guide](https://github.com/haelo-labs/exocor/blob/v0.2.1/docs/getting-started.md).

## Start with typed commands

1. [Install a local build](./local-development.md#install-a-local-build) in an app with React and React DOM 18 or later.
2. Mount `SpatialProvider` once around the app UI. If your framework distinguishes client and server components, put the provider in a client component.
3. [Start the local relay](./local-development.md#start-the-relay) or [mount a server route](./production.md#mount-the-resolver) to handle model requests.

```tsx
import { SpatialProvider } from 'exocor';

export default function App() {
  return (
    <SpatialProvider modalities={[]}>
      <nav>
        <a href="/tickets">Tickets</a>
        <a href="/reports">Reports</a>
      </nav>
    </SpatialProvider>
  );
}
```

Use paths that exist in your app. Open the launcher, type “Open reports” and expand the command to inspect its steps. The empty array keeps camera and microphone input out of this first test. The SDK supplies its own styles through a shadow root.

## Offer additional inputs

`modalities` controls which inputs appear in the panel. Typed commands are always available.

| Prop | Available inputs in addition to text |
| --- | --- |
| `modalities={[]}` | None |
| `modalities={['voice']}` | Voice |
| `modalities={['gaze', 'gesture']}` | Gaze and gestures |
| Omitted | Voice, gaze and gestures |

Gaze and gestures start enabled when offered. Voice starts off. Users can change these settings in the panel. Preferences persist per app. When both gaze and gestures are available, disabling gaze also disables gestures. Enabling gestures restores gaze.

## Register app actions

Use `tools` to connect commands to existing handlers. Keep the router and state providers your handlers use above `SpatialProvider`. This example uses a React Router navigation hook inside the app’s router.

```tsx
import { useMemo, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { SpatialProvider, type ExocorToolDefinition } from 'exocor';

export function Workspace({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const tools = useMemo<ExocorToolDefinition[]>(() => [
    {
      id: 'openTickets',
      description: 'Open the tickets view',
      safety: 'read',
      handler: () => navigate('/tickets')
    },
    {
      id: 'searchTickets',
      description: 'Find tickets by title',
      routes: ['/tickets'],
      safety: 'read',
      parameters: [
        { name: 'title', description: 'Words in the title', type: 'string', required: true }
      ],
      handler: ({ title }) => {
        if (typeof title !== 'string' || !title.trim()) throw new Error('Missing title');
        return navigate('/tickets?q=' + encodeURIComponent(title.trim()));
      }
    }
  ], [navigate]);

  return (
    <SpatialProvider tools={tools} modalities={[]}>
      {children}
    </SpatialProvider>
  );
}
```

“Open tickets” can match the first tool directly. “Find tickets about compressor 12” gives the second tool a title to search for. Adapt the query parameter to your app. Tools with `routes` stay visible to the planner so it can navigate first. Tool metadata may reach the resolver. The handlers run in the host app.

## Before using real data

Review [what gets scanned and sent](./security.md#trust-controls). The scanner can see the host document, including UI outside the provider’s children. Set exclusions for sensitive areas, validate tool inputs and enforce permissions in your application.

See [capabilities](./capabilities.md) for hooks and runtime behavior, and [production setup](./production.md) for deployment.
