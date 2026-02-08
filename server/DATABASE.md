# Database Schema Documentation

> **Database**: MongoDB (v7.0+)  
> **ODM**: Mongoose (v9.1.6)  
> **Last Updated**: February 2026

## Overview

This document describes the MongoDB schema design for Smart Campus Food Chain. The database follows a denormalized, document-oriented approach optimized for query patterns in a campus food ordering system.

### Database Connection

```javascript
// Connection string format (from .env or environment)
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/db_name?retryWrites=true&w=majority
```

### Collections

- `users` — Authentication & profile data
- `vendors` — Food vendor information
- `menuitems` — Food items offered by vendors
- `timeslots` — Pre-order time slots per vendor
- `orders` — Student food orders
- `demandsnapshots` — Forecasted and actual demand data

---

## User Schema

**Collection**: `users`  
**Purpose**: User authentication, profile, and role-based access control  
**Documents**: ~5,000-50,000 (student body + vendors + admins)

### Document Structure

```javascript
{
  _id: ObjectId,
  
  // Identity & Auth
  email: String,                    // Unique, indexed
  password: String,                 // bcrypt hash (12 rounds)
  role: String,                     // "student" | "vendor" | "admin"
  
  // Profile
  name: String,                     // Full name (2-100 chars)
  
  // Vendor-specific (present only if role=vendor)
  vendorId: ObjectId,               // Reference to Vendor doc
  
  // Tokens (for refresh token rotation)
  refreshTokens: [
    {
      token: String,                // JWT refresh token hash
      issuedAt: Date,               // Token creation timestamp
      expiresAt: Date,              // 7 days from issuedAt
      isRotated: Boolean,           // true if rotated (used for revocation)
      _id: false
    }
  ],
  
  // Audit
  createdAt: Date,                  // ISO 8601 timestamp
  updatedAt: Date,                  // Updated on password change, profile edit
  lastLoginAt: Date,                // Nullable, updated on successful login
  isActive: Boolean                 // Soft delete flag
}
```

### Field Details

| Field | Type | Validation | Notes |
|-------|------|-----------|-------|
| `email` | String | `/.+@.+\..+/`, unique | Used for login; case-insensitive index |
| `password` | String | Min 8 chars | Never returned in API responses |
| `role` | String | Enum: student, vendor, admin | Immutable after creation |
| `name` | String | 2-100 chars | Display name for UI |
| `vendorId` | ObjectId | Ref to vendors | Not null if role=vendor; indexed |
| `refreshTokens.token` | String | Max 500 chars | Hashed (SHA-256) token |
| `refreshTokens.isRotated` | Boolean | — | Used for token reuse detection & revocation |

### Indexes

```javascript
// 1. Email lookup (authentication)
db.users.createIndex({ email: 1 }, { unique: true })

// 2. Vendor lookup (profile queries)
db.users.createIndex({ vendorId: 1 })
db.users.createIndex({ role: 1 })

// 3. Soft delete + role (list active users by role)
db.users.createIndex({ isActive: 1, role: 1 })

// 4. Token cleanup (find expired refresh tokens)
db.users.createIndex(
  { "refreshTokens.expiresAt": 1 },
  { sparse: true, expireAfterSeconds: 0 }  // Auto-purge expired docs
)
```

### Access Patterns

| Pattern | Query | Index Used |
|---------|-------|------------|
| Login | `{ email, password }` | email |
| Get profile | `{ _id }` | _id (default) |
| List admin | `{ role: "admin", isActive: true }` | role, isActive |
| Refresh token | `{ _id, "refreshTokens.token" }` | _id (default) |

### Example Document

```json
{
  "_id": "507f1f77bcf86cd799439011",
  "email": "alice@campus.edu",
  "password": "$2b$12$...",
  "role": "student",
  "name": "Alice Johnson",
  "createdAt": "2026-01-15T10:30:00Z",
  "updatedAt": "2026-02-08T14:22:00Z",
  "lastLoginAt": "2026-02-08T14:22:00Z",
  "isActive": true
}
```

---

## Vendor Schema

**Collection**: `vendors`  
**Purpose**: Food vendor profiles and operational metadata  
**Documents**: ~50-200 (campus vendors)

### Document Structure

```javascript
{
  _id: ObjectId,
  
  // Identity
  name: String,                     // Unique, 2-50 chars, indexed
  email: String,                    // Unique email for vendor
  
  // Profile
  description: String,              // Up to 500 chars
  status: String,                   // "active" | "suspended" | "inactive"
  
  // Operations
  operatesOn: [String],             // Days vendor is open: ["mon", "tue", "wed", "thu", "fri"]
  
  // Analytics (denormalized for performance)
  averageRating: Number,            // 0-5, recalculated on order completion
  ordersCount: Number,              // Total orders ever placed, incremented on order creation
  
  // Audit
  createdAt: Date,                  // ISO 8601
  updatedAt: Date,                  // Updated on status change, profile edit
  createdBy: ObjectId               // Admin user who created vendor
}
```

### Field Details

| Field | Type | Validation | Notes |
|-------|------|-----------|-------|
| `name` | String | Unique, 2-50 chars | Searchable; full-text index recommended |
| `email` | String | Unique, valid email | Backup contact for vendor |
| `description` | String | Max 500 chars | Support markdown format in UI |
| `status` | String | Enum | Soft delete via status=inactive |
| `operatesOn` | Array | Days of week enum | Used for slot filtering |
| `averageRating` | Number | 0-5 | Nullable; null if no completed orders |
| `ordersCount` | Number | Integer | Increment on order.create; baseline for demand |

### Indexes

```javascript
// 1. Vendor lookup (common in orders, menu queries)
db.vendors.createIndex({ _id: 1 })

// 2. Vendor name search (students finding vendors)
db.vendors.createIndex({ name: "text", description: "text" })

// 3. Status filtering (admin dashboards, active vendor lists)
db.vendors.createIndex({ status: 1 })
db.vendors.createIndex({ status: 1, createdAt: -1 })

// 4. Analytics (demand dashboards)
db.vendors.createIndex({ averageRating: -1 })
db.vendors.createIndex({ ordersCount: -1 })
```

### Access Patterns

| Pattern | Query | Index Used |
|---------|-------|------------|
| Get by ID | `{ _id }` | _id |
| Search vendors | `{ $text: { $search: "pizza" } }` | text index |
| List active | `{ status: "active" }` | status |
| Top-rated | `{ status: "active", sort: { averageRating: -1 } }` | status, averageRating |

### Relationships

- **1:N** with `users` (vendor user account) — `user.vendorId` references `vendor._id`
- **1:N** with `menuitems` (menu items) — `menuitem.vendorId` references `vendor._id`
- **1:N** with `timeslots` (time slots) — `timeslot.vendorId` references `vendor._id`

### Example Document

```json
{
  "_id": "507f1f77bcf86cd799439012",
  "name": "Campus Pizza Co",
  "email": "vendor@campuspizza.local",
  "description": "Fresh wood-fired pizza and pasta",
  "status": "active",
  "operatesOn": ["mon", "tue", "wed", "thu", "fri"],
  "averageRating": 4.7,
  "ordersCount": 2145,
  "createdAt": "2025-06-01T08:00:00Z",
  "updatedAt": "2026-02-08T10:00:00Z",
  "createdBy": "507f1f77bcf86cd799439010"
}
```

---

## MenuItem Schema

**Collection**: `menuitems`  
**Purpose**: Food items offered by vendors  
**Documents**: ~1,000-5,000 (average 20-50 items per vendor)

### Document Structure

```javascript
{
  _id: ObjectId,
  
  // Foreign Keys
  vendorId: ObjectId,               // reference to vendors, indexed
  
  // Item Details
  name: String,                     // 2-100 chars, indexed for search
  description: String,              // Up to 500 chars
  price: Number,                    // Decimal (use mongoose-currency or Decimal128)
  category: String,                 // "breakfast" | "lunch" | "dinner" | "snacks" | "beverages"
  
  // Availability
  available: Boolean,               // Soft delete / availability flag, indexed
  
  // Attributes
  allergens: [String],              // ["peanuts", "dairy", "gluten"]
  vegetarian: Boolean,              // For dietary filtering
  vegan: Boolean,                   // Implies vegetarian
  
  // Audit
  createdAt: Date,                  // ISO 8601
  updatedAt: Date                   // Updated on availability, price, description change
}
```

### Field Details

| Field | Type | Validation | Notes |
|-------|------|-----------|-------|
| `vendorId` | ObjectId | Must exist in vendors | Immutable after creation |
| `name` | String | 2-100 chars, required | Searchable at frontend |
| `description` | String | Max 500 chars | Optional; supports markdown |
| `price` | Decimal | > 0 | Use Decimal128 for currency precision |
| `category` | String | Enum | Helps students filter menu |
| `available` | Boolean | Default true | Soft delete / temporary unavailability |
| `allergens` | Array | String array | For dietary restrictions |
| `vegetarian` | Boolean | Default false | Subset of dietary filters |
| `vegan` | Boolean | Default false | Implies vegetarian=true |

### Indexes

```javascript
// 1. Vendor menu lookup (student viewing menu)
db.menuitems.createIndex({ vendorId: 1, available: 1 })

// 2. Availability filtering (query only available items)
db.menuitems.createIndex({ available: 1 })

// 3. Category filtering (students filtering by meal type)
db.menuitems.createIndex({ vendorId: 1, category: 1, available: 1 })

// 4. Full-text search (search items by name/description)
db.menuitems.createIndex({ name: "text", description: "text" })

// 5. Dietary filtering (vegan, vegetarian)
db.menuitems.createIndex({ vendorId: 1, vegan: 1, available: 1 })
```

### Access Patterns

| Pattern | Query | Index Used |
|---------|-------|------------|
| Get vendor menu | `{ vendorId, available: true }` | vendorId, available |
| Filter by category | `{ vendorId, category, available: true }` | vendorId, category, available |
| Search menu items | `{ $text: { $search: "pizza" } }` | text index |
| Vegetarian items | `{ vendorId, vegetarian: true, available }` | vendorId, vegan, available |

### Relationships

- **N:1** with `vendors` (has one vendor) — `menuItem.vendorId` references `vendor._id`
- **N:N** with `orders` (via orders.items array) — referenced by objectId

### Example Document

```json
{
  "_id": "507f1f77bcf86cd799439013",
  "vendorId": "507f1f77bcf86cd799439012",
  "name": "Margherita Pizza",
  "description": "Fresh mozzarella, basil, tomato sauce on wood-fired crust",
  "price": 8.99,
  "category": "lunch",
  "available": true,
  "allergens": ["gluten", "dairy"],
  "vegetarian": true,
  "vegan": false,
  "createdAt": "2025-06-15T09:30:00Z",
  "updatedAt": "2026-02-08T07:45:00Z"
}
```

---

## TimeSlot Schema

**Collection**: `timeslots`  
**Purpose**: Pre-order time slots with capacity management  
**Documents**: ~5,000-50,000 (multiple per day per vendor)

### Document Structure

```javascript
{
  _id: ObjectId,
  
  // Foreign Keys
  vendorId: ObjectId,               // reference to vendors, indexed
  
  // Slot Time
  date: Date,                       // ISO 8601 date (midnight UTC), indexed
  startTime: String,                // "HH:mm" format (24-hour)
  endTime: String,                  // "HH:mm" format (24-hour)
  
  // Capacity Management
  capacity: Number,                 // Max orders allowed
  ordersCount: Number,              // Current orders in this slot, incremented on order create
  
  // Audit
  createdAt: Date,                  // ISO 8601 timestamp
  updatedAt: Date                   // Updated on capacity change, ordersCount increment
}
```

### Field Details

| Field | Type | Validation | Notes |
|-------|------|-----------|-------|
| `vendorId` | ObjectId | Must exist | Immutable |
| `date` | Date | >= today, ISO 8601 | Indexed for efficient range queries |
| `startTime` | String | HH:mm, 24-hour | Must be < endTime |
| `endTime` | String | HH:mm, 24-hour | Must be > startTime |
| `capacity` | Number | Integer, > 0 | Max orders per slot |
| `ordersCount` | Number | Integer, >= 0 | Atomic increment on order creation |

### Indexes

```javascript
// 1. Vendor time slots (viewing slots for a vendor)
db.timeslots.createIndex({ vendorId: 1, date: -1 })

// 2. Available slots (slots with capacity)
db.timeslots.createIndex({ vendorId: 1, date: -1, ordersCount: 1 })

// 3. Find slots by date range (next 7-14 days)
db.timeslots.createIndex({ vendorId: 1, date: 1 })

// 4. Cleanup expired slots (TTL on past slots)
db.timeslots.createIndex(
  { date: 1 },
  { expireAfterSeconds: 86400 * 30 }  // Auto-delete slots older than 30 days
)
```

### Access Patterns

| Pattern | Query | Index Used |
|---------|-------|------------|
| Get vendor slots | `{ vendorId, date: { $gte, $lt } }` | vendorId, date |
| Available slots | `{ vendorId, ordersCount: { $lt: capacity }, date: { $gte: today } }` | vendorId, date, ordersCount |
| Specific date | `{ vendorId, date: specific_date }` | vendorId, date |

### Relationships

- **N:1** with `vendors` (belongs to vendor) — `slot.vendorId` references `vendor._id`
- **1:N** with `orders` (has many orders) — `order.slotId` references `slot._id`
- **1:N** with `demandsnapshots` (forecasts for slot) — `demand.slotId` references `slot._id`

### Example Document

```json
{
  "_id": "507f1f77bcf86cd799439014",
  "vendorId": "507f1f77bcf86cd799439012",
  "date": "2026-02-12T00:00:00Z",
  "startTime": "12:00",
  "endTime": "13:30",
  "capacity": 50,
  "ordersCount": 42,
  "createdAt": "2026-02-01T10:00:00Z",
  "updatedAt": "2026-02-08T12:15:00Z"
}
```

---

## Order Schema

**Collection**: `orders`  
**Purpose**: Student food orders  
**Documents**: ~50,000-500,000 (grows as system scales)

### Document Structure

```javascript
{
  _id: ObjectId,
  
  // Foreign Keys
  studentId: ObjectId,              // reference to users (student), indexed
  vendorId: ObjectId,               // reference to vendors, indexed
  slotId: ObjectId,                 // reference to timeslots, indexed
  
  // Order Details
  items: [
    {
      menuItemId: ObjectId,         // reference to menuitems
      name: String,                 // Denormalized name (in case menu changes)
      price: Decimal128,            // Unit price at time of order
      quantity: Number,             // 1-50
      _id: false
    }
  ],
  
  // Pricing
  totalPrice: Decimal128,           // sum(item.price * item.quantity)
  
  // Status Tracking
  status: String,                   // "confirmed" | "ready" | "completed" | "cancelled"
  statusHistory: [
    {
      status: String,
      timestamp: Date,
      note: String,                 // e.g., "Cancelled per student request"
      _id: false
    }
  ],
  
  // Notes & Metadata
  notes: String,                    // Special requests, allergies (max 500 chars)
  estimatedReadyTime: Date,         // Nullable; set by vendor when status=ready
  
  // Audit
  createdAt: Date,                  // Order timestamp
  updatedAt: Date,                  // Updated on status change
  completedAt: Date                 // Nullable; set when status=completed
}
```

### Field Details

| Field | Type | Validation | Notes |
|-------|------|-----------|-------|
| `studentId` | ObjectId | Must exist in users | Immutable |
| `vendorId` | ObjectId | Must exist in vendors | Immutable |
| `slotId` | ObjectId | Must exist in timeslots | Immutable |
| `items[].menuItemId` | ObjectId | Must exist in menuitems | Denormalized name & price for audit trail |
| `items[].price` | Decimal128 | > 0 | Price snapshot at order time |
| `items[].quantity` | Number | 1-50 | Quantity ordered |
| `status` | String | Enum | Workflow: confirmed → ready → completed or cancelled |
| `statusHistory` | Array | — | Immutable audit trail of all status changes |
| `estimatedReadyTime` | Date | ISO 8601 | Set by vendor when preparing food |
| `notes` | String | Max 500 chars | Allergies, special requests |

### Indexes

```javascript
// 1. Student order history (student viewing their orders)
db.orders.createIndex({ studentId: 1, createdAt: -1 })

// 2. Vendor incoming orders (vendor viewing their orders)
db.orders.createIndex({ vendorId: 1, status: 1, createdAt: -1 })

// 3. Slot orders (checking slot capacity when placing order)
db.orders.createIndex({ slotId: 1, status: { $ne: "cancelled" } })

// 4. Analytics & reporting (orders by day)
db.orders.createIndex({ vendorId: 1, createdAt: -1 })

// 5. Demand calculation (for DemandSnapshot creation)
db.orders.createIndex({ vendorId: 1, slotId: 1, status: { $ne: "cancelled" } })

// 6. Cleanup completed orders (optional TTL for archival)
db.orders.createIndex(
  { completedAt: 1 },
  { sparse: true, expireAfterSeconds: 86400 * 365 }  // Archive after 1 year
)
```

### Access Patterns

| Pattern | Query | Index Used |
|---------|-------|------------|
| Student orders | `{ studentId, sort: { createdAt: -1 } }` | studentId, createdAt |
| Vendor incoming | `{ vendorId, status != "completed", sort: { createdAt: -1 } }` | vendorId, status, createdAt |
| Slot capacity check | `{ slotId, status != "cancelled" }` | slotId, status |
| Daily revenue | `{ vendorId, createdAt: { $gte, $lt }, status: "completed" }` | vendorId, createdAt |

### Relationships

- **N:1** with `users` (placed by student) — `order.studentId` references `user._id`
- **N:1** with `vendors` (ordered from) — `order.vendorId` references `vendor._id`
- **N:1** with `timeslots` (for time slot) — `order.slotId` references `slot._id`
- **N:1** with `menuitems` (via items array) — `order.items[].menuItemId` references `menuitem._id`

### Example Document

```json
{
  "_id": "507f1f77bcf86cd799439015",
  "studentId": "507f1f77bcf86cd799439011",
  "vendorId": "507f1f77bcf86cd799439012",
  "slotId": "507f1f77bcf86cd799439014",
  "items": [
    {
      "menuItemId": "507f1f77bcf86cd799439013",
      "name": "Margherita Pizza",
      "price": 8.99,
      "quantity": 2
    },
    {
      "menuItemId": "507f1f77bcf86cd799439022",
      "name": "Garlic Bread",
      "price": 3.99,
      "quantity": 1
    }
  ],
  "totalPrice": 21.97,
  "status": "ready",
  "statusHistory": [
    {
      "status": "confirmed",
      "timestamp": "2026-02-08T11:30:00Z"
    },
    {
      "status": "ready",
      "timestamp": "2026-02-08T12:05:00Z",
      "note": "Food prepared and ready for pickup"
    }
  ],
  "notes": "Extra napkins please, no onions if possible",
  "estimatedReadyTime": "2026-02-08T12:15:00Z",
  "createdAt": "2026-02-08T11:30:00Z",
  "updatedAt": "2026-02-08T12:05:00Z"
}
```

---

## DemandSnapshot Schema

**Collection**: `demandsnapshots`  
**Purpose**: Forecasted and actual demand data for analytics  
**Documents**: ~100,000-1,000,000 (grows as system scales; one per slot per forecast)

### Document Structure

```javascript
{
  _id: ObjectId,
  
  // Foreign Keys
  vendorId: ObjectId,               // reference to vendors, indexed
  slotId: ObjectId,                 // reference to timeslots
  
  // Time Information (denormalized for query performance)
  date: Date,                       // ISO 8601 date
  dayOfWeek: String,                // "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun"
  timeSlot: {
    startTime: String,              // "HH:mm"
    endTime: String,                // "HH:mm"
    _id: false
  },
  
  // Forecast (using Weighted Day-of-Week Moving Average algorithm)
  demandForecast: Number,           // Predicted orders (0-100+)
  confidence: Number,               // 0.0-1.0, based on historical variance
  
  // Actual (populated after slot completion)
  actualOrders: Number,             // Actual orders placed (0-100+), nullable before slot time
  
  // Algorithm Metadata
  algorithm: String,                // "weighted-dow-moving-avg"
  weights: {
    weekFraction: Number,           // Weight of last N weeks
    dayOfWeekFraction: Number,      // Weight of same day in other weeks
    _id: false
  },
  
  // Audit
  createdAt: Date,                  // When forecast was generated
  updatedAt: Date                   // Updated when orders come in for this slot
}
```

### Field Details

| Field | Type | Validation | Notes |
|-------|------|-----------|-------|
| `vendorId` | ObjectId | Must exist | — |
| `slotId` | ObjectId | Must exist | Immutable |
| `date` | Date | ISO 8601 | Immutable |
| `dayOfWeek` | String | Enum | Denormalized from date |
| `timeSlot` | Object | — | Denormalized from timeslot doc |
| `demandForecast` | Number | >= 0 | Float; median of weighted predictions |
| `confidence` | Number | 0.0-1.0 | Standard deviation-based confidence |
| `actualOrders` | Number | >= 0 | Null until slot starts or completes |
| `algorithm` | String | "weighted-dow-moving-avg" | For versioning and audit |
| `weights` | Object | — | Algorithm parameters used in forecast |

### Indexes

```javascript
// 1. Vendor demand forecast (analytics dashboards)
db.demandsnapshots.createIndex({ vendorId: 1, date: -1 })

// 2. Forecast accuracy analysis (comparing forecast vs actual)
db.demandsnapshots.createIndex({ vendorId: 1, date: 1, actualOrders: 1 })

// 3. Day-of-week trends (peak analysis)
db.demandsnapshots.createIndex({ vendorId: 1, dayOfWeek: 1 })

// 4. Time slot analysis
db.demandsnapshots.createIndex({ slotId: 1, date: 1 })

// 5. Cleanup old snapshots (optional: archive after 2 years)
db.demandsnapshots.createIndex(
  { createdAt: 1 },
  { expireAfterSeconds: 86400 * 730 }  // Auto-delete after 2 years
)
```

### Access Patterns

| Pattern | Query | Index Used |
|---------|-------|------------|
| Get forecast | `{ vendorId, date: { $gte, $lt } }` | vendorId, date |
| Peak analysis | `{ vendorId, dayOfWeek, sort: { demandForecast: -1 } }` | vendorId, dayOfWeek |
| Accuracy analysis | `{ vendorId, actualOrders: { $exists: true } }` | vendorId, date, actualOrders |
| Trend by time | `{ vendorId, sort: { date: -1 } }` | vendorId, date |

### Relationships

- **N:1** with `vendors` (forecast for vendor) — `snapshot.vendorId` references `vendor._id`
- **N:1** with `timeslots` (forecast for slot) — `snapshot.slotId` references `slot._id`

### Example Document

```json
{
  "_id": "507f1f77bcf86cd799439016",
  "vendorId": "507f1f77bcf86cd799439012",
  "slotId": "507f1f77bcf86cd799439014",
  "date": "2026-02-12T00:00:00Z",
  "dayOfWeek": "thu",
  "timeSlot": {
    "startTime": "12:00",
    "endTime": "13:30"
  },
  "demandForecast": 42,
  "confidence": 0.85,
  "actualOrders": 39,
  "algorithm": "weighted-dow-moving-avg",
  "weights": {
    "weekFraction": 0.4,
    "dayOfWeekFraction": 0.6
  },
  "createdAt": "2026-02-08T06:00:00Z",
  "updatedAt": "2026-02-12T13:30:00Z"
}
```

---

## Query Performance Tips

### High-Frequency Queries

1. **Student viewing menu for a vendor**
   ```javascript
   db.menuitems
     .find({ vendorId: ObjectId("..."), available: true })
     .sort({ category: 1 })
     .limit(50)
   // Index: { vendorId: 1, available: 1, category: 1 }
   ```

2. **Vendor viewing incoming orders**
   ```javascript
   db.orders
     .find({ vendorId: ObjectId("..."), status: { $ne: "completed" } })
     .sort({ createdAt: -1 })
     .limit(20)
   // Index: { vendorId: 1, status: 1, createdAt: -1 }
   ```

3. **Get available time slots**
   ```javascript
   db.timeslots
     .find({
       vendorId: ObjectId("..."),
       date: { $gte: Date("2026-02-08"), $lt: Date("2026-02-15") },
       ordersCount: { $lt: db.obj(capacity) }
     })
     .sort({ date: 1, startTime: 1 })
   // Index: { vendorId: 1, date: 1 }
   // Note: ordersCount < capacity check may need application-side filtering
   ```

### Aggregation Pipelines (Analytics)

1. **Daily revenue per vendor**
   ```javascript
   db.orders.aggregate([
     { $match: { vendorId: ObjectId("..."), status: "completed", 
                 createdAt: { $gte: Date("2026-02-01"), $lt: Date("2026-02-08") } } },
     { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
                 revenue: { $sum: "$totalPrice" },
                 count: { $sum: 1 } } },
     { $sort: { _id: 1 } }
   ])
   ```

2. **Peak demand day/time**
   ```javascript
   db.demandsnapshots.aggregate([
     { $match: { vendorId: ObjectId("...") } },
     { $group: { _id: "$dayOfWeek",
                 avgDemand: { $avg: "$demandForecast" },
                 maxDemand: { $max: "$demandForecast" } } },
     { $sort: { avgDemand: -1 } }
   ])
   ```

---

## Data Integrity & Constraints

### Referential Integrity

While MongoDB doesn't enforce foreign key constraints at the DB level, the application enforces:

- Orders reference valid `vendorId`, `studentId`, `slotId`, and `menuItemId`
- TimeSlots reference valid `vendorId`
- MenuItems reference valid `vendorId`
- Users with `role=vendor` must have valid `vendorId`

**Implementation**: Mongoose schema validation + application-level checks in services.

### Unique Constraints

| Field | Constraint | Scope |
|-------|-----------|-------|
| `users.email` | Unique | Global |
| `vendors.name` | Unique | Global |
| `timeslots` | Unique compound | (vendorId, date, startTime, endTime) |

### Domain Constraints

| Constraint | Enforcement |
|-----------|-------------|
| Order slot in past | Application rejects with 409 Conflict |
| Slot capacity exceeded | Application rejects with 409 Conflict |
| Invalid status transition | Application rejects with 400 Bad Request |
| Menu item price > 0 | Mongoose schema validation |
| Password min 8 chars | Mongoose schema validation |

---

## Backup & Disaster Recovery

### Backup Strategy

- **Frequency**: Every 6 hours (automated)
- **Retention**: 30 days rolling (7 full backups)
- **Storage**: Separate region (geographic redundancy)

### Point-in-Time Recovery (PITR)

MongoDB Atlas PITR enabled (7-day window):
```bash
# Restore to specific timestamp
mongorestore --uri="mongodb+srv://...?ssl=true" \
  --oplogReplay \
  --archive=backup.tar
```

### Sharding (for scale)

When collection grows beyond 10GB:

```javascript
// Enable sharding on orders collection
sh.shardCollection("smart_campus.orders", { vendorId: 1, createdAt: -1 })

// Enable sharding on demandsnapshots
sh.shardCollection("smart_campus.demandsnapshots", { vendorId: 1, date: -1 })
```

---

## Changelog

### v1.0.0 (February 2026)
- Initial schema design
- 6 collections (users, vendors, menuitems, timeslots, orders, demandsnapshots)
- 18+ indexes optimized for query patterns
- Document examples and access patterns documented
