from pydantic import BaseModel, EmailStr


class StudentCreate(BaseModel):
    name: str
    email: str


class StudentUpdate(BaseModel):
    name: str
    email: str


class StudentResponse(StudentCreate):
    id: int

    class Config:
        from_attributes = True