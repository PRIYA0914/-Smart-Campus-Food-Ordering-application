/**
 * Admin — CRUD time slots.
 */
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Alert,
  Modal,
  ScrollView,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { timeSlotAPI } from '../../services';
import { Card, Button, TextInput, LoadingSpinner, EmptyState } from '../../components/common';
import { COLORS, SPACING, RADIUS } from '../../constants';

const empty = { label: '', startTime: '', endTime: '', maxOrders: '' };

const TimeSlotManagementScreen = () => {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const fetch = useCallback(async () => {
    try {
      const res = await timeSlotAPI.listAll();
      setSlots(res.data?.data || []);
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

  const openEdit = (slot) => {
    setEditing(slot._id);
    setForm({
      label: slot.label || '',
      startTime: slot.startTime || '',
      endTime: slot.endTime || '',
      maxOrders: String(slot.maxOrders || ''),
    });
    setErrors({});
    setModalVisible(true);
  };

  const setField = (k) => (v) => setForm((p) => ({ ...p, [k]: v }));

  const validate = () => {
    const e = {};
    if (!form.startTime.trim()) {
      e.startTime = 'Required (e.g., 12:00)';
    }
    if (!form.endTime.trim()) {
      e.endTime = 'Required (e.g., 12:30)';
    }
    if (!form.maxOrders || isNaN(Number(form.maxOrders))) {
      e.maxOrders = 'Enter a number';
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
        label: form.label.trim() || undefined,
        startTime: form.startTime.trim(),
        endTime: form.endTime.trim(),
        maxOrders: Number(form.maxOrders),
      };
      if (editing) {
        await timeSlotAPI.update(editing, payload);
      } else {
        await timeSlotAPI.create(payload);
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
    Alert.alert('Delete Slot?', 'This cannot be undone.', [
      { text: 'Cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await timeSlotAPI.remove(id);
            fetch();
          } catch {
            /* handled */
          }
        },
      },
    ]);

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  const renderSlot = ({ item }) => (
    <Card onPress={() => openEdit(item)}>
      <View style={styles.row}>
        <View>
          <Text style={styles.slotLabel}>
            {item.label || `${item.startTime} – ${item.endTime}`}
          </Text>
          <Text style={styles.meta}>
            Max: {item.maxOrders} orders · {item.isActive ? '🟢 Active' : '🔴 Inactive'}
          </Text>
        </View>
        <Text style={styles.deleteText} onPress={() => handleDelete(item._id)}>
          ✕
        </Text>
      </View>
    </Card>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={slots}
        keyExtractor={(i) => i._id}
        renderItem={renderSlot}
        contentContainerStyle={slots.length === 0 ? styles.emptyList : styles.list}
        ListEmptyComponent={
          <EmptyState
            title="No Time Slots"
            message="Add slots to allow students to book orders."
          />
        }
      />
      <Button title="+ Add Slot" onPress={openAdd} style={styles.fab} />

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <ScrollView>
              <Text style={styles.modalTitle}>
                {editing ? 'Edit Slot' : 'New Slot'}
              </Text>
              <TextInput
                label="Label (optional)"
                placeholder="e.g. Lunch 12:00–12:30"
                value={form.label}
                onChangeText={setField('label')}
              />
              <TextInput
                label="Start Time"
                placeholder="HH:MM (e.g. 12:00)"
                value={form.startTime}
                onChangeText={setField('startTime')}
                error={errors.startTime}
              />
              <TextInput
                label="End Time"
                placeholder="HH:MM (e.g. 12:30)"
                value={form.endTime}
                onChangeText={setField('endTime')}
                error={errors.endTime}
              />
              <TextInput
                label="Max Orders"
                placeholder="e.g. 50"
                value={form.maxOrders}
                onChangeText={setField('maxOrders')}
                keyboardType="number-pad"
                error={errors.maxOrders}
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
  slotLabel: { fontSize: 16, fontWeight: '600', color: COLORS.textPrimary },
  meta: { fontSize: 12, color: COLORS.textMuted, marginTop: 4 },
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

export default TimeSlotManagementScreen;
