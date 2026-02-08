/**
 * Vendor — dashboard with today's order stats.
 */
import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { orderAPI, vendorAPI } from '../../services';
import { Card, LoadingSpinner } from '../../components/common';
import { COLORS, SPACING } from '../../constants';
import { ORDER_STATUS } from '../../constants';

const VendorDashboardScreen = () => {
  const [orders, setOrders] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetch = useCallback(async () => {
    try {
      const [ordersRes, profileRes] = await Promise.all([
        orderAPI.getVendorOrders(),
        vendorAPI.getOwnProfile(),
      ]);
      setOrders(ordersRes.data?.data || []);
      setProfile(profileRes.data?.data || null);
    } catch {
      /* handled */
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetch();
    }, [fetch]),
  );

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  const today = new Date().toDateString();
  const todaysOrders = orders.filter(
    (o) => new Date(o.createdAt).toDateString() === today,
  );
  const pending = todaysOrders.filter(
    (o) =>
      o.status === ORDER_STATUS.PLACED || o.status === ORDER_STATUS.ACCEPTED,
  ).length;
  const preparing = todaysOrders.filter(
    (o) => o.status === ORDER_STATUS.PREPARING,
  ).length;
  const ready = todaysOrders.filter(
    (o) => o.status === ORDER_STATUS.READY,
  ).length;
  const revenue = todaysOrders.reduce((s, o) => s + (o.totalPrice || 0), 0);

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            fetch();
          }}
        />
      }
    >
      <Card style={styles.welcomeCard}>
        <Text style={styles.welcome}>
          Welcome, {profile?.businessName || 'Vendor'}
        </Text>
        <Text style={styles.status}>
          Status: {profile?.isActive ? '🟢 Open' : '🔴 Closed'}
        </Text>
      </Card>

      <Text style={styles.sectionTitle}>Today&apos;s Snapshot</Text>
      <View style={styles.statGrid}>
        <StatCard label="Pending" value={pending} color={COLORS.statusPlaced} />
        <StatCard label="Preparing" value={preparing} color={COLORS.statusPreparing} />
        <StatCard label="Ready" value={ready} color={COLORS.statusReady} />
        <StatCard label="Revenue" value={`₹${revenue}`} color={COLORS.primary} />
      </View>
    </ScrollView>
  );
};

const StatCard = ({ label, value, color }) => (
  <Card style={styles.statCard}>
    <Text style={[styles.statVal, { color }]}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </Card>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: SPACING.md },
  welcomeCard: { marginBottom: SPACING.md },
  welcome: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary },
  status: { fontSize: 14, color: COLORS.textSecondary, marginTop: SPACING.xs },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  statCard: { width: '47%', alignItems: 'center', paddingVertical: SPACING.md },
  statVal: { fontSize: 24, fontWeight: '800' },
  statLabel: { fontSize: 12, color: COLORS.textMuted, marginTop: 4 },
});

export default VendorDashboardScreen;
