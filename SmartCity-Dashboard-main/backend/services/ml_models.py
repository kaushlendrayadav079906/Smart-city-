import os
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import IsolationForest
from config import settings

def load_csv(filename: str) -> pd.DataFrame:
    file_path = os.path.join(settings.RAW_DATA_DIR, filename)
    if not os.path.exists(file_path):
        return pd.DataFrame()
    return pd.read_csv(file_path)

def get_forecast(df: pd.DataFrame, target_col: str, time_col: str = "timestamp") -> list:
    if df.empty:
        return []

    # Sort and ensure datetime
    df_sorted = df.copy()
    df_sorted[time_col] = pd.to_datetime(df_sorted[time_col])
    df_sorted = df_sorted.sort_values(by=time_col)

    # Aggregate by hour/time to get a clean historical series
    series = df_sorted.groupby(time_col)[target_col].mean().reset_index()

    if len(series) < 24:
        # Not enough data, return mock extension
        last_val = series[target_col].iloc[-1] if not series.empty else 50
        forecast = [round(last_val + np.random.normal(0, 5), 2) for _ in range(24)]
        return forecast

    # Create lag features (e.g. past 24 hours to predict next)
    series['hour'] = series[time_col].dt.hour
    series['dayofweek'] = series[time_col].dt.dayofweek
    
    # Train a simple Linear Regression model on time features
    X = series[['hour', 'dayofweek']].values
    y = series[target_col].values

    model = LinearRegression()
    model.fit(X, y)

    # Project the next 24 hours
    last_time = series[time_col].iloc[-1]
    forecast_results = []
    
    for i in range(1, 25):
        next_time = last_time + timedelta(hours=i)
        pred_x = np.array([[next_time.hour, next_time.weekday()]])
        pred_y = float(model.predict(pred_x)[0])
        # Add a tiny bit of random noise for realism
        pred_y_noise = round(max(0, pred_y + np.random.normal(0, 2)), 2)
        forecast_results.append({
            "timestamp": next_time.strftime("%Y-%m-%d %H:%M:%S"),
            "value": pred_y_noise
        })

    return forecast_results

def detect_anomalies_for_dataset(df: pd.DataFrame, value_cols: list) -> pd.DataFrame:
    if df.empty or len(df) < 10:
        return df

    # Fill NaN
    df_clean = df.copy()
    df_clean = df_clean.fillna(0)

    # Extract features for isolation forest
    X = df_clean[value_cols].values

    # Fit Isolation Forest
    iso = IsolationForest(contamination=0.05, random_state=42)
    preds = iso.fit_predict(X)

    # -1 represents an anomaly in Isolation Forest
    df_clean["is_anomaly"] = np.where(preds == -1, 1, 0)
    return df_clean

def get_traffic_forecast():
    df = load_csv("traffic.csv")
    return get_forecast(df, "congestion_index")

def get_aqi_forecast():
    df = load_csv("air_quality.csv")
    return get_forecast(df, "aqi")

def get_energy_forecast():
    df = load_csv("energy.csv")
    return get_forecast(df, "consumption_kwh")

def get_anomalies():
    # Detect anomalies in Traffic
    traffic_df = load_csv("traffic.csv")
    traffic_anom = detect_anomalies_for_dataset(traffic_df, ["vehicle_count", "average_speed_kmh", "congestion_index"])
    traffic_list = traffic_anom[traffic_anom["is_anomaly"] == 1].tail(10).to_dict(orient="records") if not traffic_anom.empty else []

    # Detect anomalies in AQI
    aqi_df = load_csv("air_quality.csv")
    aqi_anom = detect_anomalies_for_dataset(aqi_df, ["aqi", "pm2_5", "pm10"])
    aqi_list = aqi_anom[aqi_anom["is_anomaly"] == 1].tail(10).to_dict(orient="records") if not aqi_anom.empty else []

    # Detect anomalies in Energy
    energy_df = load_csv("energy.csv")
    energy_anom = detect_anomalies_for_dataset(energy_df, ["consumption_kwh", "renewable_generation_kwh", "voltage_v"])
    energy_list = energy_anom[energy_anom["is_anomaly"] == 1].tail(10).to_dict(orient="records") if not energy_anom.empty else []

    return {
        "traffic": traffic_list,
        "air_quality": aqi_list,
        "energy": energy_list
    }
