/**
 * Order status badge with color coding.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, SPACING, RADIUS, STATUS_LABELS, ORDER_STATUS } from '../../constants';

const STATUS_COLORS = {
  [ORDER_STATUS.PLACED]: COLORS.statusPlaced,
  [ORDER_STATUS.ACCEPTED]: COLORS.statusAccepted,
  [ORDER_STATUS.PREPARING]: COLORS.statusPreparing,
  [ORDER_STATUS.READY]: COLORS.statusReady,
  [ORDER_STATUS.PICKED_UP]: COLORS.statusPickedUp,
  [ORDER_STATUS.CANCELLED]: COLORS.statusCancelled,
};

export const StatusBadge = ({ status }) => {
  const color = STATUS_COLORS[status] || COLORS.textMuted;
  return (
    <View style={[styles.badge, { backgroundColor: `${color}18` }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.text, { color }]}>
        {STATUS_LABELS[status] || status}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.full,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: SPACING.xs,
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
  },
});
