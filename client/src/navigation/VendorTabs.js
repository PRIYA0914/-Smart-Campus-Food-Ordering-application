/**
 * Vendor bottom tabs + nested stacks.
 */
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';
import { COLORS } from '../constants';

import VendorDashboardScreen from '../screens/vendor/VendorDashboardScreen';
import MenuManagementScreen from '../screens/vendor/MenuManagementScreen';
import IncomingOrdersScreen from '../screens/vendor/IncomingOrdersScreen';
import OrderDetailScreen from '../screens/student/OrderDetailScreen';
import DemandInsightsScreen from '../screens/vendor/DemandInsightsScreen';
import ProfileScreen from '../screens/shared/ProfileScreen';

const Tab = createBottomTabNavigator();
const OrderStack = createNativeStackNavigator();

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

const VendorOrderStack = () => (
  <OrderStack.Navigator screenOptions={headerOptions}>
    <OrderStack.Screen
      name="IncomingOrders"
      component={IncomingOrdersScreen}
      options={{ title: 'Orders' }}
    />
    <OrderStack.Screen
      name="OrderDetail"
      component={OrderDetailScreen}
      options={{ title: 'Order Details' }}
    />
  </OrderStack.Navigator>
);

const VendorTabs = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: COLORS.primary,
      tabBarInactiveTintColor: COLORS.textMuted,
      tabBarStyle: { backgroundColor: COLORS.surface },
    }}
  >
    <Tab.Screen
      name="Dashboard"
      component={VendorDashboardScreen}
      options={{
        tabBarIcon: tabIcon('📊'),
        headerShown: true,
        ...headerOptions,
        title: 'Dashboard',
      }}
    />
    <Tab.Screen
      name="Menu"
      component={MenuManagementScreen}
      options={{
        tabBarIcon: tabIcon('🍔'),
        headerShown: true,
        ...headerOptions,
        title: 'My Menu',
      }}
    />
    <Tab.Screen
      name="VOrders"
      component={VendorOrderStack}
      options={{ tabBarIcon: tabIcon('📋'), tabBarLabel: 'Orders' }}
    />
    <Tab.Screen
      name="Demand"
      component={DemandInsightsScreen}
      options={{
        tabBarIcon: tabIcon('📈'),
        headerShown: true,
        ...headerOptions,
        title: 'Demand Insights',
      }}
    />
    <Tab.Screen
      name="VProfile"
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

export default VendorTabs;
