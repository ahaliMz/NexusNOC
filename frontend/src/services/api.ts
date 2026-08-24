import axios from 'axios'

const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:8000/api/v1'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Attach JWT token if stored
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('nexus_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export const authService = {
  login: (data: any) => api.post('/auth/login', data),
  register: (data: any) => api.post('/auth/register', data),
  getProfile: () => api.get('/auth/me'),
}

export const deviceService = {
  getAll: () => api.get('/devices'),
  getById: (id: string) => api.get(`/devices/${id}`),
  create: (data: any) => api.post('/devices', data),
  update: (id: string, data: any) => api.put(`/devices/${id}`, data),
  delete: (id: string) => api.delete(`/devices/${id}`),
  testConnection: (id: string) => api.post(`/devices/${id}/test-connection`),
}

export const discoveryService = {
  startScan: (subnet: string) => api.post('/discovery/scan', { subnet }),
  getScanStatus: (scanId: string) => api.get(`/discovery/scan/${scanId}`),
  getResults: (scanId: string) => api.get(`/discovery/results/${scanId}`),
}

export const configService = {
  previewModule: (data: { module: string; vendor: string; params: any }) => api.post('/config/preview/module', data),
  previewVlan: (data: any) => api.post('/config/preview/vlan', data),
  previewRouting: (data: any) => api.post('/config/preview/routing', data),
  previewFirewall: (data: any) => api.post('/config/preview/firewall', data),
  listConfigs: (deviceId?: string) => api.get('/config/list', { params: { device_id: deviceId } }),
  saveAndDeploy: (data: any) => api.post('/config/save', data),
  deploy: (configId: string) => api.post(`/config/deploy/${configId}`),
  rollback: (configId: string) => api.post(`/config/rollback/${configId}`),
  getAuditLogs: (limit = 50) => api.get('/config/audit-logs', { params: { limit } }),
}

export const monitoringService = {
  getOverview: () => api.get('/monitoring/overview'),
  getDeviceMetrics: (deviceId: string) => api.get(`/monitoring/device/${deviceId}`),
  pingDevice: (deviceId: string) => api.post(`/monitoring/ping/${deviceId}`),
}

export const aiService = {
  generateConfig: (data: { prompt: string; vendor: string; device_type?: string; context?: any }) =>
    api.post('/ai/generate-config', data),
  troubleshoot: (data: { issue: string; logs?: string; device_info?: any }) =>
    api.post('/ai/troubleshoot', data),
  chat: (data: { message: string; history?: any[] }) =>
    api.post('/ai/chat', data),
}

export default api
