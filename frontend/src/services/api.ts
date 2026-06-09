import axios from 'axios';

const API_BASE_URL = '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor for logging
api.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('API Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    console.error('API Response Error:', error);

    // Auto-retry on network errors (3 attempts)
    if (!error.response && !originalRequest._retry) {
      originalRequest._retry = true;
      originalRequest._retryCount = (originalRequest._retryCount || 0) + 1;

      if (originalRequest._retryCount <= 3) {
        console.log(`Retrying request (attempt ${originalRequest._retryCount})...`);
        return api(originalRequest);
      }
    }

    return Promise.reject(error);
  }
);

// Photos API
export const photosApi = {
  getAll: (page = 1, limit = 50) =>
    api.get(`/photos?page=${page}&limit=${limit}`),

  getById: (id: number) =>
    api.get(`/photos/${id}`),

  upload: (formData: FormData) => {
    return axios.post(`${API_BASE_URL}/photos/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120000 // 2 minutes for large uploads
    });
  },

  download: (id: number) =>
    api.get(`/photos/${id}/download`, { responseType: 'blob' }),

  downloadMultiple: (ids: number[]) =>
    api.get(`/photos/download?ids=${ids.join(',')}`, { responseType: 'blob' }),

  delete: (id: number) =>
    api.delete(`/photos/${id}`),

  restore: (id: number) =>
    api.patch(`/photos/${id}/restore`),

  permanentDelete: (id: number) =>
    api.delete(`/photos/${id}/permanent`)
};

// Trash API
export const trashApi = {
  getAll: (page = 1, limit = 50) =>
    api.get(`/trash?page=${page}&limit=${limit}`),

  empty: () =>
    api.delete('/trash/empty')
};

// System API
export const systemApi = {
  getHealth: () =>
    api.get('/health'),

  getStats: () =>
    api.get('/stats')
};

export default api;
