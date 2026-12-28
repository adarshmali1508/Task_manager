from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select, delete
from sqlalchemy.orm import Session

from auth import get_db, current_user
from models import User, Project, Task

router = APIRouter(prefix="/projects", tags=["projects"])

class ProjectData(BaseModel):
    title: str
    description: str = ""

def find_project(project_id: int,
                 db: Session = Depends(get_db),
                 user: User = Depends(current_user)):
    project = db.get(Project, project_id)
    if not project or project.owner_id != user.id:
        raise HTTPException(404, "Project not found")
    return project

@router.post("")
def create_project(data: ProjectData,
                   db: Session = Depends(get_db),
                   user: User = Depends(current_user)):
    project = Project(title=data.title, description=data.description,
                      owner_id=user.id)
    db.add(project)
    db.commit()
    db.refresh(project)
    return project

@router.get("")
def list_projects(db: Session = Depends(get_db),
                  user: User = Depends(current_user)):
    return db.scalars(select(Project).where(Project.owner_id == user.id)).all()

@router.get("/{project_id}")
def view_project(project: Project = Depends(find_project)):
    return project

@router.put("/{project_id}")
def edit_project(data: ProjectData,
                 project: Project = Depends(find_project),
                 db: Session = Depends(get_db)):
    project.title = data.title
    project.description = data.description
    db.commit()
    db.refresh(project)
    return project

@router.delete("/{project_id}")
def delete_project(project: Project = Depends(find_project),
                   db: Session = Depends(get_db)):
    db.execute(delete(Task).where(Task.project_id == project.id))
    db.delete(project)
    db.commit()
    return {"message": "Project deleted"}
