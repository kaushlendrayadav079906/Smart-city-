from fastapi import APIRouter, Depends, Query, HTTPException, status
from typing import Optional, List
from sqlalchemy.orm import Session
from services.analytics import load_csv, filter_by_date
from database import get_db
from models import DBReport, DBAlert, ReportCreate, ReportResponse, AlertCreate, AlertResponse, DBUser
from auth import get_current_user, RoleChecker

router = APIRouter(prefix="/api/public-safety", tags=["Public Safety"])

@router.get("")
def get_public_safety_stats(
    start_date: Optional[str] = Query(None, description="Format: YYYY-MM-DD HH:MM:SS"),
    end_date: Optional[str] = Query(None, description="Format: YYYY-MM-DD HH:MM:SS"),
    current_user = Depends(get_current_user)
):
    df = load_csv("public_safety.csv")
    df_filtered = filter_by_date(df, start_date, end_date)
    
    if df_filtered.empty:
        return []
        
    return df_filtered.to_dict(orient="records")

# Citizen Reports Endpoints
@router.get("/reports", response_model=List[ReportResponse])
def get_citizen_reports(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    return db.query(DBReport).order_by(DBReport.timestamp.desc()).all()

@router.post("/reports", response_model=ReportResponse, status_code=status.HTTP_201_CREATED)
def create_citizen_report(
    report_in: ReportCreate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    new_report = DBReport(
        reporter_name=report_in.reporter_name,
        issue_type=report_in.issue_type,
        description=report_in.description
    )
    db.add(new_report)
    db.commit()
    db.refresh(new_report)
    return new_report

# Alerts Endpoints
@router.get("/alerts", response_model=List[AlertResponse])
def get_active_alerts(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    return db.query(DBAlert).order_by(DBAlert.timestamp.desc()).all()

@router.post("/alerts", response_model=AlertResponse, status_code=status.HTTP_201_CREATED)
def create_alert(
    alert_in: AlertCreate,
    db: Session = Depends(get_db),
    current_user: DBUser = Depends(RoleChecker(["admin", "analyst"]))
):
    new_alert = DBAlert(
        title=alert_in.title,
        type=alert_in.type,
        message=alert_in.message,
        severity=alert_in.severity
    )
    db.add(new_alert)
    db.commit()
    db.refresh(new_alert)
    return new_alert
