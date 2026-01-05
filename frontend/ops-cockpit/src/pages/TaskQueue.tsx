import React from "react";
import type { Task } from "../types/task";
import { listTasks } from "../api/tasks";
import { TaskDetail } from "./TaskDetail";
import { useTaskSocket } from "../hooks/useTaskSocket";

export function TaskQueue() {
  const [tasks, setTasks] = React.useState<Task[]>([]);
  const [selectedTaskId, setSelectedTaskId] = React.useState<number | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [lastPush, setLastPush] = React.useState<string | null>(null);

  const refresh = React.useCallback(async () => {
    setError(null);
    const data = await listTasks();
    setTasks(data);
  }, []);

  const { connected } = useTaskSocket((e) => {
    if (e?.event === "TASK_CREATED" || e?.event === "TASK_STATUS_CHANGED") {
      setLastPush(new Date().toLocaleTimeString());
      // refresh queue on push events
      refresh().catch(() => {});
    }
  });

  React.useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);

    refresh()
      .catch((e: any) => {
        if (!alive) return;
        setError(e?.message ?? "Failed to load tasks");
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [refresh]);

  return (
    <div style={{ height: "100vh", display: "grid", gridTemplateColumns: "1fr 420px" }}>
      <div style={{ padding: 24, fontFamily: "system-ui, sans-serif" }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
          <div>
            <h1 style={{ margin: 0 }}>🧠 Chore COO — Ops Cockpit</h1>
            <p style={{ marginTop: 6, opacity: 0.7 }}>Task Queue</p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                fontSize: 12,
                padding: "4px 8px",
                borderRadius: 999,
                border: "1px solid rgba(255,255,255,0.18)",
                opacity: 0.85,
              }}
              title={connected ? "WebSocket connected" : "WebSocket disconnected"}
            >
              {connected ? "🟢 LIVE" : "🟡 OFFLINE"}
            </span>
            {lastPush && (
              <span style={{ fontSize: 12, opacity: 0.7 }}>
                last push: {lastPush}
              </span>
            )}
            <div style={{ opacity: 0.7, fontSize: 12 }}>Backend: 127.0.0.1:8001</div>
          </div>
        </div>

        <div style={{ marginTop: 18 }}>
          {loading && <p>Loading tasks…</p>}
          {error && (
            <p style={{ color: "tomato" }}>
              {error} — make sure backend is running on port 8001.
            </p>
          )}

          {!loading && !error && (
            <div style={{ border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12, overflow: "hidden" }}>
              <div style={{ padding: 12, fontSize: 12, opacity: 0.7 }}>
                {tasks.length} task(s)
              </div>

              {tasks.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setSelectedTaskId(t.id)}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    background: selectedTaskId === t.id ? "rgba(255,255,255,0.06)" : "transparent",
                    border: "none",
                    color: "inherit",
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "80px 1fr 110px 90px 90px",
                      gap: 12,
                      padding: 12,
                      borderTop: "1px solid rgba(255,255,255,0.08)",
                      alignItems: "center",
                    }}
                  >
                    <div style={{ fontSize: 12, opacity: 0.7 }}>#{t.id}</div>
                    <div>
                      <div style={{ fontWeight: 600 }}>{t.title}</div>
                      {t.description && <div style={{ fontSize: 12, opacity: 0.7 }}>{t.description}</div>}
                    </div>
                    <div style={{ fontSize: 12 }}>{t.type}</div>
                    <div style={{ fontSize: 12 }}>{t.priority}</div>
                    <div style={{ fontSize: 12 }}>{t.status}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div style={{ borderLeft: "1px solid rgba(255,255,255,0.10)" }}>
        <TaskDetail taskId={selectedTaskId} />
      </div>
    </div>
  );
}
