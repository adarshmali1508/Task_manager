from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from auth import get_db, current_user
from models import User, Project, Task
from projects import find_project

router = APIRouter(tags=["tasks"])

class TaskData(BaseModel):
    title: str
    description: str = ""
    status: Literal["To Do", "In Progress", "In Review", "Done"] = "To Do"
    priority: Literal["Low", "Medium", "High"] = "Medium"
    due_date: date | None = None
    assignee_id: int | None = None

def check_assignee(assignee_id, db):
    if assignee_id is not None and not db.get(User, assignee_id):
        raise HTTPException(400, "Assignee not found")

def find_task(task_id: int,
              db: Session = Depends(get_db),
              user: User = Depends(current_user)):
    task = db.get(Task, task_id)
    if not task or db.get(Project, task.project_id).owner_id != user.id:
        raise HTTPException(404, "Task not found")
    return task

@router.post("/projects/{project_id}/tasks")
def create_task(data: TaskData,
                project: Project = Depends(find_project),
                db: Session = Depends(get_db)):
    check_assignee(data.assignee_id, db)
    task = Task(**data.model_dump(), project_id=project.id)
    db.add(task)
    db.commit()
    db.refresh(task)
    return task

@router.get("/projects/{project_id}/tasks")
def list_tasks(project: Project = Depends(find_project),
               db: Session = Depends(get_db)):
    return db.scalars(select(Task).where(Task.project_id == project.id)).all()

@router.put("/tasks/{task_id}")
def edit_task(data: TaskData,
              task: Task = Depends(find_task),
              db: Session = Depends(get_db)):
    check_assignee(data.assignee_id, db)
    for field, value in data.model_dump().items():
        setattr(task, field, value)
    db.commit()
    db.refresh(task)
    return task

@router.delete("/tasks/{task_id}")
def delete_task(task: Task = Depends(find_task),
                db: Session = Depends(get_db)):
    db.delete(task)
    db.commit()
    return {"message": "Task deleted"}

@router.get("/dashboard")
def dashboard(db: Session = Depends(get_db),
              user: User = Depends(current_user)):
    tasks = db.scalars(
        select(Task).join(Project, Task.project_id == Project.id)
        .where(Project.owner_id == user.id)
    ).all()
    done = [t for t in tasks if t.status == "Done"]
    overdue = [t for t in tasks
               if t.status != "Done" and t.due_date and t.due_date < date.today()]
    return {"total": len(tasks), "completed": len(done),
            "pending": len(tasks) - len(done), "overdue": len(overdue)}
