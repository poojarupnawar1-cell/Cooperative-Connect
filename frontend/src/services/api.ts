import axios from 'axios';
import { handleLocalApiFallback } from './localApiFallback';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cc_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    // If backend server is offline (no HTTP response), fall back cleanly to LocalStorage + sample JSON
    if (!error.response && error.config) {
      try {
        const parsedBody =
          typeof error.config.data === 'string'
            ? JSON.parse(error.config.data)
            : error.config.data || {};
        const data = await handleLocalApiFallback(
          error.config.method || 'GET',
          error.config.url || '',
          parsedBody
        );
        return { data, status: 200, statusText: 'OK (LocalStorage Fallback)', headers: {}, config: error.config };
      } catch (fallbackErr) {
        return Promise.reject(fallbackErr);
      }
    }

    const message =
      error?.response?.data?.message ||
      error?.message ||
      'An unexpected error occurred. Please try again.';
    return Promise.reject(new Error(message));
  }
);

export const getMediaUrl = (path?: string) => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const origin = API_BASE_URL.startsWith('http') ? API_BASE_URL.replace(/\/api$/, '') : '';
  return `${origin}${path}`;
};
