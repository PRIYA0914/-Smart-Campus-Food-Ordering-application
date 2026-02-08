/**
 * Demand & analytics API service.
 */
import apiClient from './apiClient';

export const demandAPI = {
  // Vendor-scoped
  getVendorToday: (params) => apiClient.get('/demand/vendor/today', { params }),
  getVendorTrend: (params) => apiClient.get('/demand/vendor/trend', { params }),
  getVendorForecast: (params) => apiClient.get('/demand/forecast/vendor', { params }),
  getVendorHeatmap: (params) => apiClient.get('/demand/heatmap/vendor', { params }),
  getVendorPeaks: () => apiClient.get('/demand/peaks/vendor'),
  getVendorTrends: (params) => apiClient.get('/demand/trends/vendor', { params }),

  // Admin-scoped
  getPlatform: (params) => apiClient.get('/demand/platform', { params }),
  getPlatformForecast: (params) => apiClient.get('/demand/forecast/platform', { params }),
  getHeatmap: (params) => apiClient.get('/demand/heatmap', { params }),
  getPeaks: () => apiClient.get('/demand/peaks'),
  getPlatformTrends: (params) => apiClient.get('/demand/trends/platform', { params }),
};
