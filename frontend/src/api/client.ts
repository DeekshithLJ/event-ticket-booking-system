import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export const TOKEN_STORAGE_KEY = 'stagepass_token';
export const USER_STORAGE_KEY = 'stagepass_user';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const requestUrl: string = error.config?.url ?? '';
      const isAuthAttempt = requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');
      if (!isAuthAttempt) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        localStorage.removeItem(USER_STORAGE_KEY);
        window.dispatchEvent(new CustomEvent('auth:expired'));
      }
    }
    return Promise.reject(error);
  },
);

export function getErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { error?: string; details?: { fieldErrors?: Record<string, string[]> } }
      | undefined;
    if (data?.details?.fieldErrors) {
      const firstFieldErr = Object.values(data.details.fieldErrors).flat().find(Boolean);
      if (firstFieldErr) return firstFieldErr;
    }
    if (data?.error) return data.error;
    if (error.code === 'ECONNABORTED') return 'Request timed out. Please check your connection.';
    if (!error.response) return 'Cannot reach the server. Make sure the backend API is running.';
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
