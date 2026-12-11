export interface QueuedAction<T = unknown> {
  id: string;
  type: string;
  payload: T;
  attempts: number;
  createdAt: number;
  lastError?: string;
}

export interface QueueStorage {
  load(): QueuedAction[];
  save(actions: QueuedAction[]): void;
}

export class MemoryQueueStorage implements QueueStorage {
  constructor(private actions: QueuedAction[] = []) {}
  load() { return [...this.actions]; }
  save(actions: QueuedAction[]) { this.actions = [...actions]; }
}

export class LocalStorageQueueStorage implements QueueStorage {
  constructor(private key = "offline-action-queue") {}
  load(): QueuedAction[] {
    try {
      const raw = globalThis.localStorage?.getItem(this.key);
      return raw ? (JSON.parse(raw) as QueuedAction[]) : [];
    } catch { return []; }
  }
  save(actions: QueuedAction[]) {
    try { globalThis.localStorage?.setItem(this.key, JSON.stringify(actions)); } catch { /* storage unavailable */ }
  }
}

export type ActionExecutor = (action: QueuedAction) => Promise<void> | void;

export class OfflineActionQueue {
  private actions: QueuedAction[];
  private flushing = false;

  constructor(private storage: QueueStorage = new MemoryQueueStorage()) {
    this.actions = storage.load();
  }

  get size() { return this.actions.length; }
  list(): QueuedAction[] { return [...this.actions]; }
  private persist() { this.storage.save([...this.actions]); }

  enqueue(type: string, payload: unknown, id = `${Date.now()}-${Math.random().toString(36).slice(2)}`): QueuedAction {
    const action: QueuedAction = { id, type, payload, attempts: 0, createdAt: Date.now() };
    this.actions.push(action);
    this.persist();
    return action;
  }

  remove(id: string) {
    this.actions = this.actions.filter((a) => a.id !== id);
    this.persist();
  }

  clear() {
    this.actions = [];
    this.persist();
  }

  async flush(executor: ActionExecutor): Promise<{ succeeded: number; failed: number; remaining: number }> {
    if (this.flushing) return { succeeded: 0, failed: 0, remaining: this.actions.length };
    this.flushing = true;
    let succeeded = 0;
    let failed = 0;
    try {
      while (this.actions.length > 0) {
        const action = this.actions[0]!;
        try {
          await executor(action);
          this.actions.shift();
          succeeded += 1;
          this.persist();
        } catch (err) {
          action.attempts += 1;
          action.lastError = err instanceof Error ? err.message : String(err);
          failed += 1;
          this.persist();
          break;
        }
      }
    } finally {
      this.flushing = false;
    }
    return { succeeded, failed, remaining: this.actions.length };
  }

  attachOnlineListener(onOnline: () => void): () => void {
    if (typeof window === "undefined" || typeof window.addEventListener !== "function") return () => undefined;
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }
}
