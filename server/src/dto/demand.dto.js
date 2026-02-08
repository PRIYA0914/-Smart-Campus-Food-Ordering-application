/**
 * Demand snapshot Data Transfer Objects.
 */

/**
 * Single demand snapshot for display.
 * @param {import('mongoose').Document} snapshot
 * @returns {object}
 */
const toDemandSnapshotDTO = (snapshot) => {
  const dto = {
    id: snapshot._id.toString(),
    vendorId: snapshot.vendorId,
    timeSlotId: snapshot.timeSlotId,
    date: snapshot.date,
    totalOrders: snapshot.totalOrders,
    totalItems: snapshot.totalItems,
    totalRevenue: snapshot.totalRevenue,
    topItems: snapshot.topItems,
    peakCapacityPercent: snapshot.peakCapacityPercent,
  };

  // Handle populated vendorId
  if (snapshot.vendorId && typeof snapshot.vendorId === 'object') {
    dto.vendor = {
      id: snapshot.vendorId._id.toString(),
      shopName: snapshot.vendorId.shopName,
    };
    dto.vendorId = snapshot.vendorId._id.toString();
  }

  // Handle populated timeSlotId
  if (snapshot.timeSlotId && typeof snapshot.timeSlotId === 'object') {
    dto.timeSlot = {
      id: snapshot.timeSlotId._id.toString(),
      label: snapshot.timeSlotId.label,
      startTime: snapshot.timeSlotId.startTime,
      endTime: snapshot.timeSlotId.endTime,
    };
    dto.timeSlotId = snapshot.timeSlotId._id.toString();
  }

  return dto;
};

/**
 * Demand list response.
 * @param {Array<import('mongoose').Document>} snapshots
 * @returns {{ demand: Array }}
 */
const toDemandListDTO = (snapshots) => ({
  demand: snapshots.map(toDemandSnapshotDTO),
});

module.exports = {
  toDemandSnapshotDTO,
  toDemandListDTO,
};
