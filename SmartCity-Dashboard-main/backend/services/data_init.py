import os
import json
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from database import engine, Base
from models import DBUser, DBAlert
from auth import get_password_hash
from config import settings

def initialize_app(db: Session):
    # 1. Create DB Tables
    Base.metadata.create_all(bind=engine)

    # 2. Seed Default Users
    seed_users(db)

    # 3. Seed Default Alerts
    seed_alerts(db)

    # 4. Generate CSV Files if missing
    generate_csv_files()

def seed_users(db: Session):
    default_users = [
        {"email": "admin@smartcity.gov", "password": "admin123", "role": "admin", "full_name": "City Administrator"},
        {"email": "citizen@smartcity.gov", "password": "citizen123", "role": "citizen", "full_name": "John Citizen"},
        {"email": "analyst@smartcity.gov", "password": "analyst123", "role": "analyst", "full_name": "Data Analyst"}
    ]

    for user_info in default_users:
        user = db.query(DBUser).filter(DBUser.email == user_info["email"]).first()
        if not user:
            db_user = DBUser(
                email=user_info["email"],
                hashed_password=get_password_hash(user_info["password"]),
                role=user_info["role"],
                full_name=user_info["full_name"]
            )
            db.add(db_user)
    db.commit()

def seed_alerts(db: Session):
    # Seed some default active alerts if empty
    if db.query(DBAlert).count() == 0:
        alerts = [
            DBAlert(title="Heavy Congestion on Sudirman", type="traffic", message="Traffic congestion detected on Jl. Sudirman - Bundaran HI. Expect delays.", severity="High", timestamp=datetime.utcnow() - timedelta(minutes=15)),
            DBAlert(title="Unhealthy Air Quality Index", type="air_quality", message="AQI rising in Industrial Sector. Citizens with respiratory issues advised to wear masks.", severity="Medium", timestamp=datetime.utcnow() - timedelta(hours=1)),
            DBAlert(title="Grid Voltage Anomaly", type="energy", message="Voltage fluctuations detected in Residential Zone B. Engineering team dispatched.", severity="Low", timestamp=datetime.utcnow() - timedelta(minutes=45))
        ]
        db.add_all(alerts)
        db.commit()

def generate_csv_files():
    data_dir = settings.RAW_DATA_DIR
    os.makedirs(data_dir, exist_ok=True)

    # Load sensor locations if available for lat/long matching
    sensor_loc_path = os.path.join(data_dir, "sensor_locations.json")
    sensors = []
    if os.path.exists(sensor_loc_path):
        try:
            with open(sensor_loc_path, "r", encoding="utf-8") as f:
                sensor_data = json.load(f)
                sensors = sensor_data.get("sensors", [])
        except Exception as e:
            print(f"Error loading sensor locations: {e}")

    # Generate a list of locations with coordinates
    if sensors:
        locations = [{"id": s["sensor_id"], "name": s["location_name"], "lat": s["coordinates"]["latitude"], "lng": s["coordinates"]["longitude"], "district": s.get("district", "Central")} for s in sensors]
    else:
        locations = [
            {"id": "SEN-001", "name": "Jl. Sudirman - Bundaran HI", "lat": -6.337762, "lng": 106.853379, "district": "Menteng"},
            {"id": "SEN-002", "name": "Jl. Thamrin - Monas", "lat": -6.140999, "lng": 106.792419, "district": "Gambir"},
            {"id": "SEN-003", "name": "Kuningan HR Rasuna Said", "lat": -6.223594, "lng": 106.829023, "district": "Setiabudi"},
            {"id": "SEN-004", "name": "Gatot Subroto Highway", "lat": -6.239634, "lng": 106.812294, "district": "Mampang Prapatan"},
            {"id": "SEN-005", "name": "S Parman Central Park", "lat": -6.177242, "lng": 106.790938, "district": "Grogol Petamburan"}
        ]

    # Generate traffic.csv (Aggregated latest or realistic series)
    traffic_path = os.path.join(data_dir, "traffic.csv")
    if not os.path.exists(traffic_path):
        print("Generating traffic.csv...")
        rows = []
        base_date = datetime.now() - timedelta(days=7)
        for i in range(168):  # 7 days * 24 hours
            timestamp = base_date + timedelta(hours=i)
            for loc in locations[:10]:  # Use top 10 locations to keep file size reasonable
                hour = timestamp.hour
                # Add seasonality
                rush_hour_coeff = 2.5 if (7 <= hour <= 9 or 17 <= hour <= 19) else 1.0
                weekend_coeff = 0.6 if timestamp.weekday() >= 5 else 1.0
                
                vehicle_count = int(np.random.randint(100, 800) * rush_hour_coeff * weekend_coeff)
                speed = max(10, min(80, int(60 - (vehicle_count / 15) + np.random.normal(0, 5))))
                occupancy = min(100.0, float(vehicle_count / 10 + np.random.uniform(0, 10)))
                congestion_index = min(100.0, float((vehicle_count / 1000) * 100))
                
                rows.append({
                    "timestamp": timestamp.strftime("%Y-%m-%d %H:%M:%S"),
                    "sensor_id": loc["id"],
                    "location_name": loc["name"],
                    "latitude": loc["lat"],
                    "longitude": loc["lng"],
                    "vehicle_count": vehicle_count,
                    "average_speed_kmh": speed,
                    "occupancy_rate": round(occupancy, 2),
                    "congestion_index": round(congestion_index, 2),
                    "anomaly": 1 if (congestion_index > 85 and np.random.rand() > 0.8) else 0
                })
        pd.DataFrame(rows).to_csv(traffic_path, index=False)

    # Generate air_quality.csv
    aqi_path = os.path.join(data_dir, "air_quality.csv")
    if not os.path.exists(aqi_path):
        print("Generating air_quality.csv...")
        rows = []
        base_date = datetime.now() - timedelta(days=7)
        for i in range(168):
            timestamp = base_date + timedelta(hours=i)
            for loc in locations[:5]:
                hour = timestamp.hour
                traffic_coeff = 1.4 if (7 <= hour <= 9 or 17 <= hour <= 20) else 1.0
                
                pm25 = max(5, int(np.random.randint(15, 90) * traffic_coeff))
                pm10 = max(10, int(pm25 * 1.5 + np.random.randint(0, 20)))
                no2 = round(max(5.0, pm25 * 0.4 + np.random.uniform(0, 10)), 2)
                o3 = round(max(10.0, 50 - pm25 * 0.2 + np.random.uniform(0, 15)), 2)
                co = round(max(0.1, pm25 * 0.015 + np.random.uniform(0, 0.5)), 2)
                
                # Calculate simple AQI
                aqi = int(pm25 * 1.6 + np.random.randint(-10, 10))
                aqi = max(15, min(300, aqi))
                
                rows.append({
                    "timestamp": timestamp.strftime("%Y-%m-%d %H:%M:%S"),
                    "location_name": loc["name"],
                    "latitude": loc["lat"],
                    "longitude": loc["lng"],
                    "aqi": aqi,
                    "pm2_5": pm25,
                    "pm10": pm10,
                    "no2": no2,
                    "o3": o3,
                    "co": co,
                    "anomaly": 1 if (aqi > 150 and np.random.rand() > 0.85) else 0
                })
        pd.DataFrame(rows).to_csv(aqi_path, index=False)

    # Generate energy.csv
    energy_path = os.path.join(data_dir, "energy.csv")
    if not os.path.exists(energy_path):
        print("Generating energy.csv...")
        rows = []
        base_date = datetime.now() - timedelta(days=7)
        zones = ["Residential Zone A", "Residential Zone B", "Commercial Sector", "Industrial Zone", "Government District"]
        zone_coords = [
            {"lat": -6.1824, "lng": 106.8294},
            {"lat": -6.2146, "lng": 106.8451},
            {"lat": -6.2235, "lng": 106.8290},
            {"lat": -6.3377, "lng": 106.8533},
            {"lat": -6.1410, "lng": 106.7924}
        ]
        for i in range(168):
            timestamp = base_date + timedelta(hours=i)
            hour = timestamp.hour
            for idx, zone in enumerate(zones):
                coords = zone_coords[idx]
                # Solar availability during day, grid demand peaks in evening
                temp = 25 + 6 * np.sin((hour - 6) * np.pi / 12) + np.random.uniform(-1, 1)
                
                # Demand base based on type
                if "Industrial" in zone:
                    base_demand = 800  # High constant load
                    hour_mult = 1.2 if (8 <= hour <= 18) else 0.8
                elif "Commercial" in zone:
                    base_demand = 500
                    hour_mult = 1.8 if (9 <= hour <= 21) else 0.4
                else:  # Residential / Govt
                    base_demand = 300
                    hour_mult = 1.6 if (18 <= hour <= 23) else 0.7
                
                grid_demand = base_demand * hour_mult + (temp - 25) * 15 + np.random.uniform(-20, 20)
                grid_demand = round(max(50.0, grid_demand), 2)
                
                renewable_generation = 0.0
                if 6 <= hour <= 18:
                    renewable_generation = round(150 * np.sin((hour - 6) * np.pi / 12) + np.random.uniform(0, 10), 2)
                
                utilization_rate = round(min(100.0, (grid_demand / (base_demand * 2.0)) * 100), 2)
                
                rows.append({
                    "timestamp": timestamp.strftime("%Y-%m-%d %H:%M:%S"),
                    "zone_name": zone,
                    "latitude": coords["lat"],
                    "longitude": coords["lng"],
                    "consumption_kwh": grid_demand,
                    "renewable_generation_kwh": renewable_generation,
                    "voltage_v": round(220 + np.random.normal(0, 3), 1),
                    "utilization_rate": utilization_rate,
                    "anomaly": 1 if (grid_demand > base_demand * 1.9 and np.random.rand() > 0.8) else 0
                })
        pd.DataFrame(rows).to_csv(energy_path, index=False)

    # Generate waste.csv
    waste_path = os.path.join(data_dir, "waste.csv")
    if not os.path.exists(waste_path):
        print("Generating waste.csv...")
        rows = []
        base_date = datetime.now() - timedelta(days=7)
        zones = ["North District", "South District", "East District", "West District", "Central District"]
        zone_coords = [
            {"lat": -6.1214, "lng": 106.7794},
            {"lat": -6.3012, "lng": 106.8251},
            {"lat": -6.2115, "lng": 106.9010},
            {"lat": -6.1555, "lng": 106.7111},
            {"lat": -6.1824, "lng": 106.8294}
        ]
        for i in range(7):  # Daily records for 7 days
            timestamp = base_date + timedelta(days=i)
            for idx, zone in enumerate(zones):
                coords = zone_coords[idx]
                capacity_tons = 150.0
                collected = round(90.0 + np.random.uniform(10, 45), 2)
                uncollected = round(np.random.uniform(2, 12), 2)
                efficiency = round((collected / (collected + uncollected)) * 100, 2)
                fill_level = round((collected / capacity_tons) * 100, 2)
                
                rows.append({
                    "timestamp": timestamp.strftime("%Y-%m-%d"),
                    "zone_name": zone,
                    "latitude": coords["lat"],
                    "longitude": coords["lng"],
                    "collected_tons": collected,
                    "uncollected_tons": uncollected,
                    "capacity_tons": capacity_tons,
                    "fill_level_percent": fill_level,
                    "collection_efficiency": efficiency,
                    "anomaly": 1 if (fill_level > 92 and np.random.rand() > 0.7) else 0
                })
        pd.DataFrame(rows).to_csv(waste_path, index=False)

    # Generate public_safety.csv
    safety_path = os.path.join(data_dir, "public_safety.csv")
    if not os.path.exists(safety_path):
        print("Generating public_safety.csv...")
        rows = []
        base_date = datetime.now() - timedelta(days=7)
        incidents = ["Theft", "Assault", "Traffic Accident", "Burglary", "Fire", "Vandalism"]
        for i in range(100):  # 100 historical incident reports
            timestamp = base_date + timedelta(minutes=int(np.random.randint(0, 10080)))
            lat = -6.2088 + np.random.normal(0, 0.05)
            lng = 106.8456 + np.random.normal(0, 0.05)
            
            rows.append({
                "timestamp": timestamp.strftime("%Y-%m-%d %H:%M:%S"),
                "incident_id": f"INC-{i:03d}",
                "incident_type": np.random.choice(incidents),
                "severity": np.random.choice(["Low", "Medium", "High"], p=[0.5, 0.35, 0.15]),
                "latitude": round(lat, 6),
                "longitude": round(lng, 6),
                "response_time_minutes": int(np.random.randint(5, 30)),
                "status": np.random.choice(["Resolved", "In Progress", "Pending"], p=[0.7, 0.2, 0.1])
            })
        # Sort by timestamp
        df = pd.DataFrame(rows)
        df.sort_values(by="timestamp", inplace=True)
        df.to_csv(safety_path, index=False)
        print("CSV data generation complete.")
