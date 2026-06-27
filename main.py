from fastapi import FastAPI, Request, Depends, HTTPException
from fastapi.templating import Jinja2Templates
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

from database import engine, get_db, Base
from models import Student
from schemas import StudentCreate, StudentUpdate, StudentResponse

# Create all tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Student Management System",
    version="1.0.0"
)

templates = Jinja2Templates(directory="templates")

app.mount(
    "/static",
    StaticFiles(directory="static"),
    name="static"
)


# ─── Page Route ───────────────────────────────────────────────

@app.get("/")
async def home(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="index.html",
        context={}
    )


# ─── API Routes ──────────────────────────────────────────────

@app.get("/students", response_model=list[StudentResponse])
def get_students(db: Session = Depends(get_db)):
    """Retrieve all students."""
    return db.query(Student).order_by(Student.id.desc()).all()


@app.post("/students", response_model=StudentResponse, status_code=201)
def create_student(student: StudentCreate, db: Session = Depends(get_db)):
    """Create a new student record."""
    # Check for duplicate email
    existing = db.query(Student).filter(Student.email == student.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="A student with this email already exists.")

    db_student = Student(name=student.name, email=student.email)
    db.add(db_student)
    db.commit()
    db.refresh(db_student)
    return db_student


@app.put("/students/{student_id}", response_model=StudentResponse)
def update_student(student_id: int, student: StudentUpdate, db: Session = Depends(get_db)):
    """Update an existing student by ID."""
    db_student = db.query(Student).filter(Student.id == student_id).first()
    if not db_student:
        raise HTTPException(status_code=404, detail="Student not found.")

    # Check for duplicate email (excluding current student)
    existing = (
        db.query(Student)
        .filter(Student.email == student.email, Student.id != student_id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="Another student with this email already exists.")

    db_student.name = student.name
    db_student.email = student.email
    db.commit()
    db.refresh(db_student)
    return db_student


@app.delete("/students/{student_id}")
def delete_student(student_id: int, db: Session = Depends(get_db)):
    """Delete a student by ID."""
    db_student = db.query(Student).filter(Student.id == student_id).first()
    if not db_student:
        raise HTTPException(status_code=404, detail="Student not found.")

    db.delete(db_student)
    db.commit()
    return {"message": "Student deleted successfully."}