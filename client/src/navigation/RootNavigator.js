/**
 * Root navigator — role-based routing.
 * Unauthenticated → AuthStack
 * student → StudentTabs
 * vendor → VendorTabs
 * admin → AdminTabs
 */
import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { ROLES } from '../constants';
import { LoadingSpinner } from '../components/common';

import AuthStack from './AuthStack';
import StudentTabs from './StudentTabs';
import VendorTabs from './VendorTabs';
import AdminTabs from './AdminTabs';

// Linking configuration for web support
const linking = {
  prefixes: [],
  config: {
    screens: {
      Login: 'login',
      Register: 'register',
    },
  },
};

const RootNavigator = () => {
  const { isLoading, isAuthenticated, user } = useAuth();

  if (isLoading) {
    return (
      <View style={styles.loaderContainer}>
        <LoadingSpinner fullScreen />
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <NavigationContainer linking={linking}>
        <AuthStack />
      </NavigationContainer>
    );
  }

  const role = user?.role;

  return (
    <NavigationContainer linking={linking}>
      {role === ROLES.ADMIN && <AdminTabs />}
      {role === ROLES.VENDOR && <VendorTabs />}
      {role === ROLES.STUDENT && <StudentTabs />}
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loaderContainer: {
    flex: 1,
    minHeight: Platform.OS === 'web' ? '100vh' : undefined,
  },
});

export default RootNavigator;
