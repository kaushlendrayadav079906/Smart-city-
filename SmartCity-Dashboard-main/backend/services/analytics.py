import os
import pandas as pd
from datetime import datetime
from config import settings

def load_csv(filename: str) -> pd.DataFrame:
    file_path = os.path.join(settings.RAW_DATA_DIR, filename)
    if not os.path.exists(file_path):
        return pd.DataFrame()
    return pd.read_csv(file_path)

def filter_by_date(df: pd.DataFrame, start_date: str = None, end_date: str = None, date_col: str = "timestamp") -> pd.DataFrame:
    if df.empty or (not start_date and not end_date):
        return df

    # Convert date column to datetime
    df_copy = df.copy()
    df_copy[date_col] = pd.to_datetime(df_copy[date_col])

    if start_date:
        try:
            start_dt = pd.to_datetime(start_date)
            df_copy = df_copy[df_copy[date_col] >= start_dt]
        except Exception:
            pass

    if end_date:
        try:
            end_dt = pd.to_datetime(end_date)
            df_copy = df_copy[df_copy[date_col] <= end_dt]
        except Exception:
            pass
            
    return df_copy

def get_kpis(start_date: str = None, end_date: str = None):
    # 1. Traffic Index
    traffic_df = load_csv("traffic.csv")
    traffic_filtered = filter_by_date(traffic_df, start_date, end_date)
    traffic_index = 0.0
    if not traffic_filtered.empty:
        traffic_index = round(float(traffic_filtered["congestion_index"].mean()), 1)

    # 2. Average AQI
    aqi_df = load_csv("air_quality.csv")
    aqi_filtered = filter_by_date(aqi_df, start_date, end_date)
    avg_aqi = 0.0
    if not aqi_filtered.empty:
        avg_aqi = round(float(aqi_filtered["aqi"].mean()), 1)

    # 3. Energy Utilization
    energy_df = load_csv("energy.csv")
    energy_filtered = filter_by_date(energy_df, start_date, end_date)
    energy_util = 0.0
    energy_consumption_gw = 0.0
    if not energy_filtered.empty:
        energy_util = round(float(energy_filtered["utilization_rate"].mean()), 1)
        # Sum of latest consumption for all zones
        latest_timestamp = energy_filtered["timestamp"].max()
        latest_energy = energy_filtered[energy_filtered["timestamp"] == latest_timestamp]
        # kwh to gw
        energy_consumption_gw = round(float(latest_energy["consumption_kwh"].sum() / 1000000.0), 3)

    # 4. Waste Collection Efficiency
    waste_df = load_csv("waste.csv")
    # Date column is 'timestamp' in format YYYY-MM-DD
    waste_filtered = filter_by_date(waste_df, start_date, end_date, date_col="timestamp")
    waste_efficiency = 0.0
    if not waste_filtered.empty:
        waste_efficiency = round(float(waste_filtered["collection_efficiency"].mean()), 1)

    # 5. Public Safety Score
    safety_df = load_csv("public_safety.csv")
    safety_filtered = filter_by_date(safety_df, start_date, end_date)
    safety_score = 100.0
    active_incidents = 0
    if not safety_filtered.empty:
        total_incidents = len(safety_filtered)
        active_incidents = len(safety_filtered[safety_filtered["status"] != "Resolved"])
        avg_response = safety_filtered["response_time_minutes"].mean()
        
        # Simple deduction formula: start at 100, deduct based on response times and active incidents
        deduction = (active_incidents * 2.5) + (avg_response * 0.8)
        safety_score = round(max(10.0, min(100.0, 100.0 - deduction)), 1)

    return {
        "traffic_congestion_index": traffic_index,
        "average_aqi": avg_aqi,
        "energy_utilization_rate": energy_util,
        "energy_consumption_gw": energy_consumption_gw,
        "waste_collection_efficiency": waste_efficiency,
        "public_safety_score": safety_score,
        "active_safety_incidents": active_incidents
    }
