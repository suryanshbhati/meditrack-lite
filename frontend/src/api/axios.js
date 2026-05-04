import axios from 'axios';

const api = axios.create({
  // Uses environment variable in production
  // Falls back to localhost in development
  baseURL:         import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
});

// ─── Refresh state management ─────────────────────────────────
let isRefreshing = false;
let failedQueue  = [];

const processQueue = (error) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve();
  });
  failedQueue = [];
};

// ─── Helper: check if current page is auth page ───────────────
const isOnAuthPage = () => {
  const path = window.location.pathname;
  return (
    path === '/login'    ||
    path === '/register' ||
    path === '/'
  );
};

// ─── Response Interceptor ─────────────────────────────────────
api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    // These endpoints must NEVER trigger a refresh retry
    const isAuthEndpoint =
      originalRequest.url?.includes('/auth/login')         ||
      originalRequest.url?.includes('/auth/register')      ||
      originalRequest.url?.includes('/auth/refresh-token') ||
      originalRequest.url?.includes('/auth/logout')        ||
      originalRequest.url?.includes('/auth/me');
      // ↑ KEY FIX: /auth/me is now excluded from refresh attempts
      // When user has no session at all, /auth/me will 401
      // We should NOT try to refresh in that case
      // AuthContext handles /auth/me failure by setting user = null

    if (
      error.response?.status === 401 &&
      !originalRequest._retry          &&
      !isAuthEndpoint                   &&
      !isOnAuthPage()                   // ← KEY FIX: Don't refresh on login/register pages
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => api(originalRequest))
          .catch(err => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        await api.post('/auth/refresh-token');
        processQueue(null);
        return api(originalRequest);

      } catch (refreshError) {
        processQueue(refreshError);

        // Only redirect if NOT already on an auth page
        // This prevents the infinite reload loop
        if (!isOnAuthPage()) {
          window.location.href = '/login';
        }

        return Promise.reject(refreshError);

      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;