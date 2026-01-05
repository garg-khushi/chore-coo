from fastapi import FastAPI, Depends, HTTPException, Query, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import or_
from pydantic import BaseModel
from typing import Literal

from app.db import get_db
from app import models
from app.schemas import TaskCreate, TaskOut
from app.realtime import broadcaster

app = FastAPI(title="Chore COO API")

# ---- CORS (frontend access) ----
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# --------------------------------


@app.get("/health")
def health():
    return {"ok": True}


@app.websocket("/ws/tasks")
async def ws_tasks(ws: WebSocket):
    await broadcaster.connect(ws)
    try:
        while True:
            await ws.receive_text()
    except Exception:
        await broadcaster.disconnect(ws)


@app.post("/tasks", response_model=TaskOut)
async def create_task(payload: TaskCreate, db: Session = Depends(get_db)):
    task = models.Task(
        title=payload.title,
        description=payload.description,
        type=models.TaskType(payload.type),
        priority=models.TaskPriority(payload.priority),
        status=models.TaskStatus.CREATED,
    )
    db.add(task)
    db.flush()

    db.add(
        models.TaskEvent(
            task_id=task.id,
            kind="CREATED",
            message=f"Task created: {task.title}",
        )
    )

    db.commit()
    db.refresh(task)

    await broadcaster.broadcast(
        {
            "event": "TASK_CREATED",
            "task_id": task.id,
            "status": task.status.value,
            "type": task.type.value,
            "priority": task.priority.value,
            "title": task.title,
        }
    )

    return task


@app.get("/tasks", response_model=list[TaskOut])
def list_tasks(
    db: Session = Depends(get_db),
    status: str | None = None,
    type: str | None = None,
    priority: str | None = None,
    q: str | None = None,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
):
    query = db.query(models.Task)

    if status:
        query = query.filter(models.Task.status == models.TaskStatus(status))
    if type:
        query = query.filter(models.Task.type == models.TaskType(type))
    if priority:
        query = query.filter(models.Task.priority == models.TaskPriority(priority))
    if q:
        like = f"%{q}%"
        query = query.filter(or_(models.Task.title.ilike(like), models.Task.description.ilike(like)))

    return (
        query.order_by(models.Task.created_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )


@app.get("/tasks/{task_id}/events")
def get_task_events(task_id: int, db: Session = Depends(get_db)):
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    events = (
        db.query(models.TaskEvent)
        .filter(models.TaskEvent.task_id == task_id)
        .order_by(models.TaskEvent.created_at.asc())
        .all()
    )
    return [
        {
            "id": e.id,
            "task_id": e.task_id,
            "kind": e.kind,
            "message": e.message,
            "created_at": e.created_at.isoformat(),
        }
        for e in events
    ]


class TransitionIn(BaseModel):
    status: Literal[
        "CREATED",
        "TRIAGED",
        "IN_PROGRESS",
        "WAITING_ON_USER",
        "DONE",
        "FAILED",
        "CANCELED",
    ]
    note: str | None = None


@app.post("/tasks/{task_id}/transition", response_model=TaskOut)
async def transition_task(task_id: int, payload: TransitionIn, db: Session = Depends(get_db)):
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    old = task.status.value
    new = payload.status

    task.status = models.TaskStatus(new)
    db.add(
        models.TaskEvent(
            task_id=task.id,
            kind="STATUS_CHANGED",
            message=f"{old} → {new}" + (f" | {payload.note}" if payload.note else ""),
        )
    )

    db.commit()
    db.refresh(task)

    await broadcaster.broadcast(
        {
            "event": "TASK_STATUS_CHANGED",
            "task_id": task.id,
            "old_status": old,
            "new_status": new,
        }
    )

    return task
