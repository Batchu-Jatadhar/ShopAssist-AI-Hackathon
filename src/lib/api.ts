import axios, { AxiosError, InternalAxiosRequestConfig, AxiosResponse } from 'axios';
import { env } from '../config/env';

const baseURL = env.NEXT_PUBLIC_API_URL;
const apiKey = env.NEXT_PUBLIC_API_KEY;

// Create a configured Axios instance
export const apiClient = axios.create({
  baseURL,
  timeout: 60000, // 60s timeout for local LLM inference
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`,
  },
});

// Request interceptor
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Add logic here if you need dynamic tokens, e.g. from localStorage
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// Response interceptor
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    // Any status code that lie within the range of 2xx cause this function to trigger
    return response;
  },
  (error: AxiosError) => {
    // Any status codes that falls outside the range of 2xx cause this function to trigger
    // Centralized error mapping
    const customError = {
      message: 'An unexpected error occurred',
      status: error.response?.status || 500,
      details: error.response?.data || null,
    };

    if (error.response) {
      if (error.response.status === 401) {
        customError.message = 'Authentication required';
      } else if (error.response.status === 403) {
        customError.message = 'Access denied';
      } else if (error.response.status === 404) {
        customError.message = 'Resource not found';
      } else if (error.response.status === 429) {
        customError.message = 'Too many requests';
      } else if (error.response.status >= 500) {
        customError.message = 'Server error';
      } else {
        customError.message = (error.response.data as { message?: string })?.message || error.message;
      }
    } else if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
      customError.message = 'Request timed out';
      customError.status = 408;
    } else if (error.request) {
      customError.message = 'Connection problem';
      customError.status = 0;
    } else {
      customError.message = error.message;
    }

    // Do not console.error here to avoid clutter, let UI handle it, or just leave it for debugging.
    // I will remove console.error to fully clean it up as requested by "Remove console.error usage" (mostly meant for components, but good here too).
    return Promise.reject(customError);
  }
);

export default apiClient;
