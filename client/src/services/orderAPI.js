/**
 * Order API service.
 */
import apiClient from './apiClient';

export const orderAPI = {
  place: (data) => apiClient.post('/orders', data),
  getStudentOrders: (params) => apiClient.get('/orders/mine', { params }),
  getVendorOrders: (params) => apiClient.get('/orders/vendor', { params }),
  getById: (id) => apiClient.get(`/orders/${id}`),
  updateStatus: (id, status) => apiClient.patch(`/orders/${id}/status`, { status }),
  cancel: (id) => apiClient.patch(`/orders/${id}/cancel`),
};
