/**
 * Capacity level indicator bar.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, SPACING, RADIUS, CAPACITY_LABELS } from '../../constants';

const LEVEL_COLORS = {
  idle: COLORS.capacityIdle,
  low: COLORS.capacityLow,
  moderate: COLORS.capacityModerate,
  high: COLORS.capacityHigh,
  critical: COLORS.capacityCritical,
};

export const CapacityBar = ({ capacityPercent, level, showLabel = true }) => {
  const color = LEVEL_COLORS[level] || COLORS.capacityIdle;
  const percent = capacityPercent ?? 0;

  return (
    <View style={styles.container}>
      <View style={styles.barBackground}>
        <View style={[styles.barFill, { width: `${Math.min(percent, 100)}%`, backgroundColor: color }]} />
      </View>
      {showLabel && (
        <View style={styles.labelRow}>
          <Text style={[styles.label, { color }]}>
            {CAPACITY_LABELS[level] || level}
          </Text>
          <Text style={styles.percent}>{percent}%</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: SPACING.xs,
  },
  barBackground: {
    height: 8,
    backgroundColor: COLORS.borderLight,
    borderRadius: RADIUS.sm,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: RADIUS.sm,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
  },
  percent: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
});
