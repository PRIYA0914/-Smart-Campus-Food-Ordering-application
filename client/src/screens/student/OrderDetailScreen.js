/**
 * Shared order detail screen — used by student & vendor.
 */
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { orderAPI } from '../../services';
import {
  Card,
  StatusBadge,
  LoadingSpinner,
  Button,
} from '../../components/common';
import { COLORS, SPACING } from '../../constants';
import { useAuth } from '../../contexts/AuthContext';
import { ROLES, ORDER_STATUS } from '../../constants';

const VENDOR_TRANSITIONS = {
  [ORDER_STATUS.PLACED]: ORDER_STATUS.ACCEPTED,
  [ORDER_STATUS.ACCEPTED]: ORDER_STATUS.PREPARING,
  [ORDER_STATUS.PREPARING]: ORDER_STATUS.READY,
  [ORDER_STATUS.READY]: ORDER_STATUS.PICKED_UP,
};

const OrderDetailScreen = ({ route }) => {
  const { orderId } = route.params;
  const { user } = useAuth();
  const isVendor = user?.role === ROLES.VENDOR;

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);

  const fetchOrder = async () => {
    try {
      const res = await orderAPI.getById(orderId);
      setOrder(res.data?.data || null);
    } catch {
      /* handled */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  const advanceStatus = async () => {
    const next = VENDOR_TRANSITIONS[order.status];
    if (!next) {
      return;
    }
    setActing(true);
    try {
      await orderAPI.updateStatus(orderId, next);
      await fetchOrder();
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to update');
    } finally {
      setActing(false);
    }
  };

  const cancelOrder = async () => {
    setActing(true);
    try {
      await orderAPI.cancel(orderId);
      await fetchOrder();
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to cancel');
    } finally {
      setActing(false);
    }
  };

  if (loading || !order) {
    return <LoadingSpinner fullScreen />;
  }

  const nextStatus = VENDOR_TRANSITIONS[order.status];
  const canCancel =
    order.status === ORDER_STATUS.PLACED ||
    order.status === ORDER_STATUS.ACCEPTED;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Card>
        <View style={styles.row}>
          <Text style={styles.label}>Status</Text>
          <StatusBadge status={order.status} />
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Vendor</Text>
          <Text style={styles.value}>
            {order.vendor?.businessName || '—'}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Placed</Text>
          <Text style={styles.value}>
            {new Date(order.createdAt).toLocaleString()}
          </Text>
        </View>
      </Card>

      <Text style={styles.section}>Items</Text>
      <Card>
        {(order.items || []).map((oi, idx) => (
          <View key={idx} style={styles.itemRow}>
            <Text style={styles.itemName}>
              {oi.menuItem?.name || 'Item'} × {oi.quantity}
            </Text>
            <Text style={styles.itemPrice}>
              ₹{(oi.priceAtOrder || 0) * oi.quantity}
            </Text>
          </View>
        ))}
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>₹{order.totalPrice}</Text>
        </View>
      </Card>

      {isVendor && nextStatus && (
        <Button
          title={`Mark as ${nextStatus}`}
          onPress={advanceStatus}
          loading={acting}
          style={styles.actionBtn}
        />
      )}

      {canCancel && (
        <Button
          title="Cancel Order"
          variant="danger"
          onPress={() =>
            Alert.alert('Cancel Order?', 'This action cannot be undone.', [
              { text: 'No' },
              { text: 'Yes', style: 'destructive', onPress: cancelOrder },
            ])
          }
          loading={acting}
          style={styles.actionBtn}
        />
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.xs,
  },
  label: { fontSize: 14, color: COLORS.textSecondary },
  value: { fontSize: 14, fontWeight: '500', color: COLORS.textPrimary },
  section: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.xs,
  },
  itemName: { fontSize: 14, color: COLORS.textPrimary },
  itemPrice: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    paddingTop: SPACING.sm,
    marginTop: SPACING.sm,
  },
  totalLabel: { fontSize: 16, fontWeight: '700' },
  totalValue: { fontSize: 16, fontWeight: '700', color: COLORS.primary },
  actionBtn: { marginTop: SPACING.md },
});

export default OrderDetailScreen;
