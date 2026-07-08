import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from "react-router-dom";
import L from 'leaflet';
import { apiService } from "../services/api";

import {
  Car,
  Wind,
  Zap,
  ShieldAlert,
  Bell,
  Calendar,
  Filter,
  AlertTriangle,
  Activity,
  Plus,
  RefreshCw,
  Search,
  Loader2,
  Trash2,
  Trash
} from "lucide-react";

import {
  Line,
  Bar,
  Doughnut,
} from "react-chartjs-2";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  BarElement,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  BarElement,
  Tooltip,
  Legend,
  Filler
);

export default function AdminDashboard({ activeTab = "Overview" }) {
  const navigate = useNavigate();
  const mapRef = useRef(null);
  const leafletMapInstance = useRef(null);

  // Search States
  const [searchQuery, setSearchQuery] = useState("");
  const [currentCityData, setCurrentCityData] = useState(null);
  const [searchError, setSearchError] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);

  // Filter States
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  
  // KPI States
  const [kpis, setKpis] = useState({
    traffic_congestion_index: 0,
    average_aqi: 0,
    energy_utilization_rate: 0,
    energy_consumption_gw: 0,
    waste_collection_efficiency: 0,
    public_safety_score: 0,
    active_safety_incidents: 0
  });

  // Data States
  const [trafficData, setTrafficData] = useState([]);
  const [aqiData, setAqiData] = useState([]);
  const [energyData, setEnergyData] = useState([]);
  const [wasteData, setWasteData] = useState([]);
  const [safetyData, setSafetyData] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [reports, setReports] = useState([]);
  
  // ML States
  const [trafficForecast, setTrafficForecast] = useState([]);
  const [aqiForecast, setAqiForecast] = useState([]);
  const [energyForecast, setEnergyForecast] = useState([]);
  const [anomalies, setAnomalies] = useState({ traffic: [], air_quality: [], energy: [] });

  // UI States
  const [loading, setLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  // New Alert Creation State (Admin Role only)
  const [newAlert, setNewAlert] = useState({ title: "", type: "traffic", message: "", severity: "High" });
  const [showAlertModal, setShowAlertModal] = useState(false);

  const popularSuggestions = ["Mumbai", "Delhi", "Maharashtra", "Bangalore", "Maharashtra", "Gujarat"];

  useEffect(() => {
    // Load current user details
    const userData = localStorage.getItem("user");
    if (userData) {
      setCurrentUser(JSON.parse(userData));
    }
    fetchDashboardData();
  }, []);

  const handleLogout = async () => {
    await apiService.auth.logout();
    navigate("/");
  };

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // 1. Fetch KPIs
      const kpiRes = await apiService.getKpis(startDate, endDate);
      setKpis(kpiRes);

      // 2. Fetch specific datasets
      const [tData, aData, eData, wData, sData, alertData, reportData] = await Promise.all([
        apiService.traffic.getData(startDate, endDate),
        apiService.airQuality.getData(startDate, endDate),
        apiService.energy.getData(startDate, endDate),
        apiService.waste.getData(startDate, endDate),
        apiService.publicSafety.getStats(startDate, endDate),
        apiService.publicSafety.getAlerts(),
        apiService.publicSafety.getReports()
      ]);

      setTrafficData(tData);
      setAqiData(aData);
      setEnergyData(eData);
      setWasteData(wData);
      setSafetyData(sData);
      setAlerts(alertData);
      setReports(reportData);

      // 3. Fetch Forecasts and Anomalies
      const [tForecast, aForecast, eForecast, trafficAnom, aqiAnom, energyAnom] = await Promise.all([
        apiService.traffic.getForecast(),
        apiService.airQuality.getForecast(),
        apiService.energy.getForecast(),
        apiService.traffic.getAnomalies(),
        apiService.airQuality.getAnomalies(),
        apiService.energy.getAnomalies()
      ]);

      setTrafficForecast(tForecast);
      setAqiForecast(aForecast);
      setEnergyForecast(eForecast);
      setAnomalies({
        traffic: trafficAnom,
        air_quality: aqiAnom,
        energy: energyAnom
      });

    } catch (error) {
      console.error("Error fetching dashboard data", error);
    } finally {
      setLoading(false);
    }
  };

  // Search execution
  const executeSearch = async (cityName) => {
    if (!cityName.trim()) return;
    setSearchLoading(true);
    setSearchError("");
    try {
      const cityDetails = await apiService.getCityDetails(cityName);
      setCurrentCityData(cityDetails);
    } catch (err) {
      setCurrentCityData(null);
      setSearchError("City information unavailable");
    } finally {
      setSearchLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    executeSearch(searchQuery);
  };

  // Initialize and Update Leaflet Map
  useEffect(() => {
    const container = L.DomUtil.get('leaflet-admin-map');
    if (!container) return; // Exit if map container is not in DOM
    
    container._leaflet_id = null;

    const initialLat = currentCityData ? currentCityData.latitude : -6.2088;
    const initialLng = currentCityData ? currentCityData.longitude : 106.8456;
    const initialZoom = currentCityData ? 12 : 11;

    const map = L.map('leaflet-admin-map', {
      center: [initialLat, initialLng],
      zoom: initialZoom
    });

    leafletMapInstance.current = map;

    L.tileLayer('https://{s}.tile.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 20
    }).addTo(map);

    if (currentCityData) {
      // Pin searched city
      const markerColor = currentCityData.aqi > 150 ? '#EF4444' : '#3B82F6';
      L.circle([currentCityData.latitude, currentCityData.longitude], {
        color: markerColor,
        fillColor: markerColor,
        fillOpacity: 0.5,
        radius: 800
      })
      .addTo(map)
      .bindPopup(`
        <div class="p-2 text-slate-100 font-sans">
          <h3 class="font-bold text-sm text-indigo-400 border-b border-slate-700 pb-1 mb-2">${currentCityData.city}</h3>
          <div class="text-xs space-y-1">
            <div>🌡️ Temp: <b>${currentCityData.temperature}°C</b></div>
            <div>💨 AQI: <b>${currentCityData.aqi}</b></div>
            <div>🚗 Traffic: <b>${currentCityData.traffic}</b></div>
            <div>🛡️ Safety: <b>${currentCityData.safety_score}%</b></div>
            <div>♻️ Waste: <b>${currentCityData.waste_status}</b></div>
          </div>
        </div>
      `)
      .openPopup();
    } else {
      // Plot based on activeTab
      if (activeTab === "Overview" || activeTab === "Traffic") {
        if (trafficData.length > 0) {
          const latestSensors = {};
          trafficData.forEach(row => {
            latestSensors[row.sensor_id] = row;
          });

          Object.values(latestSensors).forEach(s => {
            const color = s.congestion_index > 80 ? '#EF4444' : s.congestion_index > 50 ? '#F97316' : '#10B981';
            L.circle([s.latitude, s.longitude], {
              color: color,
              fillColor: color,
              fillOpacity: 0.6,
              radius: 350 + (s.congestion_index * 5)
            })
            .addTo(map)
            .bindPopup(`<b>${s.location_name}</b><br/>Congestion Index: ${s.congestion_index}%<br/>Avg Speed: ${s.average_speed_kmh} km/h`);
          });
        }
      }
    }

    return () => {
      map.remove();
      leafletMapInstance.current = null;
    };
  }, [currentCityData, activeTab, trafficData]);

  // Create New Alert Submissions (Admin / Analyst only)
  const handleCreateAlert = async (e) => {
    e.preventDefault();
    try {
      await apiService.publicSafety.createAlert(newAlert);
      setShowAlertModal(false);
      setNewAlert({ title: "", type: "traffic", message: "", severity: "High" });
      const freshAlerts = await apiService.publicSafety.getAlerts();
      setAlerts(freshAlerts);
    } catch (err) {
      alert("Failed to create alert: " + (err.response?.data?.detail || err.message));
    }
  };

  // --- Chart Data Computations ---
  const getTrafficChartData = () => {
    if (currentCityData) {
      const densityMap = { "Clear": 20, "Moderate": 55, "High": 78, "Heavy Congestion": 94 };
      const baseIdx = densityMap[currentCityData.traffic] || 50;
      return {
        labels: ["6 AM", "9 AM", "12 PM", "3 PM", "6 PM", "9 PM"],
        datasets: [{
          label: `Traffic Flow - ${currentCityData.city} (%)`,
          data: [baseIdx - 10, baseIdx + 15, baseIdx, baseIdx - 5, baseIdx + 20, baseIdx - 10],
          borderColor: "#3B82F6",
          backgroundColor: "#3B82F6",
          tension: 0.3,
        }]
      };
    }

    const hist = trafficData.slice(-12);
    const labels = hist.map(h => new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    return {
      labels: labels,
      datasets: [{
        label: "Historical Traffic Index (%)",
        data: hist.map(h => h.congestion_index),
        borderColor: "#3B82F6",
        backgroundColor: "#3B82F6",
        tension: 0.3,
      }]
    };
  };

  const getAirChartData = () => {
    if (currentCityData) {
      return {
        labels: [currentCityData.city, "AQI Standard", "Critical Limit"],
        datasets: [{
          label: "AQI Rating",
          data: [currentCityData.aqi, 100, 150],
          backgroundColor: ["#10B981", "#F59E0B", "#EF4444"],
          borderRadius: 6
        }]
      };
    }

    const latestAir = {};
    aqiData.forEach(row => { latestAir[row.location_name] = row.aqi; });
    return {
      labels: Object.keys(latestAir),
      datasets: [{
        label: "AQI Level",
        data: Object.values(latestAir),
        backgroundColor: "#10B981",
        borderRadius: 6
      }]
    };
  };

  const getEnergyChartData = () => {
    const baseEnergy = currentCityData ? currentCityData.energy : 650;
    return {
      labels: ["6 AM", "12 PM", "6 PM", "12 AM"],
      datasets: [
        {
          label: "Solar Renewable (kWh)",
          data: [120, 480, 180, 0],
          backgroundColor: "#10B981",
        },
        {
          label: "Grid Demand (kWh)",
          data: [baseEnergy * 0.7, baseEnergy * 0.9, baseEnergy * 1.2, baseEnergy * 0.8],
          borderColor: "#F59E0B",
          fill: false,
          type: 'line'
        }
      ]
    };
  };

  const getWasteChartData = () => {
    return {
      labels: ["Zone 1", "Zone 2", "Zone 3"],
      datasets: [{
        label: "Efficiency (%)",
        data: [85, 92, 78],
        backgroundColor: "#2563EB"
      }]
    };
  };

  const getSafetyChartData = () => {
    return {
      labels: ["Theft", "Traffic Accident", "Burglary"],
      datasets: [{
        data: [4, 8, 2],
        backgroundColor: ["#EF4444", "#3B82F6", "#F59E0B"]
      }]
    };
  };

  // Dynamic values
  const displayAqi = currentCityData ? currentCityData.aqi : kpis.average_aqi;
  const displayTraffic = currentCityData ? `${currentCityData.traffic}` : `${kpis.traffic_congestion_index}%`;
  const displayEnergy = currentCityData ? `${currentCityData.energy} MWh` : `${kpis.energy_consumption_gw} GW`;
  const displaySafety = currentCityData ? `${currentCityData.safety_score}%` : `${kpis.public_safety_score}%`;

  return (
    <div id="admin-dashboard" className="flex-1 flex flex-col h-full bg-slate-950 text-slate-100 overflow-hidden font-sans">
      
      {/* Top Header & Search */}
      <header className="bg-slate-900 border-b border-slate-800 px-8 py-4 flex flex-wrap gap-4 justify-between items-center shrink-0">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg text-white">
            <Activity size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">AdminCenter</h1>
            <p className="text-xs text-slate-400">Jakarta Operations Control Room</p>
          </div>
        </div>

        {/* Global Search Bar */}
        <form onSubmit={handleSearchSubmit} className="flex items-center w-full max-w-md border border-slate-700 bg-slate-800/60 rounded-xl px-3 py-1.5 focus-within:border-indigo-500 transition">
          <Search size={18} className="text-slate-400 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Enter City or State Name"
            className="w-full bg-transparent border-none outline-none text-sm text-white px-2 placeholder-slate-500"
          />
          <button 
            type="submit" 
            disabled={searchLoading}
            className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white text-xs font-bold rounded-lg transition shrink-0 cursor-pointer disabled:opacity-50"
          >
            {searchLoading ? <Loader2 className="animate-spin" size={12} /> : "Search"}
          </button>
        </form>

        <div className="flex items-center gap-6">
          <button
            onClick={handleLogout}
            className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 active:scale-[0.98] text-white text-sm font-semibold shadow transition cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </header>

      {/* Suggestion Bar */}
      <div className="bg-slate-900/50 border-b border-slate-800/80 px-8 py-2.5 flex flex-wrap items-center gap-2 shrink-0">
        <span className="text-xs text-slate-500 font-bold uppercase tracking-wider mr-2">Try searching:</span>
        {popularSuggestions.map((suggestion, idx) => (
          <button
            key={idx}
            onClick={() => {
              setSearchQuery(suggestion);
              executeSearch(suggestion);
            }}
            className="px-2.5 py-1 bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg text-xs transition border border-slate-700/50 cursor-pointer"
          >
            {suggestion}
          </button>
        ))}
      </div>

      {/* Main Workspace Scroll View */}
      <div className="flex-1 overflow-y-auto p-8 space-y-8">
        
        {/* Loading Spinner */}
        {searchLoading && (
          <div className="flex items-center gap-2 bg-indigo-950/40 border border-indigo-500/30 text-indigo-400 p-4 rounded-xl text-sm">
            <Loader2 className="animate-spin" size={18} />
            <span>Fetching operational parameters for {searchQuery}...</span>
          </div>
        )}

        {/* Error Alert */}
        {searchError && (
          <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-xl text-sm animate-pulse">
            <AlertTriangle size={18} />
            <span>{searchError}</span>
          </div>
        )}

        {/* ----------------- SUB-VIEW: OVERVIEW ----------------- */}
        {activeTab === "Overview" && (
          <>
            {/* KPI Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 hover:shadow-md transition">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-slate-500 text-xs font-semibold uppercase">Traffic Congestion</p>
                    <h2 className="text-3xl font-extrabold mt-2 text-white">{displayTraffic}</h2>
                  </div>
                  <div className="p-3.5 rounded-xl bg-blue-950 text-blue-400 border border-blue-900">
                    <Car size={20} />
                  </div>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 hover:shadow-md transition">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-slate-500 text-xs font-semibold uppercase">Avg Air Quality</p>
                    <h2 className="text-3xl font-extrabold mt-2 text-white">AQI {displayAqi}</h2>
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-950 text-emerald-400 border border-emerald-900">
                    <Wind size={20} />
                  </div>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 hover:shadow-md transition">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-slate-500 text-xs font-semibold uppercase">Power Grid Demand</p>
                    <h2 className="text-3xl font-extrabold mt-2 text-white">{displayEnergy}</h2>
                  </div>
                  <div className="p-3.5 rounded-xl bg-amber-950 text-amber-400 border border-amber-900">
                    <Zap size={20} />
                  </div>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 hover:shadow-md transition">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-slate-500 text-xs font-semibold uppercase">Public Safety Index</p>
                    <h2 className="text-3xl font-extrabold mt-2 text-white">{displaySafety}</h2>
                  </div>
                  <div className="p-3.5 rounded-xl bg-rose-950 text-rose-400 border border-rose-900">
                    <ShieldAlert size={20} />
                  </div>
                </div>
              </div>
            </div>

            {/* Split Screen Map and Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow p-6 lg:col-span-2 flex flex-col min-h-[450px]">
                <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                  <MapPin className="text-indigo-400" size={18} /> LIVE OPERATIONS MAP
                </h2>
                <div id="leaflet-admin-map" className="flex-1 rounded-xl border border-slate-800 z-10 min-h-[350px]" />
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow p-6 flex flex-col min-h-[450px]">
                <h2 className="text-base font-bold text-white mb-4">AQI & Traffic Trends</h2>
                <div className="flex-1 flex flex-col gap-6 justify-center">
                  <Line data={getTrafficChartData()} />
                  <Bar data={getAirChartData()} />
                </div>
              </div>
            </div>
          </>
        )}

        {/* ----------------- SUB-VIEW: TRAFFIC ----------------- */}
        {activeTab === "Traffic" && (
          <div className="space-y-8">
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
              <h2 className="text-lg font-bold text-white">Traffic Control Analytics</h2>
              <p className="text-slate-400 text-sm mt-1">Real-time traffic sensors & forecasting overlays.</p>
            </div>
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
              <Line data={getTrafficChartData()} />
            </div>
          </div>
        )}

        {/* ----------------- SUB-VIEW: SERVICES ----------------- */}
        {activeTab === "Services" && (
          <div className="space-y-8">
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
              <h2 className="text-lg font-bold text-white">Public Utility Systems</h2>
              <p className="text-slate-400 text-sm mt-1">Utility load details, renewable solar energy production, and waste bin capacities.</p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
                <h3 className="font-bold text-white mb-4">Energy Grids</h3>
                <Line data={getEnergyChartData()} />
              </div>
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
                <h3 className="font-bold text-white mb-4">Waste bin fill levels</h3>
                <Bar data={getWasteChartData()} />
              </div>
            </div>
          </div>
        )}

        {/* ----------------- SUB-VIEW: ALERTS ----------------- */}
        {activeTab === "Alerts" && (
          <div className="space-y-8">
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl flex justify-between items-center">
              <div>
                <h2 className="text-lg font-bold text-white">Incident Control Room</h2>
                <p className="text-slate-400 text-sm mt-1">Active alarms, alerts management, and reports database.</p>
              </div>
              <button
                onClick={() => setShowAlertModal(true)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-lg shadow transition cursor-pointer"
              >
                Create Emergency Alert
              </button>
            </div>
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
              <h3 className="font-bold text-white mb-4">Category Distributions</h3>
              <div className="max-w-md mx-auto">
                <Doughnut data={getSafetyChartData()} />
              </div>
            </div>
          </div>
        )}

        {/* ----------------- SUB-VIEW: ANNOUNCEMENTS ----------------- */}
        {activeTab === "Announcements" && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
              <h2 className="text-lg font-bold text-white">Announcements Manager</h2>
              <p className="text-slate-400 text-sm mt-1">Official bulletins and city warnings catalog.</p>
            </div>
            <div className="space-y-4">
              {alerts.map(a => (
                <div key={a.id} className="p-4 bg-slate-900 border border-slate-800 rounded-xl">
                  <div className="font-bold text-indigo-400">{a.title} ({a.severity})</div>
                  <p className="text-slate-400 text-sm mt-1">{a.message}</p>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* Modal for Creating Alerts */}
      {showAlertModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-white mb-4">Create System Emergency Alert</h3>
            
            <form onSubmit={handleCreateAlert} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1">ALERT TITLE</label>
                <input
                  type="text"
                  required
                  value={newAlert.title}
                  onChange={(e) => setNewAlert({ ...newAlert, title: e.target.value })}
                  placeholder="e.g. Ring Road Closure"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm text-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-400 block mb-1">SECTOR TYPE</label>
                  <select
                    value={newAlert.type}
                    onChange={(e) => setNewAlert({ ...newAlert, type: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm text-white focus:outline-none cursor-pointer"
                  >
                    <option value="traffic">Traffic</option>
                    <option value="air_quality">Air Quality</option>
                    <option value="energy">Energy</option>
                    <option value="safety">Public Safety</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-400 block mb-1">SEVERITY LEVEL</label>
                  <select
                    value={newAlert.severity}
                    onChange={(e) => setNewAlert({ ...newAlert, severity: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm text-white focus:outline-none cursor-pointer"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1">DETAILED MESSAGE</label>
                <textarea
                  required
                  rows={3}
                  value={newAlert.message}
                  onChange={(e) => setNewAlert({ ...newAlert, message: e.target.value })}
                  placeholder="Provide brief details..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm text-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAlertModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 text-sm font-semibold rounded-lg hover:bg-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-lg shadow cursor-pointer"
                >
                  Publish Alert
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}