from fastapi import APIRouter, Depends, Query
from typing import Optional
from services.analytics import load_csv, filter_by_date
from services.ml_models import get_aqi_forecast, get_anomalies
from auth import get_current_user

router = APIRouter(prefix="/api/air-quality", tags=["Air Quality"])

@router.get("")
def get_air_quality(
    start_date: Optional[str] = Query(None, description="Format: YYYY-MM-DD HH:MM:SS"),
    end_date: Optional[str] = Query(None, description="Format: YYYY-MM-DD HH:MM:SS"),
    current_user = Depends(get_current_user)
):
    df = load_csv("air_quality.csv")
    df_filtered = filter_by_date(df, start_date, end_date)
    
    if df_filtered.empty:
        return []
        
    return df_filtered.tail(500).to_dict(orient="records")

@router.get("/forecast")
def get_aqi_predictions(current_user = Depends(get_current_user)):
    return get_aqi_forecast()

@router.get("/anomalies")
def get_aqi_anomalies(current_user = Depends(get_current_user)):
    anom = get_anomalies()
    return anom["air_quality"]
