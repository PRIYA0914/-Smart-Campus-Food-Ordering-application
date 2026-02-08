/**
 * Vendor API service.
 */
import apiClient from './apiClient';

export const vendorAPI = {
  listActive: (params) => apiClient.get('/vendors', { params }),
  getById: (id) => apiClient.get(`/vendors/${id}`),
  getOwnProfile: () => apiClient.get('/vendors/me/profile'),
  create: (data) => apiClient.post('/vendors', data),
  update: (id, data) => apiClient.put(`/vendors/${id}`, data),
  setStatus: (id, isActive) => apiClient.patch(`/vendors/${id}/status`, { isActive }),
  listAll: (params) => apiClient.get('/vendors/all/list', { params }),
  getMenu: (vendorId) => apiClient.get(`/vendors/${vendorId}/menu`),
};
