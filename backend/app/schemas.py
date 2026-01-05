from pydantic import BaseModel, Field
from typing import Optional, Literal
from datetime import datetime

TaskType = Literal["BILL", "BOOKING", "SHOPPING", "GOVT", "MISC"]
TaskPriority = Literal["P0", "P1", "P2", "P3"]
TaskStatus = Literal[
    "CREATED",
    "TRIAGED",
    "IN_PROGRESS",
    "WAITING_ON_USER",
    "DONE",
    "FAILED",
    "CANCELED",
]

class TaskCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    description: Optional[str] = None
    type: TaskType = "MISC"
    priority: TaskPriority = "P2"

class TaskOut(BaseModel):
    id: int
    title: str
    description: Optional[str]
    type: TaskType
    status: TaskStatus
    priority: TaskPriority
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
