/**
 * Database seed script.
 * Creates test users, vendors, and menu items for development.
 *
 * Usage: node src/scripts/seed.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const environment = require('../config/environment');
const User = require('../models/User');
const Vendor = require('../models/Vendor');
const MenuItem = require('../models/MenuItem');
const TimeSlot = require('../models/TimeSlot');

const SALT_ROUNDS = 12;

const seedData = async () => {
  try {
    // Connect to database
    await mongoose.connect(environment.mongodb.uri);
    console.info('[Seed] Connected to MongoDB');

    // Clear existing data (careful in production!)
    await Promise.all([
      User.deleteMany({}),
      Vendor.deleteMany({}),
      MenuItem.deleteMany({}),
      TimeSlot.deleteMany({}),
    ]);
    console.info('[Seed] Cleared existing data');

    // Hash passwords
    const hashedPassword = await bcrypt.hash('Test@123', SALT_ROUNDS);
    const simplePassword = await bcrypt.hash('password', SALT_ROUNDS);

    // Create test users
    const users = await User.insertMany([
      // Simple login accounts (easy to remember: email / password)
      {
        name: 'Admin',
        email: 'admin@university.edu',
        password: simplePassword,
        role: 'admin',
      },
      {
        name: 'Vendor',
        email: 'vendor@university.edu',
        password: simplePassword,
        role: 'vendor',
      },
      {
        name: 'Student',
        email: 'student@university.edu',
        password: simplePassword,
        role: 'student',
      },
      // Additional vendor accounts
      {
        name: 'Campus Bites Owner',
        email: 'vendor1@university.edu',
        password: hashedPassword,
        role: 'vendor',
      },
      {
        name: 'Quick Eats Owner',
        email: 'vendor2@university.edu',
        password: hashedPassword,
        role: 'vendor',
      },
      {
        name: 'Chai Corner Owner',
        email: 'vendor3@university.edu',
        password: hashedPassword,
        role: 'vendor',
      },
      // Additional student accounts
      {
        name: 'John Student',
        email: 'student1@university.edu',
        password: hashedPassword,
        role: 'student',
      },
      {
        name: 'Jane Student',
        email: 'student2@university.edu',
        password: hashedPassword,
        role: 'student',
      },
      {
        name: 'Test Student',
        email: 'test@university.edu',
        password: hashedPassword,
        role: 'student',
      },
    ]);
    console.info(`[Seed] Created ${users.length} users`);

    // Get vendor users
    const vendorUsers = users.filter((u) => u.role === 'vendor');

    // Create vendor profiles
    const vendors = await Vendor.insertMany([
      {
        userId: vendorUsers[0]._id,
        shopName: 'Main Vendor Shop',
        description: 'The main vendor shop for testing.',
        cuisineType: ['Multi-cuisine'],
        operatingHours: { open: '08:00', close: '20:00' },
        preparationTime: 15,
        isActive: true,
      },
      {
        userId: vendorUsers[1]._id,
        shopName: 'Campus Bites',
        description: 'Your favorite campus food spot! Fresh burgers, sandwiches, and more.',
        cuisineType: ['American', 'Fast Food'],
        operatingHours: { open: '08:00', close: '20:00' },
        preparationTime: 15,
        isActive: true,
      },
      {
        userId: vendorUsers[2]._id,
        shopName: 'Quick Eats',
        description: 'Healthy and quick meals for busy students. Salads, wraps, and smoothies.',
        cuisineType: ['Healthy', 'Mexican'],
        operatingHours: { open: '09:00', close: '18:00' },
        preparationTime: 10,
        isActive: true,
      },
      {
        userId: vendorUsers[3]._id,
        shopName: 'Chai Corner',
        description: 'Authentic Indian chai, samosas, and snacks. The perfect study break spot!',
        cuisineType: ['Indian', 'Beverages'],
        operatingHours: { open: '07:00', close: '22:00' },
        preparationTime: 5,
        isActive: true,
      },
    ]);
    console.info(`[Seed] Created ${vendors.length} vendors`);

    // Create menu items for each vendor
    const menuItems = await MenuItem.insertMany([
      // Main Vendor Shop menu
      {
        vendorId: vendors[0]._id,
        name: 'Test Item',
        description: 'A test menu item',
        price: 5.99,
        category: 'Test',
        isVegetarian: true,
        isAvailable: true,
        preparationTime: 5,
      },

      // Campus Bites menu
      {
        vendorId: vendors[1]._id,
        name: 'Classic Burger',
        description: 'Juicy beef patty with lettuce, tomato, and special sauce',
        price: 8.99,
        category: 'Burgers',
        isVegetarian: false,
        isAvailable: true,
        preparationTime: 12,
      },
      {
        vendorId: vendors[1]._id,
        name: 'Veggie Burger',
        description: 'Plant-based patty with avocado and chipotle mayo',
        price: 9.49,
        category: 'Burgers',
        isVegetarian: true,
        isAvailable: true,
        preparationTime: 12,
      },
      {
        vendorId: vendors[1]._id,
        name: 'Chicken Sandwich',
        description: 'Grilled chicken breast with honey mustard',
        price: 7.99,
        category: 'Sandwiches',
        isVegetarian: false,
        isAvailable: true,
        preparationTime: 10,
      },
      {
        vendorId: vendors[1]._id,
        name: 'French Fries',
        description: 'Crispy golden fries with sea salt',
        price: 3.49,
        category: 'Sides',
        isVegetarian: true,
        isAvailable: true,
        preparationTime: 5,
      },
      {
        vendorId: vendors[1]._id,
        name: 'Milkshake',
        description: 'Creamy vanilla, chocolate, or strawberry',
        price: 4.99,
        category: 'Beverages',
        isVegetarian: true,
        isAvailable: true,
        preparationTime: 3,
      },

      // Quick Eats menu
      {
        vendorId: vendors[2]._id,
        name: 'Caesar Salad',
        description: 'Romaine lettuce, parmesan, croutons, Caesar dressing',
        price: 8.49,
        category: 'Salads',
        isVegetarian: true,
        isAvailable: true,
        preparationTime: 5,
      },
      {
        vendorId: vendors[2]._id,
        name: 'Grilled Chicken Salad',
        description: 'Mixed greens with grilled chicken and balsamic',
        price: 10.99,
        category: 'Salads',
        isVegetarian: false,
        isAvailable: true,
        preparationTime: 8,
      },
      {
        vendorId: vendors[2]._id,
        name: 'Chicken Burrito',
        description: 'Flour tortilla with chicken, rice, beans, and salsa',
        price: 9.99,
        category: 'Wraps',
        isVegetarian: false,
        isAvailable: true,
        preparationTime: 8,
      },
      {
        vendorId: vendors[2]._id,
        name: 'Veggie Wrap',
        description: 'Hummus, falafel, and fresh vegetables',
        price: 8.99,
        category: 'Wraps',
        isVegetarian: true,
        isAvailable: true,
        preparationTime: 6,
      },
      {
        vendorId: vendors[2]._id,
        name: 'Berry Smoothie',
        description: 'Mixed berries, banana, and yogurt',
        price: 5.49,
        category: 'Beverages',
        isVegetarian: true,
        isAvailable: true,
        preparationTime: 3,
      },

      // Chai Corner menu
      {
        vendorId: vendors[3]._id,
        name: 'Masala Chai',
        description: 'Authentic spiced Indian tea with milk',
        price: 2.99,
        category: 'Beverages',
        isVegetarian: true,
        isAvailable: true,
        preparationTime: 3,
      },
      {
        vendorId: vendors[3]._id,
        name: 'Samosa (2 pcs)',
        description: 'Crispy pastry filled with spiced potatoes and peas',
        price: 3.99,
        category: 'Snacks',
        isVegetarian: true,
        isAvailable: true,
        preparationTime: 2,
      },
      {
        vendorId: vendors[3]._id,
        name: 'Pakora Plate',
        description: 'Assorted veggie fritters with mint chutney',
        price: 4.99,
        category: 'Snacks',
        isVegetarian: true,
        isAvailable: true,
        preparationTime: 5,
      },
      {
        vendorId: vendors[3]._id,
        name: 'Chicken Tikka Roll',
        description: 'Tandoori chicken with onions in a paratha wrap',
        price: 6.99,
        category: 'Rolls',
        isVegetarian: false,
        isAvailable: true,
        preparationTime: 8,
      },
      {
        vendorId: vendors[3]._id,
        name: 'Mango Lassi',
        description: 'Sweet yogurt drink with mango pulp',
        price: 3.99,
        category: 'Beverages',
        isVegetarian: true,
        isAvailable: true,
        preparationTime: 2,
      },
    ]);
    console.info(`[Seed] Created ${menuItems.length} menu items`);

    // Create global time slots (admin-configured pickup windows)
    const timeSlots = await TimeSlot.insertMany([
      { label: 'Breakfast', startTime: '08:00', endTime: '09:00', maxOrders: 20, isActive: true },
      { label: 'Mid-Morning', startTime: '09:00', endTime: '10:00', maxOrders: 15, isActive: true },
      { label: 'Late Morning', startTime: '10:00', endTime: '11:00', maxOrders: 20, isActive: true },
      { label: 'Early Lunch', startTime: '11:00', endTime: '12:00', maxOrders: 30, isActive: true },
      { label: 'Lunch Rush', startTime: '12:00', endTime: '13:00', maxOrders: 50, isActive: true },
      { label: 'Late Lunch', startTime: '13:00', endTime: '14:00', maxOrders: 40, isActive: true },
      { label: 'Afternoon Snack', startTime: '14:00', endTime: '15:00', maxOrders: 20, isActive: true },
      { label: 'Tea Time', startTime: '15:00', endTime: '16:00', maxOrders: 25, isActive: true },
      { label: 'Early Evening', startTime: '16:00', endTime: '17:00', maxOrders: 30, isActive: true },
      { label: 'Dinner Early', startTime: '17:00', endTime: '18:00', maxOrders: 35, isActive: true },
      { label: 'Dinner Rush', startTime: '18:00', endTime: '19:00', maxOrders: 50, isActive: true },
      { label: 'Late Dinner', startTime: '19:00', endTime: '20:00', maxOrders: 30, isActive: true },
    ]);
    console.info(`[Seed] Created ${timeSlots.length} time slots`);

    console.info('\n========================================');
    console.info('Seed completed successfully!');
    console.info('========================================\n');
    console.info('Test Accounts (Simple - use "password"):');
    console.info('----------------------------------------');
    console.info('Admin:   admin@university.edu / password');
    console.info('Vendor:  vendor@university.edu / password');
    console.info('Student: student@university.edu / password');
    console.info('----------------------------------------\n');
    console.info('Additional Accounts (use "Test@123"):');
    console.info('----------------------------------------');
    console.info('Vendor 1: vendor1@university.edu / Test@123');
    console.info('Vendor 2: vendor2@university.edu / Test@123');
    console.info('Vendor 3: vendor3@university.edu / Test@123');
    console.info('Student:  student1@university.edu / Test@123');
    console.info('Student:  test@university.edu / Test@123');
    console.info('----------------------------------------\n');

    process.exit(0);
  } catch (error) {
    console.error('[Seed] Error:', error.message);
    process.exit(1);
  }
};

seedData();
