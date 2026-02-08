/**
 * Student — pick time slot, confirm & place order.
 */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { timeSlotAPI, orderAPI } from '../../services';
import { Button, Card, LoadingSpinner } from '../../components/common';
import { COLORS, SPACING, RADIUS } from '../../constants';

const PlaceOrderScreen = ({ route, navigation }) => {
  const { vendorId, vendorName, cart, items } = route.params;
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await timeSlotAPI.listActive();
        setSlots(res.data?.data || []);
      } catch {
        /* handled */
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const orderItems = Object.entries(cart).map(([menuItemId, quantity]) => {
    const info = items.find((i) => i._id === menuItemId);
    return { menuItem: menuItemId, quantity, name: info?.name, price: info?.price };
  });

  const totalPrice = orderItems.reduce(
    (sum, i) => sum + (i.price || 0) * i.quantity,
    0,
  );

  const handlePlace = async () => {
    if (!selectedSlot) {
      Alert.alert('Select a time slot');
      return;
    }
    setPlacing(true);
    try {
      await orderAPI.place({
        vendor: vendorId,
        timeSlot: selectedSlot,
        items: orderItems.map(({ menuItem, quantity }) => ({
          menuItem,
          quantity,
        })),
      });
      Alert.alert('Order Placed!', 'Your order has been sent to the vendor.', [
        { text: 'OK', onPress: () => navigation.popToTop() },
      ]);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not place order');
    } finally {
      setPlacing(false);
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <Text style={styles.sectionTitle}>Order from {vendorName}</Text>

      <Card>
        {orderItems.map((oi) => (
          <View key={oi.menuItem} style={styles.lineItem}>
            <Text style={styles.lineText}>
              {oi.name} × {oi.quantity}
            </Text>
            <Text style={styles.linePrice}>
              ₹{(oi.price || 0) * oi.quantity}
            </Text>
          </View>
        ))}
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>₹{totalPrice}</Text>
        </View>
      </Card>

      <Text style={styles.sectionTitle}>Pick-up Slot</Text>
      {slots.length === 0 ? (
        <Text style={styles.noSlots}>No time slots available right now.</Text>
      ) : (
        <View style={styles.slotGrid}>
          {slots.map((s) => (
            <TouchableOpacity
              key={s._id}
              style={[
                styles.slotChip,
                selectedSlot === s._id && styles.slotChipActive,
              ]}
              onPress={() => setSelectedSlot(s._id)}
            >
              <Text
                style={[
                  styles.slotText,
                  selectedSlot === s._id && styles.slotTextActive,
                ]}
              >
                {s.label || `${s.startTime} - ${s.endTime}`}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <Button
        title={`Place Order  ·  ₹${totalPrice}`}
        onPress={handlePlace}
        loading={placing}
        disabled={!selectedSlot}
        style={styles.placeBtn}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
    marginTop: SPACING.md,
  },
  lineItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.xs,
  },
  lineText: { fontSize: 14, color: COLORS.textPrimary },
  linePrice: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    paddingTop: SPACING.sm,
    marginTop: SPACING.sm,
  },
  totalLabel: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  totalValue: { fontSize: 16, fontWeight: '700', color: COLORS.primary },
  noSlots: { color: COLORS.textMuted, textAlign: 'center', marginVertical: SPACING.md },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  slotChip: {
    paddingVertical: 8,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  slotChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  slotText: { fontSize: 13, color: COLORS.textSecondary },
  slotTextActive: { color: COLORS.textInverse, fontWeight: '600' },
  placeBtn: { marginTop: SPACING.xl },
});

export default PlaceOrderScreen;
