/**
 * Admin — dashboard with platform-wide stats.
 */
import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { vendorAPI, timeSlotAPI, demandAPI } from '../../services';
import { Card, LoadingSpinner } from '../../components/common';
import { COLORS, SPACING } from '../../constants';

const AdminDashboardScreen = () => {
  const [stats, setStats] = useState({ vendors: 0, slots: 0 });
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetch = useCallback(async () => {
    try {
      const [vRes, sRes, smRes] = await Promise.all([
        vendorAPI.listAll().catch(() => ({ data: { data: [] } })),
        timeSlotAPI.listAll().catch(() => ({ data: { data: [] } })),
        demandAPI.getPlatformSummary(new Date().toISOString().split('T')[0]).catch(() => null),
      ]);
      setStats({
        vendors: (vRes.data?.data || []).length,
        slots: (sRes.data?.data || []).length,
      });
      setSummary(smRes?.data?.data || null);
    } catch {
      /* handled */
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { fetch(); }, [fetch]));

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetch(); }} />
      }
    >
      <Text style={styles.heading}>Platform Overview</Text>
      <View style={styles.grid}>
        <StatCard label="Vendors" value={stats.vendors} color={COLORS.primary} />
        <StatCard label="Time Slots" value={stats.slots} color={COLORS.secondary} />
        <StatCard
          label="Today Orders"
          value={summary?.totalOrders ?? '—'}
          color={COLORS.statusAccepted}
        />
        <StatCard
          label="Today Revenue"
          value={summary?.totalRevenue != null ? `₹${summary.totalRevenue}` : '—'}
          color={COLORS.success}
        />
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
  heading: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  statCard: { width: '47%', alignItems: 'center', paddingVertical: SPACING.md },
  statVal: { fontSize: 26, fontWeight: '800' },
  statLabel: { fontSize: 12, color: COLORS.textMuted, marginTop: 4 },
});

export default AdminDashboardScreen;
