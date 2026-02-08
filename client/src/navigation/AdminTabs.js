/**
 * Admin bottom tabs + nested stacks.
 */
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';
import { COLORS } from '../constants';

import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import VendorManagementScreen from '../screens/admin/VendorManagementScreen';
import TimeSlotManagementScreen from '../screens/admin/TimeSlotManagementScreen';
import PlatformAnalyticsScreen from '../screens/admin/PlatformAnalyticsScreen';
import ProfileScreen from '../screens/shared/ProfileScreen';

const Tab = createBottomTabNavigator();
const VendorStack = createNativeStackNavigator();

const headerOptions = {
  headerStyle: { backgroundColor: COLORS.surface },
  headerTintColor: COLORS.textPrimary,
  headerTitleStyle: { fontWeight: '600' },
  contentStyle: { backgroundColor: COLORS.background },
};

const tabIcon = (label) =>
  function TabIcon({ color }) {
    return <Text style={{ color, fontSize: 20 }}>{label}</Text>;
  };

const AdminVendorStack = () => (
  <VendorStack.Navigator screenOptions={headerOptions}>
    <VendorStack.Screen
      name="VendorList"
      component={VendorManagementScreen}
      options={{ title: 'Manage Vendors' }}
    />
  </VendorStack.Navigator>
);

const AdminTabs = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: COLORS.primary,
      tabBarInactiveTintColor: COLORS.textMuted,
      tabBarStyle: { backgroundColor: COLORS.surface },
    }}
  >
    <Tab.Screen
      name="ADashboard"
      component={AdminDashboardScreen}
      options={{
        tabBarIcon: tabIcon('🏠'),
        tabBarLabel: 'Home',
        headerShown: true,
        ...headerOptions,
        title: 'Admin Dashboard',
      }}
    />
    <Tab.Screen
      name="Vendors"
      component={AdminVendorStack}
      options={{ tabBarIcon: tabIcon('🏪'), tabBarLabel: 'Vendors' }}
    />
    <Tab.Screen
      name="TimeSlots"
      component={TimeSlotManagementScreen}
      options={{
        tabBarIcon: tabIcon('🕐'),
        tabBarLabel: 'Slots',
        headerShown: true,
        ...headerOptions,
        title: 'Time Slots',
      }}
    />
    <Tab.Screen
      name="Analytics"
      component={PlatformAnalyticsScreen}
      options={{
        tabBarIcon: tabIcon('📈'),
        headerShown: true,
        ...headerOptions,
        title: 'Analytics',
      }}
    />
    <Tab.Screen
      name="AProfile"
      component={ProfileScreen}
      options={{
        tabBarIcon: tabIcon('👤'),
        tabBarLabel: 'Profile',
        headerShown: true,
        ...headerOptions,
        title: 'Profile',
      }}
    />
  </Tab.Navigator>
);

export default AdminTabs;
