/**
 * Student — view a vendor's menu and add items to a local cart.
 */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { vendorAPI } from '../../services';
import { Card, LoadingSpinner, EmptyState, Button } from '../../components/common';
import { COLORS, SPACING } from '../../constants';

const VendorMenuScreen = ({ route, navigation }) => {
  const { vendorId, vendorName } = route.params;
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState({});

  useEffect(() => {
    navigation.setOptions({ title: vendorName || 'Menu' });
    (async () => {
      try {
        const res = await vendorAPI.getMenu(vendorId);
        setItems((res.data?.data || []).filter((i) => i.isAvailable));
      } catch {
        /* handled */
      } finally {
        setLoading(false);
      }
    })();
  }, [vendorId, vendorName, navigation]);

  const updateQty = (itemId, delta) => {
    setCart((prev) => {
      const qty = (prev[itemId] || 0) + delta;
      if (qty <= 0) {
        // eslint-disable-next-line no-unused-vars
        const { [itemId]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [itemId]: qty };
    });
  };

  const totalItems = Object.values(cart).reduce((s, q) => s + q, 0);

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  const renderItem = ({ item }) => {
    const qty = cart[item._id] || 0;
    return (
      <Card>
        <View style={styles.row}>
          <View style={styles.itemInfo}>
            <Text style={styles.itemName}>{item.name}</Text>
            <Text style={styles.itemPrice}>₹{item.price}</Text>
            {item.description ? (
              <Text style={styles.itemDesc} numberOfLines={2}>
                {item.description}
              </Text>
            ) : null}
          </View>
          <View style={styles.qtyControl}>
            <TouchableOpacity
              style={styles.qtyBtn}
              onPress={() => updateQty(item._id, -1)}
            >
              <Text style={styles.qtyBtnText}>−</Text>
            </TouchableOpacity>
            <Text style={styles.qty}>{qty}</Text>
            <TouchableOpacity
              style={styles.qtyBtn}
              onPress={() => updateQty(item._id, 1)}
            >
              <Text style={styles.qtyBtnText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Card>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        contentContainerStyle={items.length === 0 ? styles.emptyList : styles.list}
        ListEmptyComponent={
          <EmptyState
            title="No Items Available"
            message="This vendor hasn't published any items yet."
          />
        }
      />
      {totalItems > 0 && (
        <View style={styles.cartBar}>
          <Text style={styles.cartText}>{totalItems} item(s) selected</Text>
          <Button
            title="Proceed"
            onPress={() =>
              navigation.navigate('PlaceOrder', {
                vendorId,
                vendorName,
                cart,
                items,
              })
            }
            style={styles.cartBtn}
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: SPACING.md },
  emptyList: { flex: 1, padding: SPACING.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemInfo: { flex: 1, marginRight: SPACING.md },
  itemName: { fontSize: 16, fontWeight: '600', color: COLORS.textPrimary },
  itemPrice: { fontSize: 14, fontWeight: '700', color: COLORS.primary, marginTop: 2 },
  itemDesc: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  qtyControl: { flexDirection: 'row', alignItems: 'center' },
  qtyBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: { fontSize: 18, fontWeight: '600', color: COLORS.textPrimary },
  qty: { minWidth: 28, textAlign: 'center', fontSize: 16, fontWeight: '600' },
  cartBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  cartText: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  cartBtn: { paddingHorizontal: SPACING.lg },
});

export default VendorMenuScreen;
