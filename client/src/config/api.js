/**
 * API configuration.
 */
import { Platform } from 'react-native';

// Platform-specific API URLs
// - Web: localhost works directly
// - Android emulator: 10.0.2.2 maps to host localhost
// - iOS simulator: localhost works
// - Physical device: use your machine's local IP
const getBaseUrl = () => {
  if (Platform.OS === 'web') {
    return 'http://localhost:5000/api/v1';
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:5000/api/v1';
  }
  // iOS simulator or physical device
  return 'http://localhost:5000/api/v1';
};

export const API_CONFIG = {
  BASE_URL: getBaseUrl(),
  TIMEOUT: 15000,
};
