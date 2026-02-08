/**
 * Secure token storage using AsyncStorage.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  ACCESS_TOKEN: '@sc_access_token',
  REFRESH_TOKEN: '@sc_refresh_token',
  USER_DATA: '@sc_user_data',
};

export const getAccessToken = () => AsyncStorage.getItem(KEYS.ACCESS_TOKEN);
export const getRefreshToken = () => AsyncStorage.getItem(KEYS.REFRESH_TOKEN);

export const setTokens = async (accessToken, refreshToken) => {
  await AsyncStorage.multiSet([
    [KEYS.ACCESS_TOKEN, accessToken],
    [KEYS.REFRESH_TOKEN, refreshToken],
  ]);
};

export const getUserData = async () => {
  const raw = await AsyncStorage.getItem(KEYS.USER_DATA);
  return raw ? JSON.parse(raw) : null;
};

export const setUserData = (user) =>
  AsyncStorage.setItem(KEYS.USER_DATA, JSON.stringify(user));

export const clearAll = async () => {
  await AsyncStorage.multiRemove([
    KEYS.ACCESS_TOKEN,
    KEYS.REFRESH_TOKEN,
    KEYS.USER_DATA,
  ]);
};
