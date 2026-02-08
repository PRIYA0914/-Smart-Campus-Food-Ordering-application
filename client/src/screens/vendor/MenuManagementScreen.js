/**
 * Vendor — CRUD own menu items.
 */
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Alert,
  Switch,
  Modal,
  ScrollView,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { menuAPI } from '../../services';
import { Card, Button, TextInput, LoadingSpinner, EmptyState } from '../../components/common';
import { COLORS, SPACING, RADIUS } from '../../constants';

const empty = { name: '', price: '', description: '', category: '' };

const MenuManagementScreen = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const fetch = useCallback(async () => {
    try {
      const res = await menuAPI.getOwnMenu();
      setItems(res.data?.data || []);
    } catch {
      /* handled */
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { fetch(); }, [fetch]));

  const openAdd = () => {
    setEditing(null);
    setForm(empty);
    setErrors({});
    setModalVisible(true);
  };

  const openEdit = (item) => {
    setEditing(item._id);
    setForm({
      name: item.name,
      price: String(item.price),
      description: item.description || '',
      category: item.category || '',
    });
    setErrors({});
    setModalVisible(true);
  };

  const setField = (k) => (v) => setForm((p) => ({ ...p, [k]: v }));

  const validate = () => {
    const e = {};
    if (!form.name.trim()) {
      e.name = 'Required';
    }
    if (!form.price || isNaN(Number(form.price)) || Number(form.price) <= 0) {
      e.price = 'Enter valid price';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) {
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        price: Number(form.price),
        description: form.description.trim(),
        category: form.category.trim(),
      };
      if (editing) {
        await menuAPI.updateItem(editing, payload);
      } else {
        await menuAPI.addItem(payload);
      }
      setModalVisible(false);
      fetch();
    } catch (err) {
      Alert.alert('Error', err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id) =>
    Alert.alert('Delete Item?', 'This cannot be undone.', [
      { text: 'Cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await menuAPI.deleteItem(id);
            fetch();
          } catch {
            /* handled */
          }
        },
      },
    ]);

  const toggleAvailability = async (item) => {
    try {
      await menuAPI.updateItem(item._id, { isAvailable: !item.isAvailable });
      fetch();
    } catch {
      /* handled */
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  const renderItem = ({ item }) => (
    <Card onPress={() => openEdit(item)}>
      <View style={styles.row}>
        <View style={styles.itemInfo}>
          <Text style={styles.itemName}>{item.name}</Text>
          <Text style={styles.itemPrice}>₹{item.price}</Text>
        </View>
        <View style={styles.actions}>
          <Switch
            value={item.isAvailable}
            onValueChange={() => toggleAvailability(item)}
            trackColor={{ true: COLORS.success }}
          />
          <Text
            style={styles.deleteText}
            onPress={() => handleDelete(item._id)}
          >
            ✕
          </Text>
        </View>
      </View>
    </Card>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(i) => i._id}
        renderItem={renderItem}
        contentContainerStyle={items.length === 0 ? styles.emptyList : styles.list}
        ListEmptyComponent={
          <EmptyState
            title="No Menu Items"
            message="Add your first item to start taking orders."
          />
        }
      />
      <Button title="+ Add Item" onPress={openAdd} style={styles.fab} />

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <ScrollView>
              <Text style={styles.modalTitle}>
                {editing ? 'Edit Item' : 'New Item'}
              </Text>
              <TextInput
                label="Name"
                value={form.name}
                onChangeText={setField('name')}
                error={errors.name}
              />
              <TextInput
                label="Price (₹)"
                value={form.price}
                onChangeText={setField('price')}
                keyboardType="decimal-pad"
                error={errors.price}
              />
              <TextInput
                label="Description"
                value={form.description}
                onChangeText={setField('description')}
                multiline
              />
              <TextInput
                label="Category"
                value={form.category}
                onChangeText={setField('category')}
              />
              <Button
                title={editing ? 'Update' : 'Add'}
                onPress={handleSave}
                loading={saving}
                style={styles.saveBtn}
              />
              <Button
                title="Cancel"
                variant="outline"
                onPress={() => setModalVisible(false)}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: SPACING.md, paddingBottom: 80 },
  emptyList: { flex: 1, padding: SPACING.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 16, fontWeight: '600', color: COLORS.textPrimary },
  itemPrice: { fontSize: 14, fontWeight: '700', color: COLORS.primary, marginTop: 2 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  deleteText: { fontSize: 18, color: COLORS.error, fontWeight: '700' },
  fab: { position: 'absolute', bottom: SPACING.lg, left: SPACING.md, right: SPACING.md },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.lg,
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  saveBtn: { marginBottom: SPACING.sm },
});

export default MenuManagementScreen;
