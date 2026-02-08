/**
 * Themed text input with label and error display.
 */
import React from 'react';
import { View, Text, TextInput as RNTextInput, StyleSheet } from 'react-native';
import { COLORS, SPACING, RADIUS } from '../../constants';

export const TextInput = ({
  label,
  error,
  containerStyle,
  ...inputProps
}) => (
  <View style={[styles.container, containerStyle]}>
    {label && <Text style={styles.label}>{label}</Text>}
    <RNTextInput
      style={[styles.input, error && styles.inputError]}
      placeholderTextColor={COLORS.textMuted}
      {...inputProps}
    />
    {error && <Text style={styles.error}>{error}</Text>}
  </View>
);

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.md,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    fontSize: 16,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.surface,
  },
  inputError: {
    borderColor: COLORS.error,
  },
  error: {
    fontSize: 12,
    color: COLORS.error,
    marginTop: SPACING.xs,
  },
});
