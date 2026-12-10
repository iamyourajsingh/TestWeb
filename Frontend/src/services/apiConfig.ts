import { DataSourceMode, ThemePreference } from '../types/testing';

const STORAGE_KEYS = {
  API_BASE_URL: 'testweb_api_base_url',
  DATA_MODE: 'testweb_data_mode',
  THEME: 'testweb_theme',
  USER_PROFILE: 'testweb_user_profile',
  PROJECT_SETTINGS: 'testweb_project_settings',
} as const;

export const DEFAULT_API_BASE_URL: string =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ||
  'http://localhost:8000';

export function getStoredApiBaseUrl(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.API_BASE_URL);
    return saved && saved.trim().length > 0 ? saved.trim() : DEFAULT_API_BASE_URL;
  } catch {
    return DEFAULT_API_BASE_URL;
  }
}

export function setStoredApiBaseUrl(url: string): void {
  try {
    localStorage.setItem(STORAGE_KEYS.API_BASE_URL, url.trim());
  } catch {
    // Ignore storage errors
  }
}

export function getStoredDataMode(): DataSourceMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.DATA_MODE);
    return saved === 'live' ? 'live' : 'demo';
  } catch {
    return 'demo';
  }
}

export function setStoredDataMode(mode: DataSourceMode): void {
  try {
    localStorage.setItem(STORAGE_KEYS.DATA_MODE, mode);
  } catch {
    // Ignore storage errors
  }
}

export function getStoredTheme(): ThemePreference {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    if (saved === 'dark' || saved === 'light' || saved === 'system') {
      return saved;
    }
    return 'dark';
  } catch {
    return 'dark';
  }
}

export function setStoredTheme(theme: ThemePreference): void {
  try {
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  } catch {
    // Ignore storage errors
  }
}

export { STORAGE_KEYS };
