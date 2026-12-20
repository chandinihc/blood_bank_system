import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ||
    (import.meta.env.DEV
      ? 'http://localhost:5000/api'
      : 'https://bloodlink-api-etuf.onrender.com/api')
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem('bloodlink_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      localStorage.removeItem('bloodlink_token');
      localStorage.removeItem('bloodlink_user');
      if (window.location.pathname !== '/login') window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
