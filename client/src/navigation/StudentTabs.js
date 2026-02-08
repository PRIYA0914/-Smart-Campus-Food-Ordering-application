/**
 * Student bottom tabs + nested stacks.
 */
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';
import { COLORS } from '../constants';

import VendorListScreen from '../screens/student/VendorListScreen';
import VendorMenuScreen from '../screens/student/VendorMenuScreen';
import PlaceOrderScreen from '../screens/student/PlaceOrderScreen';
import MyOrdersScreen from '../screens/student/MyOrdersScreen';
import OrderDetailScreen from '../screens/student/OrderDetailScreen';
import ProfileScreen from '../screens/shared/ProfileScreen';

const Tab = createBottomTabNavigator();
const BrowseStack = createNativeStackNavigator();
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

const BrowseStackScreen = () => (
  <BrowseStack.Navigator screenOptions={headerOptions}>
    <BrowseStack.Screen
      name="VendorList"
      component={VendorListScreen}
      options={{ title: 'Vendors' }}
    />
    <BrowseStack.Screen
      name="VendorMenu"
      component={VendorMenuScreen}
      options={{ title: 'Menu' }}
    />
    <BrowseStack.Screen
      name="PlaceOrder"
      component={PlaceOrderScreen}
      options={{ title: 'Place Order' }}
    />
  </BrowseStack.Navigator>
);

const OrderStackScreen = () => (
  <OrderStack.Navigator screenOptions={headerOptions}>
    <OrderStack.Screen
      name="MyOrders"
      component={MyOrdersScreen}
      options={{ title: 'My Orders' }}
    />
    <OrderStack.Screen
      name="OrderDetail"
      component={OrderDetailScreen}
      options={{ title: 'Order Details' }}
    />
  </OrderStack.Navigator>
);

const StudentTabs = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: COLORS.primary,
      tabBarInactiveTintColor: COLORS.textMuted,
      tabBarStyle: { backgroundColor: COLORS.surface },
    }}
  >
    <Tab.Screen
      name="Browse"
      component={BrowseStackScreen}
      options={{ tabBarIcon: tabIcon('🍽️') }}
    />
    <Tab.Screen
      name="Orders"
      component={OrderStackScreen}
      options={{ tabBarIcon: tabIcon('📋') }}
    />
    <Tab.Screen
      name="Profile"
      component={ProfileScreen}
      options={{
        tabBarIcon: tabIcon('👤'),
        headerShown: true,
        ...headerOptions,
        title: 'Profile',
      }}
    />
  </Tab.Navigator>
);

export default StudentTabs;
