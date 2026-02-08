/**
 * Vendor — incoming orders list.
 */
import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { orderAPI } from '../../services';
import { Card, StatusBadge, LoadingSpinner, EmptyState } from '../../components/common';
import { COLORS, SPACING } from '../../constants';

const IncomingOrdersScreen = ({ navigation }) => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetch = useCallback(async () => {
    try {
      const res = await orderAPI.getVendorOrders();
      setOrders(res.data?.data || []);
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

  const renderOrder = ({ item }) => (
    <Card
      onPress={() =>
        navigation.navigate('OrderDetail', { orderId: item._id })
      }
    >
      <View style={styles.row}>
        <Text style={styles.student}>
          {item.student?.name || 'Student'}
        </Text>
        <StatusBadge status={item.status} />
      </View>
      <Text style={styles.items}>
        {(item.items || [])
          .map((i) => `${i.menuItem?.name || 'item'} ×${i.quantity}`)
          .join(', ')}
      </Text>
      <View style={styles.row}>
        <Text style={styles.total}>₹{item.totalPrice}</Text>
        <Text style={styles.date}>
          {new Date(item.createdAt).toLocaleTimeString()}
        </Text>
      </View>
    </Card>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={orders}
        keyExtractor={(item) => item._id}
        renderItem={renderOrder}
        contentContainerStyle={orders.length === 0 ? styles.emptyList : styles.list}
        ListEmptyComponent={
          <EmptyState
            title="No Orders"
            message="When students place orders, they'll appear here."
          />
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetch();
            }}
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
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  student: { fontSize: 16, fontWeight: '600', color: COLORS.textPrimary },
  items: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },
  total: { fontSize: 14, fontWeight: '700', color: COLORS.primary, marginTop: 4 },
  date: { fontSize: 12, color: COLORS.textMuted },
});

export default IncomingOrdersScreen;
