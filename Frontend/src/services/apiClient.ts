import axios, { AxiosError, AxiosInstance, AxiosRequestConfig } from 'axios';
import { getStoredApiBaseUrl } from './apiConfig';
import { supabase } from '../lib/supabaseClient';

export class ApiError extends Error {
  status: number;
  code: string;
  endpoint: string;

  constructor(message: string, status = 0, code = 'NETWORK_ERROR', endpoint = '') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.endpoint = endpoint;
  }
}

function normalizeServerOrigin(rawUrl: string): string {
  const cleaned = rawUrl.trim().replace(/\/+$/, '');
  // Allow users to configure either http://localhost:8000 or http://localhost:8000/api
  return cleaned.endsWith('/api') ? cleaned.slice(0, -4) : cleaned;
}

export const httpClient: AxiosInstance = axios.create({
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

interface RequestOptions extends AxiosRequestConfig {
  baseUrlOverride?: string;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { baseUrlOverride, headers, ...axiosConfig } = options;
  const origin = normalizeServerOrigin(baseUrlOverride || getStoredApiBaseUrl());
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const fullUrl = `${origin}${normalizedPath}`;

  let authHeaders: Record<string, string> = {};
  if (supabase) {
    try {
      const { data } = await supabase.auth.getSession();
      const accessToken = data.session?.access_token;
      if (accessToken) {
        authHeaders = { Authorization: `Bearer ${accessToken}` };
      }
    } catch {
      // Proceed without Authorization header if session lookup fails
    }
  }

  try {
    const response = await httpClient.request<T>({
      ...axiosConfig,
      headers: {
        ...authHeaders,
        ...headers,
      },
      url: fullUrl,
    });
    return response.data;
  } catch (err) {
    if (axios.isAxiosError(err)) {
      const axiosErr = err as AxiosError<{ detail?: string; message?: string }>;
      if (axiosErr.code === 'ECONNABORTED') {
        throw new ApiError(
          `Request timed out connecting to FastAPI at ${fullUrl}`,
          408,
          'TIMEOUT',
          fullUrl
        );
      }
      if (axiosErr.response) {
        const status = axiosErr.response.status;
        const payload = axiosErr.response.data;
        const detail =
          (payload && (payload.detail || payload.message)) ||
          `FastAPI returned HTTP ${status}`;
        throw new ApiError(detail, status, 'HTTP_ERROR', fullUrl);
      }
      throw new ApiError(
        `Unable to reach FastAPI backend at ${fullUrl}. Ensure Uvicorn/FastAPI is running with CORS enabled, or use Temporary Mock Mode.`,
        0,
        'CONNECTION_REFUSED',
        fullUrl
      );
    }
    throw new ApiError(
      err instanceof Error ? err.message : 'Unexpected API error',
      0,
      'UNKNOWN',
      fullUrl
    );
  }
}
