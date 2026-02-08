/**
 * Menu API service.
 */
import apiClient from './apiClient';

export const menuAPI = {
  getOwnMenu: () => apiClient.get('/menu/mine'),
  addItem: (data) => apiClient.post('/menu', data),
  updateItem: (itemId, data) => apiClient.put(`/menu/${itemId}`, data),
  deleteItem: (itemId) => apiClient.delete(`/menu/${itemId}`),
};
