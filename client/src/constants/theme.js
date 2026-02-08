/**
 * App-wide color palette — single source of truth.
 *
 * Traffic-light capacity colors align with backend CAPACITY_LEVEL.
 */
export const COLORS = {
  // Brand
  primary: '#FF6B35',
  primaryLight: '#FF8C5A',
  primaryDark: '#E55A28',
  secondary: '#2EC4B6',
  secondaryLight: '#4DD4C8',

  // Neutrals
  background: '#F8F9FA',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F3F5',
  border: '#DEE2E6',
  borderLight: '#E9ECEF',

  // Text
  textPrimary: '#212529',
  textSecondary: '#6C757D',
  textMuted: '#ADB5BD',
  textInverse: '#FFFFFF',

  // Semantic
  success: '#40C057',
  warning: '#FFC107',
  error: '#EF4444',
  info: '#339AF0',

  // Capacity heatmap (matches backend CAPACITY_LEVEL)
  capacityIdle: '#CED4DA',
  capacityLow: '#40C057',
  capacityModerate: '#FFC107',
  capacityHigh: '#FF922B',
  capacityCritical: '#EF4444',

  // Order status
  statusPlaced: '#339AF0',
  statusAccepted: '#845EF7',
  statusPreparing: '#FF922B',
  statusReady: '#40C057',
  statusPickedUp: '#6C757D',
  statusCancelled: '#EF4444',
};

export const FONTS = {
  regular: { fontSize: 14, color: COLORS.textPrimary },
  small: { fontSize: 12, color: COLORS.textSecondary },
  heading: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary },
  subheading: { fontSize: 16, fontWeight: '600', color: COLORS.textPrimary },
  button: { fontSize: 16, fontWeight: '600', color: COLORS.textInverse },
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const RADIUS = {
  sm: 6,
  md: 10,
  lg: 16,
  xl: 24,
  full: 999,
};
