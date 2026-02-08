/**
 * Student — browse active vendors.
 */
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { vendorAPI } from '../../services';
import { Card, LoadingSpinner, EmptyState } from '../../components/common';
import { COLORS, SPACING } from '../../constants';

const VendorListScreen = ({ navigation }) => {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchVendors = useCallback(async () => {
    try {
      const res = await vendorAPI.listActive();
      setVendors(res.data?.data || []);
    } catch {
      /* toast handled by interceptor */
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchVendors();
    }, [fetchVendors]),
  );

  const handleRefresh = () => {
    setRefreshing(true);
    fetchVendors();
  };

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  const renderVendor = ({ item }) => (
    <Card
      onPress={() =>
        navigation.navigate('VendorMenu', {
          vendorId: item._id,
          vendorName: item.businessName,
        })
      }
    >
      <Text style={styles.vendorName}>{item.businessName}</Text>
      {item.description ? (
        <Text style={styles.description} numberOfLines={2}>
          {item.description}
        </Text>
      ) : null}
      <Text style={styles.meta}>
        📍 {item.location || 'Campus'}
      </Text>
    </Card>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={vendors}
        keyExtractor={(item) => item._id}
        renderItem={renderVendor}
        contentContainerStyle={vendors.length === 0 ? styles.emptyList : styles.list}
        ListEmptyComponent={
          <EmptyState
            title="No Vendors Open"
            message="Check back later — vendors update their availability regularly."
          />
        }
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: SPACING.md },
  emptyList: { flex: 1, padding: SPACING.md },
  vendorName: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  description: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  meta: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
});

export default VendorListScreen;
