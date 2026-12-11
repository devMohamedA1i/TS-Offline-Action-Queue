import { useCallback, useEffect, useState } from "react";
import { OfflineActionQueue, type ActionExecutor } from "./queue.js";

export function useOfflineActionQueue(queue: OfflineActionQueue, executor: ActionExecutor) {
  const [size, setSize] = useState(queue.size);
  const flush = useCallback(async () => {
    const result = await queue.flush(executor);
    setSize(queue.size);
    return result;
  }, [queue, executor]);

  useEffect(() => queue.attachOnlineListener(() => { void flush(); }), [queue, flush]);

  const enqueue = useCallback((type: string, payload: unknown) => {
    const action = queue.enqueue(type, payload);
    setSize(queue.size);
    return action;
  }, [queue]);

  return { size, enqueue, flush };
}
