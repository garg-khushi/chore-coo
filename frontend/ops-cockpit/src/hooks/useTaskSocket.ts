import React from "react";

type TaskSocketEvent =
  | { event: "TASK_CREATED"; task_id: number }
  | { event: "TASK_STATUS_CHANGED"; task_id: number; old_status: string; new_status: string }
  | Record<string, any>;

export function useTaskSocket(onEvent: (e: TaskSocketEvent) => void) {
  const [connected, setConnected] = React.useState(false);

  React.useEffect(() => {
    const ws = new WebSocket("ws://127.0.0.1:8001/ws/tasks");

    ws.onopen = () => {
      setConnected(true);
      const id = window.setInterval(() => {
        try {
          ws.send("ping");
        } catch {}
      }, 20000);
      (ws as any).__ping = id;
    };

    ws.onclose = () => {
      setConnected(false);
      const id = (ws as any).__ping as number | undefined;
      if (id) window.clearInterval(id);
    };

    ws.onerror = () => setConnected(false);

    ws.onmessage = (msg) => {
      try {
        const data = JSON.parse(msg.data);
        onEvent(data);
      } catch {
        // ignore
      }
    };

    return () => {
      try {
        ws.close();
      } catch {}
      const id = (ws as any).__ping as number | undefined;
      if (id) window.clearInterval(id);
    };
  }, [onEvent]);

  return { connected };
}
