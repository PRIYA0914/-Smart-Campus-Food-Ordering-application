/**
 * Admin — manage vendors (list, toggle status).
 */
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Switch,
  RefreshControl,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { vendorAPI } from '../../services';
import { Card, LoadingSpinner, EmptyState } from '../../components/common';
import { COLORS, SPACING } from '../../constants';

const VendorManagementScreen = () => {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetch = useCallback(async () => {
    try {
      const res = await vendorAPI.listAll();
      setVendors(res.data?.data || []);
    } catch {
      /* handled */
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { fetch(); }, [fetch]));

  const toggleStatus = async (vendor) => {
    try {
      await vendorAPI.setStatus(vendor._id, { isActive: !vendor.isActive });
      fetch();
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to update status');
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  const renderVendor = ({ item }) => (
    <Card>
      <View style={styles.row}>
        <View style={styles.info}>
          <Text style={styles.name}>{item.businessName}</Text>
          <Text style={styles.owner}>{item.owner?.name || '—'}</Text>
          <Text style={styles.meta}>
            📍 {item.location || 'Campus'} · {item.isActive ? '🟢 Open' : '🔴 Closed'}
          </Text>
        </View>
        <Switch
          value={item.isActive}
          onValueChange={() => toggleStatus(item)}
          trackColor={{ true: COLORS.success }}
        />
      </View>
    </Card>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={vendors}
        keyExtractor={(i) => i._id}
        renderItem={renderVendor}
        contentContainerStyle={vendors.length === 0 ? styles.emptyList : styles.list}
        ListEmptyComponent={
          <EmptyState
            title="No Vendors"
            message="Vendors will appear once they register."
          />
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); fetch(); }}
          />
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: SPACING.md },
  emptyList: { flex: 1, padding: SPACING.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  info: { flex: 1, marginRight: SPACING.md },
  name: { fontSize: 16, fontWeight: '600', color: COLORS.textPrimary },
  owner: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  meta: { fontSize: 12, color: COLORS.textMuted, marginTop: 4 },
});

export default VendorManagementScreen;
