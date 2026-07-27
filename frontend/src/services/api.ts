import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000/api";

export const api = axios.create({ baseURL: API_BASE_URL });

// In-memory access token (not persisted) — refreshToken is what's persisted
// (see authService), and a fresh access token is fetched with it on reload.
let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

// If a request fails with 401, try refreshing the access token once and
// retrying the original request. If the refresh itself fails, give up and
// let the caller (AuthContext) handle logging the user out.
let refreshPromise: Promise<string> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry && originalRequest.url !== "/auth/refresh") {
      originalRequest._retry = true;

      try {
        if (!refreshPromise) {
          refreshPromise = refreshAccessToken();
        }
        const newAccessToken = await refreshPromise;
        refreshPromise = null;

        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        refreshPromise = null;
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

async function refreshAccessToken(): Promise<string> {
  const refreshToken = window.localStorage.getItem("refreshToken");
  if (!refreshToken) throw new Error("No refresh token available");

  const { data } = await axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken });
  setAccessToken(data.accessToken);
  window.localStorage.setItem("refreshToken", data.refreshToken);
  return data.accessToken;
}
