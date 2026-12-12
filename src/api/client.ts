import axios, { AxiosError } from 'axios';
import type { ApiErrorEnvelope } from '../types/index.ts';

let memoryAccessToken: string | null = null;
let onUnauthorizedCallback: (() => void) | null = null;

export function setAccessToken(token: string | null): void {
  memoryAccessToken = token;
}

export function registerUnauthorizedHandler(handler: () => void): void {
  onUnauthorizedCallback = handler;
}

export const apiClient = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  if (memoryAccessToken) {
    config.headers.Authorization = `Bearer ${memoryAccessToken}`;
  }
  return config;
});

const AUTH_EXEMPT_PATHS = ['/auth/login', '/auth/register', '/auth/session', '/auth/setup-admin', '/auth/bootstrap-status'];

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorEnvelope>) => {
    const status = error.response?.status;
    const reqUrl = error.config?.url ?? '';
    const isAuthEndpoint = AUTH_EXEMPT_PATHS.some((path) => reqUrl.includes(path));

    if (status === 401 && !isAuthEndpoint && memoryAccessToken) {
      memoryAccessToken = null;
      onUnauthorizedCallback?.();
    }

    return Promise.reject(error);
  },
);

export function extractApiError(error: unknown): {
  status?: number;
  code: string;
  message: string;
  details?: Array<{ field?: string; issue: string }>;
  availableSeats?: number;
} {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const data = error.response?.data as ApiErrorEnvelope | undefined;
    if (data?.error) {
      return {
        status,
        code: data.error.code,
        message: data.error.message,
        details: data.error.details,
        availableSeats: data.error.meta?.availableSeats,
      };
    }
    if (!error.response) {
      return {
        code: 'NETWORK_ERROR',
        message: 'Could not reach the server. Check your connection and try again.',
      };
    }
    return {
      status,
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong, please try again.',
    };
  }

  return {
    code: 'INTERNAL_ERROR',
    message: 'Something went wrong, please try again.',
  };
}
