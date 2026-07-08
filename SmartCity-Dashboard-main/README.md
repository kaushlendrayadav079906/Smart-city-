# Smart City Dashboard

A collaborative, production-ready Full-Stack Smart City Dashboard application designed to monitor and manage city services in real-time, compute key performance indicators, make machine learning predictions, and report emergency incidents.

---

## 🏗️ Architecture & Features

This project consists of a high-performance **FastAPI** backend coupled with a modern **React + Vite** frontend.

### Key Features Implemented:
1. **JWT & Password Security**: Safe password storage using `bcrypt` and stateless session validation via HS256 JWT tokens.
2. **Role-Based Access Control (RBAC)**: Custom dependencies and route guards restrict access to Citizen and Admin portals based on user permissions (`admin`, `analyst`, `citizen`).
3. **Automated Setup & CSV Aggregation**: The backend checks for and structures SQLite tables while automatically processing large-scale raw sensor telemetry (`traffic_sensor_data.csv` and `weather_conditions.csv`) into clean, optimized analytical files on startup.
4. **Interactive Mapping**: Leaflet.js maps plot city zones, traffic density circles, and live citizen-reported safety alerts with status-based markers.
5. **Real-time KPI Analytics**: Live computation of:
   - **Traffic Congestion Index**
   - **Average Air Quality Index (AQI)**
   - **Grid Power Demand vs Renewable Solar Contribution**
   - **Waste Collection Fill & Efficiency Levels**
   - **Public Safety Scores**
6. **Machine Learning Integrations**:
   - **Forecasting**: Simple Linear Regression forecasting for traffic, AQI, and energy load over the next 24 hours.
   - **Anomaly Detection**: An Isolation Forest model identifies anomalous sensor spikes and grid voltage discrepancies.
7. **Production DevOps**: Complete containerization with multi-stage Dockerfiles and `docker-compose` support, alongside GitHub Actions CI/CD validation.

---

## 🛠️ Tech Stack

### Frontend:
- **Core Framework**: React.js 19 + Vite
- **Routing**: React Router v7
- **Styling**: Tailwind CSS v4
- **Charts**: Chart.js / `react-chartjs-2`
- **Maps**: Leaflet.js
- **API Client**: Axios (configured with auto-token request interceptors and auto-logout session timeout responders)

### Backend:
- **Core Framework**: FastAPI (Python)
- **Data Engineering**: Pandas & NumPy
- **Machine Learning**: Scikit-Learn (Linear Regression & Isolation Forest)
- **Authentication**: PyJWT & Passlib (bcrypt)
- **Database**: SQLite (SQLAlchemy ORM)
- **Server**: Uvicorn

---

## 📁 Project Structure

```text
SmartCity-Dashboard-main/
 ├── .github/workflows/ci-cd.yml    # GitHub CI/CD action pipeline
 ├── backend/
 │    ├── routers/                  # API endpoints
 │    │    ├── auth.py              # User logins, registrations, profile
 │    │    ├── traffic.py           # Traffic indices and predictions
 │    │    ├── air_quality.py       # AQI trends and forecasts
 │    │    ├── energy.py            # Power grid consumption & renewable gen
 │    │    ├── waste.py             # Bin fill & collection efficiency
 │    │    └── public_safety.py     # Active alerts & incident reporting
 │    ├── services/                 # Business logic & algorithms
 │    │    ├── analytics.py         # Dynamic KPI computation
 │    │    ├── data_init.py         # DB migration, user seeding, raw CSV parser
 │    │    └── ml_models.py         # Scikit-learn forecasting & anomaly isolation
 │    ├── .env                      # Environment config variables
 │    ├── auth.py                   # Cryptographic password/JWT validation
 │    ├── config.py                 # Pydantic configuration loader
 │    ├── database.py               # SQLite connection pool
 │    ├── Dockerfile                # Backend container script
 │    ├── main.py                   # App entrypoint, CORS & route registration
 │    └── requirements.txt          # Python packages list
 ├── public/Data/                   # Directory containing datasets (raw & aggregated)
 ├── src/                           # Frontend React application source
 │    ├── pages/
 │    │    ├── AdminDashboard.jsx   # Interactive management panel
 │    │    ├── AdminSidebar.jsx     # Side nav wrapping the Admin Dashboard
 │    │    ├── CitizenDashboard.jsx # Connected interactive Citizen portal
 │    │    ├── CitizenSidebar.jsx   # Side nav wrapping the Citizen Dashboard
 │    │    └── Login.jsx            # Redesigned premium login page
 │    ├── services/api.js           # Shared Axios client configuration
 │    ├── App.jsx                   # React Router with Route Guarding / RBAC
 │    └── index.css                 # Global stylesheets
 ├── Dockerfile                     # Frontend multi-stage Nginx container script
 ├── docker-compose.yml             # Orchestrates the complete stack
 └── index.html                     # Main HTML, pre-linked with Leaflet CSS CDNs
```

---

## 🚀 Installation & Setup

### Method 1: Local Development Servers

#### Step 1: Start Backend Server
Ensure Python 3.10+ is installed on your system. Navigate to the `backend` directory and run:
```bash
pip install -r requirements.txt
uvicorn main:app --reload
```
- The backend will start at [http://localhost:8000](http://localhost:8000).
- Detailed Interactive API documentation is available at [http://localhost:8000/docs](http://localhost:8000/docs).

#### Step 2: Start React Frontend
Navigate to the root directory (`SmartCity-Dashboard-main`) and run:
```bash
npm install
npm run dev
```
- The frontend will open at [http://localhost:5173](http://localhost:5173).

---

### Method 2: Docker Compose (Recommended)
Run the entire production stack (Frontend Nginx + Backend FastAPI) in isolated containers:
```bash
docker-compose up --build
```
- **Frontend App**: Accessible at [http://localhost](http://localhost) (port 80).
- **Backend Swagger APIs**: Accessible at [http://localhost:8000/docs](http://localhost:8000/docs).

---

## 🔑 Demo Login Credentials
To simplify manual testing, use the quick-login buttons on the login screen, or enter:

| Role | Username | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@smartcity.gov` | `admin123` |
| **Analyst** | `analyst@smartcity.gov` | `analyst123` |
| **Citizen** | `citizen@smartcity.gov` | `citizen123` |

---

## 🔗 Key API Endpoints Reference

| Method | Endpoint | Authorization | Description |
| :--- | :--- | :--- | :--- |
| **POST** | `/api/auth/login-json` | Public | Authentic user, returns JWT token & user object |
| **GET** | `/api/kpis` | JWT (All) | Fetches global city-wide computed KPIs |
| **GET** | `/api/traffic` | JWT (All) | Fetches historical traffic congestion data |
| **GET** | `/api/traffic/forecast` | JWT (All) | Returns 24h ML prediction results |
| **GET** | `/api/traffic/anomalies` | JWT (All) | Returns traffic anomaly points detected by ML |
| **GET** | `/api/air-quality` | JWT (All) | Returns historical station-wise AQI indices |
| **GET** | `/api/energy` | JWT (All) | Returns grid demand and solar renewable energy data |
| **GET** | `/api/waste` | JWT (All) | Returns waste collection and bin fill levels |
| **GET** | `/api/public-safety` | JWT (All) | Returns public safety statistics and incident history |
| **GET** | `/api/public-safety/reports` | JWT (All) | Lists user-submitted emergency logs from SQLite |
| **POST** | `/api/public-safety/reports` | JWT (Citizen) | Allows citizens to log local road/danger reports |
| **POST** | `/api/public-safety/alerts` | JWT (Admin/Analyst) | Allows administrators to publish city-wide warnings |
