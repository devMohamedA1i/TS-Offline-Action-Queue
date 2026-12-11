import { describe, expect, it } from "vitest";
import { MemoryQueueStorage, OfflineActionQueue } from "../src/queue";

describe("OfflineActionQueue", () => {
  it("flushes sequentially and persists removals", async () => {
    const storage = new MemoryQueueStorage();
    const queue = new OfflineActionQueue(storage);
    queue.enqueue("save", { id: 1 }, "a");
    queue.enqueue("save", { id: 2 }, "b");
    const seen: string[] = [];
    const result = await queue.flush(async (action) => { seen.push(action.id); });
    expect(seen).toEqual(["a", "b"]);
    expect(result).toEqual({ succeeded: 2, failed: 0, remaining: 0 });
    expect(storage.load()).toEqual([]);
  });

  it("stops at the first failure and records attempts", async () => {
    const queue = new OfflineActionQueue(new MemoryQueueStorage());
    queue.enqueue("save", {}, "a");
    queue.enqueue("save", {}, "b");
    const result = await queue.flush(async () => { throw new Error("offline"); });
    expect(result).toEqual({ succeeded: 0, failed: 1, remaining: 2 });
    expect(queue.list()[0]).toMatchObject({ id: "a", attempts: 1, lastError: "offline" });
  });

  it("rehydrates from storage", () => {
    const storage = new MemoryQueueStorage([{ id: "x", type: "save", payload: {}, attempts: 0, createdAt: 1 }]);
    expect(new OfflineActionQueue(storage).size).toBe(1);
  });
});
