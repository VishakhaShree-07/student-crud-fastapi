from fastapi import FastAPI

app = FastAPI()

students = []

@app.post("/students")
def create_student(student: dict):
    students.append(student)
    return student


@app.get("/students")
def get_students():
    return students


@app.put("/students/{id}")
def update_student(id: int, student: dict):
    students[id] = student
    return student


@app.delete("/students/{id}")
def delete_student(id: int):
    students.pop(id)
    return {"message": "Deleted Successfully"}