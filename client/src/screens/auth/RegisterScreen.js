/**
 * Register screen.
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { Button, TextInput } from '../../components/common';
import { COLORS, SPACING, ROLES } from '../../constants';

const ROLE_OPTIONS = [
  { label: 'Student', value: ROLES.STUDENT },
  { label: 'Vendor', value: ROLES.VENDOR },
];

const RegisterScreen = ({ navigation }) => {
  const { register } = useAuth();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: ROLES.STUDENT,
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const setField = (key) => (val) =>
    setForm((prev) => ({ ...prev, [key]: val }));

  const validate = () => {
    const e = {};
    if (!form.name.trim()) {
      e.name = 'Name is required';
    }
    if (!form.email.trim()) {
      e.email = 'Email is required';
    }
    if (form.password.length < 8) {
      e.password = 'Minimum 8 characters';
    }
    if (form.password !== form.confirmPassword) {
      e.confirmPassword = 'Passwords do not match';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) {
      return;
    }
    setLoading(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        role: form.role,
      });
    } catch (err) {
      setErrors({ general: err.message || 'Registration failed' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        {errors.general && (
          <Text style={styles.errorBanner}>{errors.general}</Text>
        )}

        <TextInput
          label="Full Name"
          placeholder="John Doe"
          value={form.name}
          onChangeText={setField('name')}
          error={errors.name}
        />

        <TextInput
          label="Email"
          placeholder="you@campus.edu"
          value={form.email}
          onChangeText={setField('email')}
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <TextInput
          label="Password"
          placeholder="Min 8 characters"
          value={form.password}
          onChangeText={setField('password')}
          error={errors.password}
          secureTextEntry
        />

        <TextInput
          label="Confirm Password"
          placeholder="Re-enter password"
          value={form.confirmPassword}
          onChangeText={setField('confirmPassword')}
          error={errors.confirmPassword}
          secureTextEntry
        />

        <View style={styles.roleRow}>
          <Text style={styles.roleLabel}>I am a:</Text>
          <View style={styles.roleOptions}>
            {ROLE_OPTIONS.map((opt) => (
              <Text
                key={opt.value}
                style={[
                  styles.rolePill,
                  form.role === opt.value && styles.rolePillActive,
                ]}
                onPress={() => setField('role')(opt.value)}
              >
                {opt.label}
              </Text>
            ))}
          </View>
        </View>

        <Button
          title="Create Account"
          onPress={handleRegister}
          loading={loading}
          style={styles.button}
        />

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <Text style={styles.link} onPress={() => navigation.goBack()}>
            Log In
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  errorBanner: {
    color: COLORS.error,
    textAlign: 'center',
    marginBottom: SPACING.md,
    fontSize: 14,
    fontWeight: '500',
  },
  roleRow: {
    marginBottom: SPACING.md,
  },
  roleLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  roleOptions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  rolePill: {
    paddingVertical: 8,
    paddingHorizontal: SPACING.md,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.textSecondary,
    overflow: 'hidden',
  },
  rolePillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
    color: COLORS.textInverse,
  },
  button: {
    marginTop: SPACING.sm,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: SPACING.lg,
  },
  footerText: {
    color: COLORS.textSecondary,
  },
  link: {
    color: COLORS.primary,
    fontWeight: '600',
  },
});

export default RegisterScreen;
