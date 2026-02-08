/**
 * Login screen.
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
import { COLORS, SPACING } from '../../constants';

const LoginScreen = ({ navigation }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!email.trim()) {
      e.email = 'Email is required';
    }
    if (!password) {
      e.password = 'Password is required';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleLogin = async () => {
    if (!validate()) {
      return;
    }
    setLoading(true);
    try {
      const result = await login(email.trim().toLowerCase(), password);
      if (!result.success) {
        setErrors({ general: result.message || 'Login failed' });
      }
    } catch (err) {
      setErrors({ general: err.message || 'Login failed' });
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
        <View style={styles.header}>
          <Text style={styles.brand}>🍽️ Smart Campus</Text>
          <Text style={styles.subtitle}>Food Chain</Text>
        </View>

        {errors.general && (
          <Text style={styles.errorBanner}>{errors.general}</Text>
        )}

        <TextInput
          label="Email"
          placeholder="you@campus.edu"
          value={email}
          onChangeText={setEmail}
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <TextInput
          label="Password"
          placeholder="Enter password"
          value={password}
          onChangeText={setPassword}
          error={errors.password}
          secureTextEntry
        />

        <Button
          title="Log In"
          onPress={handleLogin}
          loading={loading}
          style={styles.button}
        />

        <View style={styles.footer}>
          <Text style={styles.footerText}>Don&apos;t have an account? </Text>
          <Text
            style={styles.link}
            onPress={() => navigation.navigate('Register')}
          >
            Register
          </Text>
        </View>

        {/* Quick Login for Development */}
        {__DEV__ && (
          <View style={styles.devSection}>
            <Text style={styles.devTitle}>Quick Login (Dev)</Text>
            <View style={styles.devButtons}>
              <Text
                style={styles.devLink}
                onPress={() => {
                  setEmail('student@university.edu');
                  setPassword('password');
                }}
              >
                Student
              </Text>
              <Text
                style={styles.devLink}
                onPress={() => {
                  setEmail('vendor@university.edu');
                  setPassword('password');
                }}
              >
                Vendor
              </Text>
              <Text
                style={styles.devLink}
                onPress={() => {
                  setEmail('admin@university.edu');
                  setPassword('password');
                }}
              >
                Admin
              </Text>
            </View>
          </View>
        )}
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
  header: {
    alignItems: 'center',
    marginBottom: SPACING.xl * 2,
  },
  brand: {
    fontSize: 32,
    fontWeight: '700',
    color: COLORS.primary,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  errorBanner: {
    color: COLORS.error,
    textAlign: 'center',
    marginBottom: SPACING.md,
    fontSize: 14,
    fontWeight: '500',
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
  devSection: {
    marginTop: SPACING.xl,
    padding: SPACING.md,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 8,
    alignItems: 'center',
  },
  devTitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: SPACING.sm,
  },
  devButtons: {
    flexDirection: 'row',
    gap: SPACING.lg,
  },
  devLink: {
    color: COLORS.secondary,
    fontWeight: '600',
    fontSize: 14,
  },
});

export default LoginScreen;
