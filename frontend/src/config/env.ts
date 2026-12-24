const { VITE_API_BASE_URL, VITE_USE_MOCK_API } = import.meta.env;

export const API_BASE_URL = (VITE_API_BASE_URL?.trim() || 'http://localhost:8080/api').replace(
  /\/+$/,
  '',
);
export const USE_MOCK_API = VITE_USE_MOCK_API !== 'false';
