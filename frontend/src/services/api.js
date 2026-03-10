import axios from "axios";

const rawBaseUrl = import.meta.env.VITE_API_URL?.trim();
const normalizedBaseUrl = rawBaseUrl
  ? rawBaseUrl.replace(/\/+$/, "")
  : "/api";
const API_BASE_URL = normalizedBaseUrl.endsWith("/api")
  ? normalizedBaseUrl
  : `${normalizedBaseUrl}/api`;

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Don't automatically redirect on 401 - let components handle authentication
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (username, password) =>
    api.post("/auth/login", { username, password }),
  register: (username, password, role) =>
    api.post("/auth/register", { username, password, role }),
  getUsers: () => api.get("/auth/users"),
  updateUser: (id, payload) => api.put(`/auth/users/${id}`, payload),
  deleteUser: (id) => api.delete(`/auth/users/${id}`),
  changePassword: (oldPassword, newPassword) =>
    api.post("/auth/change-password", { oldPassword, newPassword }),
};

// Nasabah API
export const nasabahAPI = {
  getAll: (page = 1, limit = 10, search = "") =>
    api.get("/nasabah", { params: { page, limit, search } }),
  getById: (id) => api.get(`/nasabah/${id}`),
  create: (data) => api.post("/nasabah", data),
  update: (id, data) => api.put(`/nasabah/${id}`, data),
  delete: (id) => api.delete(`/nasabah/${id}`),
  upload: (file) => {
    const formData = new FormData();
    formData.append("file", file);
    return api.post("/nasabah/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
};

// Template API
export const templateAPI = {
  getAll: () => api.get("/templates"),
  getById: (id) => api.get(`/templates/${id}`),
  create: (data) => api.post("/templates", data),
  update: (id, data) => api.put(`/templates/${id}`, data),
  delete: (id) => api.delete(`/templates/${id}`),
};

// Pesan API
export const pesanAPI = {
  getLogs: (page = 1, limit = 10, status = "", nasabah_id = "") =>
    api.get("/pesan/logs", { params: { page, limit, status, nasabah_id } }),
  getStats: () => api.get("/pesan/stats"),
  sendManual: (nasabah_id, template_id, custom_message) =>
    api.post("/pesan/send-manual", { nasabah_id, template_id, custom_message }),
  blast: (nasabah_ids, template_id) =>
    api.post("/pesan/blast", { nasabah_ids, template_id }),
  createCampaign: (nama_campaign, template_id, nasabah_ids) =>
    api.post("/pesan/campaign", { nama_campaign, template_id, nasabah_ids }),
  retryLog: (id) => api.post(`/pesan/logs/${id}/retry`),
};

// Device API
export const deviceAPI = {
  getStatuses: () => api.get("/devices"),
  getQr: () => api.get("/devices/qr"),
  init: (deviceId) => api.post(`/devices/${deviceId}/init`),
  restart: (deviceId) => api.post(`/devices/${deviceId}/restart`),
  disconnect: (deviceId) => api.post(`/devices/${deviceId}/disconnect`),
};

export const monitoringAPI = {
  getOverview: () => api.get("/monitoring/overview"),
  getHealth: () => api.get("/monitoring/health"),
  getAuditLogs: (page = 1, limit = 20) =>
    api.get("/monitoring/audit-logs", { params: { page, limit } }),
};

export const janjiBayarAPI = {
  getAll: (page = 1, limit = 20, status = "", nasabah_id = "") =>
    api.get("/janji-bayar", { params: { page, limit, status, nasabah_id } }),
  getFollowupLogs: (page = 1, limit = 20, status = "") =>
    api.get("/janji-bayar/followup-logs", { params: { page, limit, status } }),
  retryFollowupLog: (id) => api.post(`/janji-bayar/followup-logs/${id}/retry`),
  create: (payload) => api.post("/janji-bayar", payload),
  update: (id, payload) => api.put(`/janji-bayar/${id}`, payload),
  delete: (id) => api.delete(`/janji-bayar/${id}`),
};

export const dncAPI = {
  getAll: (search = "") => api.get("/dnc", { params: { search } }),
  create: (payload) => api.post("/dnc", payload),
  delete: (id) => api.delete(`/dnc/${id}`),
};

export const schedulerAPI = {
  getAll: (status = "") => api.get("/scheduler", { params: { status } }),
  create: (payload) => api.post("/scheduler", payload),
  cancel: (id) => api.post(`/scheduler/${id}/cancel`),
};

export default api;
