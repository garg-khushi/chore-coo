import React from "react";
import type { TaskEvent, TaskStatus } from "../types/task";
import { getTaskEvents, transitionTask } from "../api/tasks";

export function TaskDetail({ taskId }: { taskId: number | null }) {
  const [events, setEvents] = React.useState<TaskEvent[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(async () => {
    if (!taskId) return;
    setLoading(true);
    setError(null);
    try {
      const ev = await getTaskEvents(taskId);
      setEvents(ev);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load events");
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  React.useEffect(() => {
    setEvents([]);
    if (taskId) void load();
  }, [taskId, load]);

  async function quickTransition(status: TaskStatus, note?: string) {
    if (!taskId) return;
    setBusy(true);
    try {
      await transitionTask(taskId, status, note);
      await load();
    } catch (e: any) {
      setError(e?.message ?? "Transition failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ padding: 18, fontFamily: "system-ui, sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <h2 style={{ margin: 0 }}>Task Detail</h2>
        {taskId && (
          <button
            onClick={() => void load()}
            style={{
              border: "1px solid rgba(255,255,255,0.18)",
              background: "transparent",
              color: "inherit",
              padding: "6px 10px",
              borderRadius: 10,
              cursor: "pointer",
              opacity: busy ? 0.6 : 1,
            }}
            disabled={busy}
          >
            Refresh
          </button>
        )}
      </div>

      {!taskId && (
        <p style={{ marginTop: 10, opacity: 0.7 }}>
          Select a task to view timeline and actions.
        </p>
      )}

      {taskId && (
        <>
          <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              onClick={() => void quickTransition("IN_PROGRESS", "Picked up by agent")}
              disabled={busy}
              style={btnStyle}
            >
              Mark IN_PROGRESS
            </button>
            <button
              onClick={() => void quickTransition("WAITING_ON_USER", "Need extra info from user")}
              disabled={busy}
              style={btnStyle}
            >
              Waiting on user
            </button>
            <button
              onClick={() => void quickTransition("DONE", "Completed")}
              disabled={busy}
              style={btnStyle}
            >
              Mark DONE
            </button>
            <button
              onClick={() => void quickTransition("FAILED", "Could not complete")}
              disabled={busy}
              style={btnStyle}
            >
              Mark FAILED
            </button>
          </div>

          <div style={{ marginTop: 14 }}>
            {loading && <p>Loading timeline…</p>}
            {error && <p style={{ color: "tomato" }}>{error}</p>}

            <div
              style={{
                marginTop: 10,
                border: "1px solid rgba(255,255,255,0.12)",
                borderRadius: 12,
                overflow: "hidden",
              }}
            >
              <div style={{ padding: 12, fontSize: 12, opacity: 0.7 }}>
                Timeline (task #{taskId})
              </div>

              {events.length === 0 && !loading && (
                <div style={{ padding: 12, opacity: 0.7, fontSize: 12 }}>
                  No events yet.
                </div>
              )}

              {events.map((e) => (
                <div
                  key={e.id}
                  style={{
                    padding: 12,
                    borderTop: "1px solid rgba(255,255,255,0.08)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                    <div style={{ fontSize: 12, opacity: 0.7 }}>{e.kind}</div>
                    <div style={{ fontSize: 12, opacity: 0.6 }}>
                      {new Date(e.created_at).toLocaleString()}
                    </div>
                  </div>
                  <div style={{ marginTop: 6, fontSize: 13 }}>{e.message}</div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

const btnStyle: React.CSSProperties = {
  border: "1px solid rgba(255,255,255,0.18)",
  background: "transparent",
  color: "inherit",
  padding: "8px 10px",
  borderRadius: 10,
  cursor: "pointer",
};
