/**
 * Admin — platform-wide analytics (heatmap + peaks + trends).
 */
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { demandAPI } from '../../services';
import { Card, CapacityBar, LoadingSpinner, EmptyState } from '../../components/common';
import { COLORS, SPACING } from '../../constants';

const PlatformAnalyticsScreen = () => {
  const [heatmap, setHeatmap] = useState(null);
  const [peaks, setPeaks] = useState(null);
  const [trends, setTrends] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetch = useCallback(async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const [hmRes, pkRes, trRes] = await Promise.all([
        demandAPI.getPlatformHeatmap(today).catch(() => null),
        demandAPI.getPlatformPeaks(today).catch(() => null),
        demandAPI.getPlatformTrend().catch(() => null),
      ]);
      setHeatmap(hmRes?.data?.data || null);
      setPeaks(pkRes?.data?.data || null);
      setTrends(trRes?.data?.data || null);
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
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => { setRefreshing(true); fetch(); }}
        />
      }
    >
      {/* Capacity Heatmap */}
      <Text style={styles.sectionTitle}>Capacity Heatmap</Text>
      {heatmap?.vendors?.length > 0 ? (
        heatmap.vendors.map((v, vi) => (
          <Card key={vi}>
            <Text style={styles.vendorName}>{v.businessName}</Text>
            {(v.slots || []).map((s, si) => (
              <View key={si} style={styles.slotRow}>
                <Text style={styles.slotLabel}>
                  {s.label || `${s.startTime}–${s.endTime}`}
                </Text>
                <CapacityBar
                  capacityPercent={s.capacityPercent}
                  level={s.capacityLevel}
                />
              </View>
            ))}
          </Card>
        ))
      ) : (
        <EmptyState title="No heatmap data" />
      )}

      {/* Peak Detection */}
      <Text style={styles.sectionTitle}>Peak Alerts</Text>
      {peaks?.alerts?.length > 0 ? (
        peaks.alerts.map((a, i) => (
          <Card key={i}>
            <Text style={styles.peakType}>
              {a.type === 'chronic' ? '🔥 Chronic' : '⚡ Emerging'}
            </Text>
            <Text style={styles.peakDetail}>{a.message || JSON.stringify(a)}</Text>
          </Card>
        ))
      ) : (
        <Card>
          <Text style={styles.noData}>No peak alerts right now.</Text>
        </Card>
      )}

      {/* Trend Analysis */}
      <Text style={styles.sectionTitle}>Order Trend</Text>
      {trends ? (
        <Card>
          <Text style={styles.trendVal}>
            Slope: {trends.slope?.toFixed(2) ?? '—'}
          </Text>
          <Text style={styles.trendMeta}>
            {trends.direction === 'up'
              ? '📈 Upward trend'
              : trends.direction === 'down'
                ? '📉 Downward trend'
                : '➡️ Stable'}
          </Text>
        </Card>
      ) : (
        <Card>
          <Text style={styles.noData}>Not enough data for trend analysis.</Text>
        </Card>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: SPACING.md },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  vendorName: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 4 },
  slotRow: { marginBottom: SPACING.sm },
  slotLabel: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 2 },
  peakType: { fontSize: 14, fontWeight: '700', color: COLORS.error },
  peakDetail: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },
  trendVal: { fontSize: 18, fontWeight: '700', color: COLORS.primary },
  trendMeta: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },
  noData: { color: COLORS.textMuted, textAlign: 'center' },
});

export default PlatformAnalyticsScreen;
