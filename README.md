# ts-offline-action-queue

Persistent mutation queue buffering failed API calls offline and replaying them sequentially on reconnect.

Built in TypeScript for React and local-first web applications—lightweight, strictly typed, and verified with Vitest.

## Problem

Offline writes should not vanish when a request fails. This queue persists actions, stops at the first failure to preserve order, and flushes automatically when the browser comes back online.

## Quickstart

1. Install:

```bash
npm install
```

2. Queue and flush actions:

```ts
import { OfflineActionQueue } from 'ts-offline-action-queue';

const queue = new OfflineActionQueue();
queue.enqueue('note.create', { text: 'hello' });
await queue.flush(async (action) => fetch('/api/notes', { method: 'POST', body: JSON.stringify(action.payload) }));
```

3. Run checks:

```bash
npm run lint && npm test && npm run build
```

## Architecture

Actions persist through `QueueStorage` (memory or localStorage). `flush` executes from the head of the queue, removes successes, increments attempts and records `lastError` on failure, then stops so later actions cannot overtake a failed dependency. The React hook flushes on the `online` event.

## Usage

```tsx
const { size, enqueue, flush } = useOfflineActionQueue(queue, executor);
enqueue('note.create', { text: 'hello' });
```

Exports are `OfflineActionQueue`, `MemoryQueueStorage`, `LocalStorageQueueStorage`, and `useOfflineActionQueue`.

## License

Apache-2.0. See [LICENSE](LICENSE).
