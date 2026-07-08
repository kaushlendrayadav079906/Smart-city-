import urllib.request
import urllib.parse
import json
from fastapi import FastAPI, Depends, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import Optional
from database import SessionLocal
from services.data_init import initialize_app
from services.analytics import get_kpis
from auth import get_current_user
from routers import auth, traffic, air_quality, energy, waste, public_safety

app = FastAPI(
    title="Smart City Dashboard API",
    description="Backend services for Jakarta Smart City monitoring, ML analytics, and alerts.",
    version="1.0.0"
)

# CORS middleware configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://localhost"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Startup routine
@app.on_event("startup")
def on_startup():
    db = SessionLocal()
    try:
        initialize_app(db)
    finally:
        db.close()

# KPI Endpoint
@app.get("/api/kpis")
def get_city_kpis(
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    current_user = Depends(get_current_user)
):
    return get_kpis(start_date, end_date)

# Include Routers
app.include_router(auth.router)
app.include_router(traffic.router)
app.include_router(air_quality.router)
app.include_router(energy.router)
app.include_router(waste.router)
app.include_router(public_safety.router)

@app.get("/city/{city_name}")
def get_city_info(city_name: str):
    try:
        # 1. OpenStreetMap Nominatim for Lat/Long
        encoded_city = urllib.parse.quote(city_name)
        nominatim_url = f"https://nominatim.openstreetmap.org/search?q={encoded_city}&format=json&limit=1"
        
        req = urllib.request.Request(
            nominatim_url,
            headers={'User-Agent': 'SmartCityDashboard/1.0 (contact@smartcity.gov)'}
        )
        
        with urllib.request.urlopen(req, timeout=5) as response:
            data = json.loads(response.read().decode())
            
        if not data:
            raise HTTPException(status_code=404, detail="City information unavailable")
            
        lat = float(data[0]["lat"])
        lon = float(data[0]["lon"])
        display_name = data[0]["display_name"].split(",")[0]
        
        # 2. Open-Meteo for Weather
        meteo_url = f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m"
        with urllib.request.urlopen(meteo_url, timeout=5) as response:
            weather_data = json.loads(response.read().decode())
            
        current = weather_data.get("current", {})
        temp = current.get("temperature_2m", 28)
        humidity = current.get("relative_humidity_2m", 60)
        wind_speed = current.get("wind_speed_10m", 12)
        
        # 3. Simulate Smart City metrics based on location/city name hash
        name_hash = sum(ord(c) for c in city_name)
        
        aqi = int(40 + (name_hash % 160))  # AQI between 40 and 200
        traffic_modes = ["Clear", "Moderate", "High", "Heavy Congestion"]
        traffic = traffic_modes[name_hash % len(traffic_modes)]
        
        energy = int(45 + (name_hash % 50))  # 45 to 95 kWh/capita
        safety_score = int(70 + (name_hash % 28))  # 70% to 98%
        waste_status = "Collected" if name_hash % 2 == 0 else "Pending Collection"
        
        return {
            "city": display_name,
            "latitude": lat,
            "longitude": lon,
            "temperature": temp,
            "humidity": humidity,
            "wind_speed": wind_speed,
            "weather_condition": "Sunny" if temp > 25 else "Cloudy",
            "aqi": aqi,
            "traffic": traffic,
            "energy": energy,
            "safety_score": safety_score,
            "waste_status": waste_status
        }
    except Exception as e:
        raise HTTPException(status_code=404, detail="City information unavailable")

@app.get("/")
def read_root():
    return {"message": "Welcome to Smart City API. Visit /docs for documentation."}
