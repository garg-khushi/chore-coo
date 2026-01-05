import { apiGet, apiPost } from "./client";
import type { Task, TaskEvent, TaskStatus, TaskType, TaskPriority } from "../types/task";

export type ListTasksParams = {
  status?: TaskStatus;
  type?: TaskType;
  priority?: TaskPriority;
  q?: string;
  limit?: number;
  offset?: number;
};

export async function listTasks(params: ListTasksParams = {}): Promise<Task[]> {
  const qs = new URLSearchParams();
  if (params.status) qs.set("status", params.status);
  if (params.type) qs.set("type", params.type);
  if (params.priority) qs.set("priority", params.priority);
  if (params.q) qs.set("q", params.q);
  if (typeof params.limit === "number") qs.set("limit", String(params.limit));
  if (typeof params.offset === "number") qs.set("offset", String(params.offset));

  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiGet<Task[]>(`/tasks${suffix}`);
}

export async function getTaskEvents(taskId: number): Promise<TaskEvent[]> {
  return apiGet<TaskEvent[]>(`/tasks/${taskId}/events`);
}

export async function transitionTask(taskId: number, status: TaskStatus, note?: string): Promise<Task> {
  return apiPost<Task>(`/tasks/${taskId}/transition`, { status, note });
}
