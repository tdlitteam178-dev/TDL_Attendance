import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('tdl_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('tdl_token');
      localStorage.removeItem('tdl_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    const message = err.response?.data?.error || err.response?.data?.message || err.message || 'Request failed';
    const customError = new Error(message);
    customError.response = err.response;
    customError.statusCode = err.response?.status;
    return Promise.reject(customError);
  }
);
