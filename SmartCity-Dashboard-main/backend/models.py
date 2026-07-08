from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text
from datetime import datetime
from database import Base
from pydantic import BaseModel, EmailStr
from typing import Optional

# ================= SQLAlchemy Models =================

class DBUser(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, nullable=False)  # admin, citizen, analyst
    full_name = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class DBAlert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    type = Column(String, nullable=False)  # traffic, air_quality, safety, energy
    message = Column(Text, nullable=False)
    severity = Column(String, nullable=False)  # Low, Medium, High, Critical
    timestamp = Column(DateTime, default=datetime.utcnow)
    resolved = Column(Boolean, default=False)

class DBReport(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    reporter_name = Column(String, nullable=False)
    issue_type = Column(String, nullable=False)  # Road, Signal, Pollution, Waste, Theft, Other
    description = Column(Text, nullable=False)
    status = Column(String, default="Pending")  # Pending, In Progress, Resolved
    timestamp = Column(DateTime, default=datetime.utcnow)

# ================= Pydantic Schemas =================

class UserBase(BaseModel):
    email: EmailStr
    role: str
    full_name: Optional[str] = None

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
    email: str
    full_name: Optional[str] = None

class TokenData(BaseModel):
    email: Optional[str] = None
    role: Optional[str] = None

class AlertBase(BaseModel):
    title: str
    type: str
    message: str
    severity: str

class AlertCreate(AlertBase):
    pass

class AlertResponse(AlertBase):
    id: int
    timestamp: datetime
    resolved: bool = False

    class Config:
        from_attributes = True

class ReportBase(BaseModel):
    reporter_name: str
    issue_type: str
    description: str

class ReportCreate(ReportBase):
    pass

class ReportResponse(ReportBase):
    id: int
    status: str
    timestamp: datetime

    class Config:
        from_attributes = True
