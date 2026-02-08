/**
 * Student — list own orders.
 */
import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { orderAPI } from '../../services';
import { Card, StatusBadge, LoadingSpinner, EmptyState } from '../../components/common';
import { COLORS, SPACING } from '../../constants';

const MyOrdersScreen = ({ navigation }) => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetch = useCallback(async () => {
    try {
      const res = await orderAPI.getStudentOrders();
      setOrders(res.data?.data || []);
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

  const renderOrder = ({ item }) => (
    <Card
      onPress={() =>
        navigation.navigate('OrderDetail', { orderId: item._id })
      }
    >
      <View style={styles.row}>
        <Text style={styles.vendor}>
          {item.vendor?.businessName || 'Vendor'}
        </Text>
        <StatusBadge status={item.status} />
      </View>
      <Text style={styles.total}>₹{item.totalPrice}</Text>
      <Text style={styles.date}>
        {new Date(item.createdAt).toLocaleString()}
      </Text>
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
            title="No Orders Yet"
            message="Browse vendors and place your first order!"
          />
        }
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetch(); }} />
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
  vendor: { fontSize: 16, fontWeight: '600', color: COLORS.textPrimary },
  total: { fontSize: 14, fontWeight: '700', color: COLORS.primary, marginTop: 4 },
  date: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
});

export default MyOrdersScreen;
