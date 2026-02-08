/**
 * Model barrel export.
 *
 * Single import point: const { User, Vendor, Order } = require('../models');
 * Models are loaded here so Mongoose registers all schemas at startup,
 * ensuring populate() calls work regardless of import order.
 */

const User = require('./User');
const Vendor = require('./Vendor');
const MenuItem = require('./MenuItem');
const TimeSlot = require('./TimeSlot');
const Order = require('./Order');
const DemandSnapshot = require('./DemandSnapshot');

module.exports = {
  User,
  Vendor,
  MenuItem,
  TimeSlot,
  Order,
  DemandSnapshot,
};
