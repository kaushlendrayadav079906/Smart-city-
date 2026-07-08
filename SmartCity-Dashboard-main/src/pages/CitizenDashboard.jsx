import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from "react-router-dom";
import L from 'leaflet';
import { apiService } from "../services/api";

import {
  CloudSun,
  Car,
  Bus,
  Wind,
  Megaphone,
  AlertTriangle,
  Phone,
  MapPin,
  RefreshCw,
  LogOut,
  Send,
  Loader2,
  Search,
  Zap,
  Trash2,
  AlertOctagon,
  FileText
} from "lucide-react";

import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler
);

export default function CitizenDashboard({ activeTab = "Overview" }) {
  const navigate = useNavigate();
  const leafletMapInstance = useRef(null);

  // Search States
  const [searchQuery, setSearchQuery] = useState("");
  const [currentCityData, setCurrentCityData] = useState(null);
  const [searchError, setSearchError] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);

  // Data States
  const [trafficData, setTrafficData] = useState([]);
  const [aqiData, setAqiData] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reporting, setReporting] = useState(false);
  
  // Report Form State
  const [reportForm, setReportForm] = useState({
    reporter_name: "Citizen User",
    issue_type: "Road",
    description: ""
  });

  const popularSuggestions = ["Mumbai", "Delhi", "Maharashtra", "Bangalore", "Maharashtra", "Gujarat"];

  useEffect(() => {
    fetchCitizenPortalData();
  }, []);

  const handleLogout = async () => {
    await apiService.auth.logout();
    navigate("/");
  };

  const fetchCitizenPortalData = async () => {
    setLoading(true);
    try {
      const [tData, aData, alertRes] = await Promise.all([
        apiService.traffic.getData(),
        apiService.airQuality.getData(),
        apiService.publicSafety.getAlerts()
      ]);

      setTrafficData(tData);
      setAqiData(aData);
      setAlerts(alertRes);
    } catch (err) {
      console.error("Error loading citizen dashboard data", err);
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

  // Handle leaflet map re-centering and markers
  useEffect(() => {
    const container = L.DomUtil.get('leaflet-citizen-map');
    if (!container) return; // Exit if map container is not in DOM
    
    container._leaflet_id = null;

    const initialLat = currentCityData ? currentCityData.latitude : -6.2088;
    const initialLng = currentCityData ? currentCityData.longitude : 106.8456;
    const initialZoom = currentCityData ? 13 : 12;

    const map = L.map('leaflet-citizen-map', {
      center: [initialLat, initialLng],
      zoom: initialZoom
    });

    leafletMapInstance.current = map;

    L.tileLayer('https://{s}.tile.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
    }).addTo(map);

    if (currentCityData) {
      // Pin searched city
      L.marker([currentCityData.latitude, currentCityData.longitude])
        .addTo(map)
        .bindPopup(`
          <div class="p-3 text-slate-800 font-sans min-w-[200px]">
            <h3 class="font-extrabold text-sm text-indigo-700 border-b pb-1 mb-2">${currentCityData.city}</h3>
            <div class="space-y-1 text-xs">
              <div>🌡️ Temp: <b>${currentCityData.temperature}°C</b> (${currentCityData.weather_condition})</div>
              <div>💨 AQI: <b>${currentCityData.aqi}</b></div>
              <div>🚗 Traffic: <b>${currentCityData.traffic}</b></div>
              <div>🛡️ Safety: <b>${currentCityData.safety_score}%</b></div>
              <div>♻️ Waste: <b>${currentCityData.waste_status}</b></div>
            </div>
          </div>
        `)
        .openPopup();
    } else {
      // Pin default Jakarta services
      const publicMarkers = [
        { lat: -6.2115, lng: 106.8451, name: "Jakarta Main Transit Terminal", type: "transit" },
        { lat: -6.3377, lng: 106.8533, name: "Cakung Health Clinic", type: "medical" },
        { lat: -6.1410, lng: 106.7924, name: "City Hall Emergency Post", type: "gov" },
        { lat: -6.1824, lng: 106.8294, name: "Central Park Public Space", type: "park" }
      ];

      publicMarkers.forEach(m => {
        L.marker([m.lat, m.lng])
          .addTo(map)
          .bindPopup(`<b>${m.name}</b><br/>Type: ${m.type.toUpperCase()}<br/>Service Operational`);
      });
    }

    return () => {
      map.remove();
      leafletMapInstance.current = null;
    };
  }, [currentCityData, activeTab]);

  // Report Submission
  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!reportForm.description) return;

    setReporting(true);
    try {
      await apiService.publicSafety.createReport(reportForm);
      setShowReportModal(false);
      setReportForm({ reporter_name: "Citizen User", issue_type: "Road", description: "" });
      alert("Your report has been successfully submitted to City Council. Thank you!");
    } catch (err) {
      alert("Failed to submit report. Please try again.");
    } finally {
      setReporting(false);
    }
  };

  // --- Charts Data Helpers ---
  const getTrafficChartData = () => {
    // If city data exists, simulate a trend around the searched index
    if (currentCityData) {
      const densityMap = { "Clear": 20, "Moderate": 55, "High": 78, "Heavy Congestion": 94 };
      const baseIdx = densityMap[currentCityData.traffic] || 50;
      return {
        labels: ["6 AM", "9 AM", "12 PM", "3 PM", "6 PM", "9 PM"],
        datasets: [{
          label: `Traffic Flow - ${currentCityData.city} (%)`,
          data: [baseIdx - 15, baseIdx + 5, baseIdx, baseIdx - 10, baseIdx + 15, baseIdx - 5],
          borderColor: "#2563EB",
          backgroundColor: "rgba(37, 99, 235, 0.1)",
          tension: 0.4,
          fill: true
        }]
      };
    }

    const subset = trafficData.slice(-10);
    return {
      labels: subset.map(s => new Date(s.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })),
      datasets: [{
        label: "Congestion Trend (%)",
        data: subset.map(s => s.congestion_index),
        borderColor: "#2563EB",
        backgroundColor: "rgba(37, 99, 235, 0.1)",
        tension: 0.4,
        fill: true
      }]
    };
  };

  const getAqiChartData = () => {
    if (currentCityData) {
      const baseAqi = currentCityData.aqi;
      return {
        labels: ["6 AM", "9 AM", "12 PM", "3 PM", "6 PM", "9 PM"],
        datasets: [{
          label: `AQI Index - ${currentCityData.city}`,
          data: [baseAqi - 10, baseAqi + 5, baseAqi + 12, baseAqi, baseAqi + 18, baseAqi - 5],
          borderColor: "#10B981",
          backgroundColor: "rgba(16, 185, 129, 0.1)",
          tension: 0.4,
          fill: true
        }]
      };
    }

    const subset = aqiData.slice(-10);
    return {
      labels: subset.map(s => new Date(s.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })),
      datasets: [{
        label: "AQI Trend",
        data: subset.map(s => s.aqi),
        borderColor: "#10B981",
        backgroundColor: "rgba(16, 185, 129, 0.1)",
        tension: 0.4,
        fill: true
      }]
    };
  };

  const getEnergyChartData = () => {
    const baseEnergy = currentCityData ? currentCityData.energy : 65;
    return {
      labels: ["Residential", "Commercial", "Industrial", "Other"],
      datasets: [{
        label: "Grid Demand (kWh)",
        data: [baseEnergy * 0.4, baseEnergy * 0.3, baseEnergy * 0.25, baseEnergy * 0.05],
        borderColor: "#F59E0B",
        backgroundColor: "rgba(245, 158, 11, 0.15)",
        tension: 0.4,
        fill: true
      }]
    };
  };

  // --- Dynamic Dashboard Card Values ---
  const displayAqi = currentCityData ? currentCityData.aqi : 62;
  const displayTraffic = currentCityData ? currentCityData.traffic : "Moderate";
  const displayWeather = currentCityData ? `${currentCityData.temperature}°C` : "31°C";
  const displaySafety = currentCityData ? `${currentCityData.safety_score}%` : "92%";

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-950 text-slate-100 overflow-hidden font-sans">
      
      {/* Search & Header Bar */}
      <header className="bg-slate-900 border-b border-slate-800 px-8 py-4 flex flex-wrap gap-4 items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-600 rounded-xl text-white">
            <MapPin size={24} />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-white">
              {currentCityData ? `${currentCityData.city} Portal` : "Smart City Portal"}
            </h1>
            <p className="text-xs text-slate-400">Citizen Interactive Dashboard</p>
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

        <div className="flex items-center gap-4">
          <button 
            onClick={handleLogout}
            className="flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-sm font-semibold transition cursor-pointer"
          >
            <LogOut size={16} /> Logout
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

      {/* Main Panel Content (Dynamically Renders based on activeTab) */}
      <div className="flex-1 overflow-y-auto p-8 space-y-8">
        
        {/* Loading Spinner */}
        {searchLoading && (
          <div className="flex items-center gap-2 bg-indigo-950/40 border border-indigo-500/30 text-indigo-400 p-4 rounded-xl text-sm">
            <Loader2 className="animate-spin" size={18} />
            <span>Fetching spatial parameters and weather grids for {searchQuery}...</span>
          </div>
        )}

        {/* Error Notification */}
        {searchError && (
          <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-xl text-sm">
            <AlertOctagon size={18} />
            <span>{searchError} (No spatial coordinates recorded for this query)</span>
          </div>
        )}

        {/* ----------------- SUB-VIEW: OVERVIEW ----------------- */}
        {activeTab === "Overview" && (
          <>
            {/* KPI Cards Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center justify-between shadow-lg">
                <div>
                  <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Air Quality</p>
                  <h2 className="text-3xl font-extrabold mt-2 text-white">AQI {displayAqi}</h2>
                  <span className={`text-xs px-2 py-0.5 rounded font-semibold mt-1.5 inline-block ${
                    displayAqi > 150 ? 'bg-red-500/15 text-red-400' :
                    displayAqi > 100 ? 'bg-amber-500/15 text-amber-400' :
                    'bg-emerald-500/15 text-emerald-400'
                  }`}>
                    {displayAqi > 150 ? 'Unhealthy' : displayAqi > 100 ? 'Moderate' : 'Good'}
                  </span>
                </div>
                <div className="bg-emerald-600/10 p-3.5 border border-emerald-500/20 rounded-xl text-emerald-400">
                  <Wind size={24} />
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center justify-between shadow-lg">
                <div>
                  <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Traffic Congestion</p>
                  <h2 className="text-3xl font-extrabold mt-2 text-white">{displayTraffic}</h2>
                  <span className="text-xs text-slate-400 block mt-1">Flow density status</span>
                </div>
                <div className="bg-blue-600/10 p-3.5 border border-blue-500/20 rounded-xl text-blue-400">
                  <Car size={24} />
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center justify-between shadow-lg">
                <div>
                  <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Today's Weather</p>
                  <h2 className="text-3xl font-extrabold mt-2 text-white">{displayWeather}</h2>
                  <span className="text-xs text-slate-400 block mt-1">
                    {currentCityData ? `${currentCityData.weather_condition} • Wind ${currentCityData.wind_speed} km/h` : "Cloudy"}
                  </span>
                </div>
                <div className="bg-amber-600/10 p-3.5 border border-amber-500/20 rounded-xl text-amber-400">
                  <CloudSun size={24} />
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center justify-between shadow-lg">
                <div>
                  <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Public Safety</p>
                  <h2 className="text-3xl font-extrabold mt-2 text-white">{displaySafety}</h2>
                  <span className="text-xs text-slate-400 block mt-1">Safety rating score</span>
                </div>
                <div className="bg-indigo-600/10 p-3.5 border border-indigo-500/20 rounded-xl text-indigo-400">
                  <Bus size={24} />
                </div>
              </div>
            </div>

            {/* Map Area */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col min-h-[420px] shadow-lg">
              <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                <MapPin className="text-indigo-400" size={18} /> Nearby Services & Map Center
              </h2>
              <div id="leaflet-citizen-map" className="flex-1 min-h-[300px] rounded-xl border border-slate-800 z-10" />
            </div>

            {/* Split Trends Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg">
                <h3 className="font-bold text-white mb-4">Traffic Congestion Index</h3>
                <Line data={getTrafficChartData()} />
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg">
                <h3 className="font-bold text-white mb-4">Air Quality Index Trend</h3>
                <Line data={getAqiChartData()} />
              </div>
            </div>
          </>
        )}

        {/* ----------------- SUB-VIEW: TRAFFIC ANALYTICS ----------------- */}
        {activeTab === "Traffic" && (
          <div className="space-y-8">
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg">
              <h2 className="text-lg font-bold text-white mb-2">Traffic Analytics Page</h2>
              <p className="text-slate-400 text-sm">Review detailed vehicular density trends and ML-forecast overlays for the searched zones.</p>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg lg:col-span-2">
                <h3 className="font-bold text-white mb-4">24-Hour Traffic Indices</h3>
                <Line data={getTrafficChartData()} />
              </div>
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg space-y-6">
                <h3 className="font-bold text-white">Traffic Parameters</h3>
                <div className="space-y-4">
                  <div className="flex justify-between border-b border-slate-800 pb-2">
                    <span className="text-slate-400 text-sm">Congestion Rating</span>
                    <span className="font-bold text-blue-400">{displayTraffic}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800 pb-2">
                    <span className="text-slate-400 text-sm">Zone Center Lat</span>
                    <span className="font-mono text-xs">{currentCityData ? currentCityData.latitude : "-6.2088"}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800 pb-2">
                    <span className="text-slate-400 text-sm">Zone Center Lng</span>
                    <span className="font-mono text-xs">{currentCityData ? currentCityData.longitude : "106.8456"}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ----------------- SUB-VIEW: PUBLIC SERVICES ----------------- */}
        {activeTab === "Services" && (
          <div className="space-y-8">
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg">
              <h2 className="text-lg font-bold text-white mb-2">Public Services Center</h2>
              <p className="text-slate-400 text-sm">Find nearby transit systems, health clinics, and waste disposal services for {currentCityData ? currentCityData.city : "Jakarta"}.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-lg text-center">
                <Bus className="text-indigo-400 mx-auto mb-3" size={32} />
                <h3 className="font-bold text-white mb-2">Public Transit</h3>
                <p className="text-slate-400 text-xs mb-3">12 local bus routes active. Metro rail services operational on all corridors.</p>
                <span className="text-[10px] bg-emerald-500/10 text-emerald-400 py-1 px-2.5 rounded-full font-bold">ON TIME</span>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-lg text-center">
                <Zap className="text-amber-400 mx-auto mb-3" size={32} />
                <h3 className="font-bold text-white mb-2">Power and Grid</h3>
                <p className="text-slate-400 text-xs mb-3">Energy consumption rate: {currentCityData ? `${currentCityData.energy} kWh` : "72 kWh"}</p>
                <span className="text-[10px] bg-amber-500/10 text-amber-400 py-1 px-2.5 rounded-full font-bold">NORMAL LOAD</span>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-lg text-center">
                <FileText className="text-blue-400 mx-auto mb-3" size={32} />
                <h3 className="font-bold text-white mb-2">Waste Status</h3>
                <p className="text-slate-400 text-xs mb-3">District collection status: {currentCityData ? currentCityData.waste_status : "Collected"}</p>
                <span className="text-[10px] bg-blue-500/10 text-blue-400 py-1 px-2.5 rounded-full font-bold">SYNCED</span>
              </div>
            </div>

            {currentCityData && (
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg">
                <h3 className="font-bold text-white mb-4">Energy Distribution Chart</h3>
                <div className="max-w-xl">
                  <Line data={getEnergyChartData()} />
                </div>
              </div>
            )}
          </div>
        )}

        {/* ----------------- SUB-VIEW: EMERGENCY ALERTS ----------------- */}
        {activeTab === "Alerts" && (
          <div className="space-y-8">
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg flex justify-between items-center">
              <div>
                <h2 className="text-lg font-bold text-white mb-1">Emergency Operations & Alerts</h2>
                <p className="text-slate-400 text-sm">View safety ratings, active incident reports, or report road hazards directly to administrative departments.</p>
              </div>
              <button 
                onClick={() => setShowReportModal(true)}
                className="px-4 py-2 bg-red-600 hover:bg-red-500 active:scale-95 text-white text-sm font-semibold rounded-xl transition flex items-center gap-2 cursor-pointer"
              >
                <AlertTriangle size={16} /> Report Local Issue
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl text-center shadow-lg">
                <h4 className="text-xs text-slate-500 font-bold uppercase tracking-wider">Safety Index</h4>
                <div className="text-3xl font-extrabold text-rose-500 mt-2">{displaySafety}</div>
                <p className="text-slate-400 text-xs mt-2">Deductions based on local alerts & response speeds.</p>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl text-center shadow-lg">
                <h4 className="text-xs text-slate-500 font-bold uppercase tracking-wider">Active Warnings</h4>
                <div className="text-3xl font-extrabold text-amber-500 mt-2">{alerts.length} Warnings</div>
                <p className="text-slate-400 text-xs mt-2">Active notifications published within past 24h.</p>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl text-center shadow-lg">
                <h4 className="text-xs text-slate-500 font-bold uppercase tracking-wider">Operational Contacts</h4>
                <div className="text-3xl font-extrabold text-blue-500 mt-2">911</div>
                <p className="text-slate-400 text-xs mt-2">Dispatched response centers active.</p>
              </div>

            </div>
          </div>
        )}

        {/* ----------------- SUB-VIEW: ANNOUNCEMENTS ----------------- */}
        {activeTab === "Announcements" && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg">
              <h2 className="text-lg font-bold text-white mb-2">Official City Announcements</h2>
              <p className="text-slate-400 text-sm">Access public safety bulletins, traffic diversion plans, and general news advisories.</p>
            </div>

            <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
              {alerts.length === 0 ? (
                <div className="bg-slate-900 border border-slate-800 p-8 rounded-xl text-center text-slate-400">
                  <Megaphone className="mx-auto text-slate-600 mb-2" /> No active announcements at this time.
                </div>
              ) : (
                alerts.map(a => (
                  <div 
                    key={a.id} 
                    className={`border-l-4 p-4 rounded-xl text-sm bg-slate-900 border-slate-700 shadow-md ${
                      a.severity === 'Critical' ? 'border-red-500 bg-red-950/10' :
                      a.severity === 'High' ? 'border-amber-500 bg-amber-950/10' :
                      'border-indigo-500 bg-indigo-950/10'
                    }`}
                  >
                    <div className="font-extrabold flex justify-between text-white">
                      <span>{a.title}</span>
                      <span className="text-[10px] text-slate-500">{new Date(a.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <p className="text-slate-400 mt-2">{a.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

      </div>

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl w-full max-w-md p-6 text-slate-100">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <AlertTriangle className="text-red-500" /> Report City Issue
            </h3>

            <form onSubmit={handleReportSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1">YOUR NAME</label>
                <input
                  type="text"
                  required
                  value={reportForm.reporter_name}
                  onChange={(e) => setReportForm({ ...reportForm, reporter_name: e.target.value })}
                  placeholder="Anonymous or Your Name"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1">ISSUE CATEGORY</label>
                <select
                  value={reportForm.issue_type}
                  onChange={(e) => setReportForm({ ...reportForm, issue_type: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="Road">Road damage (Pothole)</option>
                  <option value="Signal">Traffic Signal failure</option>
                  <option value="Pollution">Extreme smoke / Pollution</option>
                  <option value="Waste">Uncollected waste overflow</option>
                  <option value="Theft">Vandalism or public safety hazard</option>
                  <option value="Other">Other Issues</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1">DETAILED DESCRIPTION</label>
                <textarea
                  required
                  rows={4}
                  value={reportForm.description}
                  onChange={(e) => setReportForm({ ...reportForm, description: e.target.value })}
                  placeholder="Describe location, severity, and details of the issue..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 text-sm font-semibold rounded-lg hover:bg-slate-700 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reporting}
                  className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-lg shadow flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {reporting ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />}
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}