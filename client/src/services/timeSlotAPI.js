/**
 * Time slot API service.
 */
import apiClient from './apiClient';

export const timeSlotAPI = {
  listActive: () => apiClient.get('/timeslots'),
  listAll: () => apiClient.get('/timeslots/all/list'),
  getById: (id) => apiClient.get(`/timeslots/${id}`),
  create: (data) => apiClient.post('/timeslots', data),
  update: (id, data) => apiClient.put(`/timeslots/${id}`, data),
  remove: (id) => apiClient.delete(`/timeslots/${id}`),
};
