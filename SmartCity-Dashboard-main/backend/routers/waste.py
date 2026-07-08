from fastapi import APIRouter, Depends, Query
from typing import Optional
from services.analytics import load_csv, filter_by_date
from auth import get_current_user

router = APIRouter(prefix="/api/waste", tags=["Waste Management"])

@router.get("")
def get_waste(
    start_date: Optional[str] = Query(None, description="Format: YYYY-MM-DD"),
    end_date: Optional[str] = Query(None, description="Format: YYYY-MM-DD"),
    current_user = Depends(get_current_user)
):
    df = load_csv("waste.csv")
    df_filtered = filter_by_date(df, start_date, end_date, date_col="timestamp")
    
    if df_filtered.empty:
        return []
        
    return df_filtered.to_dict(orient="records")
