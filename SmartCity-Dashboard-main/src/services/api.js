import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Automatically attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle auth errors (e.g., token expiration / session timeout)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && (error.response.status === 401 || error.response.status === 403)) {
      // Clear credentials and redirect to login
      localStorage.removeItem('token');
      localStorage.removeItem('role');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/') {
        window.location.href = '/';
      }
    }
    return Promise.reject(error);
  }
);

// API Services object
export const apiService = {
  // Authentication
  auth: {
    login: async (email, password) => {
      // Use JSON login
      const response = await api.post('/api/auth/login-json', { email, password });
      const { access_token, role, full_name } = response.data;
      localStorage.setItem('token', access_token);
      localStorage.setItem('role', role);
      localStorage.setItem('user', JSON.stringify({ email, full_name, role }));
      return response.data;
    },
    logout: async () => {
      try {
        await api.post('/api/auth/logout');
      } catch (err) {
        console.error('Logout error', err);
      } finally {
        localStorage.removeItem('token');
        localStorage.removeItem('role');
        localStorage.removeItem('user');
      }
    },
    getProfile: async () => {
      const response = await api.get('/api/auth/me');
      return response.data;
    },
  },

  // General Metrics
  getKpis: async (startDate, endDate) => {
    const params = {};
    if (startDate) params.start_date = startDate;
    if (endDate) params.end_date = endDate;
    const response = await api.get('/api/kpis', { params });
    return response.data;
  },

  // Traffic
  traffic: {
    getData: async (startDate, endDate) => {
      const params = {};
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      const response = await api.get('/api/traffic', { params });
      return response.data;
    },
    getForecast: async () => {
      const response = await api.get('/api/traffic/forecast');
      return response.data;
    },
    getAnomalies: async () => {
      const response = await api.get('/api/traffic/anomalies');
      return response.data;
    },
  },

  // Air Quality
  airQuality: {
    getData: async (startDate, endDate) => {
      const params = {};
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      const response = await api.get('/api/air-quality', { params });
      return response.data;
    },
    getForecast: async () => {
      const response = await api.get('/api/air-quality/forecast');
      return response.data;
    },
    getAnomalies: async () => {
      const response = await api.get('/api/air-quality/anomalies');
      return response.data;
    },
  },

  // Energy
  energy: {
    getData: async (startDate, endDate) => {
      const params = {};
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      const response = await api.get('/api/energy', { params });
      return response.data;
    },
    getForecast: async () => {
      const response = await api.get('/api/energy/forecast');
      return response.data;
    },
    getAnomalies: async () => {
      const response = await api.get('/api/energy/anomalies');
      return response.data;
    },
  },

  // Waste Management
  waste: {
    getData: async (startDate, endDate) => {
      const params = {};
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      const response = await api.get('/api/waste', { params });
      return response.data;
    },
  },

  // Public Safety & Alerts
  publicSafety: {
    getStats: async (startDate, endDate) => {
      const params = {};
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      const response = await api.get('/api/public-safety', { params });
      return response.data;
    },
    getReports: async () => {
      const response = await api.get('/api/public-safety/reports');
      return response.data;
    },
    createReport: async (reportData) => {
      const response = await api.post('/api/public-safety/reports', reportData);
      return response.data;
    },
    getAlerts: async () => {
      const response = await api.get('/api/public-safety/alerts');
      return response.data;
    },
    createAlert: async (alertData) => {
      const response = await api.post('/api/public-safety/alerts', alertData);
      return response.data;
    },
  },
  
  getCityDetails: async (cityName) => {
    const response = await api.get(`/city/${cityName}`);
    return response.data;
  },
};

export default api;
