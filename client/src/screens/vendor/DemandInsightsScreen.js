/**
 * Vendor — demand forecast & analytics insights.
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

const DemandInsightsScreen = () => {
  const [forecast, setForecast] = useState(null);
  const [heatmap, setHeatmap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetch = useCallback(async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const [fcRes, hmRes] = await Promise.all([
        demandAPI.getVendorForecast(today).catch(() => null),
        demandAPI.getVendorHeatmap(today).catch(() => null),
      ]);
      setForecast(fcRes?.data?.data || null);
      setHeatmap(hmRes?.data?.data || null);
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
          onRefresh={() => {
            setRefreshing(true);
            fetch();
          }}
        />
      }
    >
      {/* Forecast */}
      <Text style={styles.sectionTitle}>Today&apos;s Forecast</Text>
      {forecast ? (
        <Card>
          <Text style={styles.forecastVal}>
            ~{forecast.predictedOrders ?? '—'} orders expected
          </Text>
          <Text style={styles.forecastMeta}>
            Confidence: {forecast.confidence ?? '—'}
          </Text>
        </Card>
      ) : (
        <Card>
          <Text style={styles.noData}>No forecast data yet.</Text>
        </Card>
      )}

      {/* Heatmap */}
      <Text style={styles.sectionTitle}>Capacity Heatmap</Text>
      {heatmap && heatmap.slots?.length > 0 ? (
        heatmap.slots.map((slot, idx) => (
          <Card key={idx}>
            <Text style={styles.slotLabel}>
              {slot.label || `${slot.startTime} – ${slot.endTime}`}
            </Text>
            <CapacityBar
              capacityPercent={slot.capacityPercent}
              level={slot.capacityLevel}
            />
          </Card>
        ))
      ) : (
        <EmptyState
          title="No Heatmap Data"
          message="Heatmap will populate once orders flow."
        />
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
  forecastVal: { fontSize: 20, fontWeight: '700', color: COLORS.primary },
  forecastMeta: { fontSize: 13, color: COLORS.textMuted, marginTop: 4 },
  noData: { color: COLORS.textMuted, textAlign: 'center' },
  slotLabel: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 4 },
});

export default DemandInsightsScreen;
