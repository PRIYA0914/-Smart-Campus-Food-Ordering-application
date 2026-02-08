# Operations Runbooks

> **For**: Smart Campus Food Chain Operations Team  
> **Last Updated**: February 2026  
> **Version**: 1.0.0

---

## Table of Contents

1. [Pre-Incident Checklist](#pre-incident-checklist)
2. [Common Operational Tasks](#common-operational-tasks)
3. [Incident Response](#incident-response)
4. [Scaling & Performance](#scaling--performance)
5. [Database Maintenance](#database-maintenance)
6. [Troubleshooting Guide](#troubleshooting-guide)
7. [Deployment & Rollback](#deployment--rollback)
8. [Monitoring & Alerting](#monitoring--alerting)

---

## Pre-Incident Checklist

### Daily (Start of Business)

- [ ] Check status dashboard: All 3 services healthy (API, DB, Redis cache)
- [ ] Review error logs: No spike in 5xx errors
- [ ] Check disk space: > 20% free on data volumes
- [ ] Verify backups: Last backup completed < 6 hours ago
- [ ] Monitor CPU/Memory: All services < 70% utilization
- [ ] Verify SSL certificates: Expiration > 30 days

### Weekly (Monday Morning)

- [ ] Review cost metrics: No unexpected spikes
- [ ] Check for pending security patches
- [ ] Audit access logs: Look for unusual patterns
- [ ] Test incident response procedures (1 per week on rotation)
- [ ] Review query performance: Check for slow queries (> 1 second)

### Monthly (1st of month)

- [ ] Disaster recovery drill (simulate restore from backup)
- [ ] Security audit review: Check firewall rules, IP whitelists
- [ ] Capacity planning: Analyze growth trends
- [ ] Review and rotate API keys, database passwords
- [ ] Archive old logs (> 90 days)

---

## Common Operational Tasks

### Task 1: Scale API Horizontal (Add Replicas)

**Scenario**: API CPU > 80% sustained for > 5 minutes

**For Docker Swarm:**

```bash
# 1. Check current deployment
docker service ls
docker service ps smart_campus_api

# 2. Scale up (add 1 replica)
docker service scale smart_campus_api=3

# 3. Verify rollout
docker service ps smart_campus_api  # Watch status=running

# 4. Monitor load balancer
# Ensure new instances appear in nginx upstream

# 5. Check per-instance metrics
# CPU should drop by ~1/3 if evenly distributed
```

**For Kubernetes:**

```bash
# 1. Check current replicas
kubectl get deployment api-server -n production

# 2. Scale to 3 replicas
kubectl scale deployment api-server --replicas=3 -n production

# 3. Watch rollout
kubectl rollout status deployment/api-server -n production

# 4. Verify traffic distribution
kubectl get endpoints api-server -n production
```

**Rollback if issues:**

```docker
docker service scale smart_campus_api=2
```

---

### Task 2: Handle Database Connection Exhaustion

**Symptoms**:
- 503 Service Unavailable
- Logs: `Error: connect ECONNREFUSED 127.0.0.1:27017` or `MongoNetworkError`

**Steps**:

1. **Check MongoDB Status**
   ```bash
   docker ps | grep mongodb
   # If not running: docker-compose up -d mongo
   
   # Check connection count
   mongo --eval "db.serverStatus().connections"
   # Output: { current: 150, available: 850, totalCreated: 5000 }
   ```

2. **Check Application Connection Pool**
   ```bash
   # In logs, search for "connection_pool"
   grep -i "connection" /var/log/api.log | tail -20
   ```

3. **Restart API to re-establish connections**
   ```bash
   # Docker
   docker-compose restart api
   
   # Wait for health check to pass (30 seconds max)
   sleep 35 && curl http://localhost:5000/health
   ```

4. **Check for connection leaks**
   ```javascript
   // In MongoDB shell
   db.serverStatus().connections  // Compare before/after restart
   ```

---

### Task 3: Clear Cache (Redis) Without Downtime

**Scenario**: Cache poisoning, inconsistent state

```bash
# 1. Identify affected keys
redis-cli
> keys "demand:*"  # Show all demand cache keys
> keys "order:*"   # Show order keys

# 2. Delete specific keys (partial flush)
redis-cli DEL "demand:vendor:507f1f77bcf86cd799439012"
redis-cli DEL "order:student:507f1f77bcf86cd799439011"

# 3. Full cache flush (only if critical corruption)
redis-cli FLUSHDB

# 4. Verify application re-populates on next query
curl -H "Authorization: Bearer TOKEN" http://localhost:5000/demand/forecast/507f1f77bcf86cd799439012

# 5. Check logs for cache MISS (logs show cache refill)
grep "cache_hit\|cache_miss" /var/log/api.log
```

---

### Task 4: Enable/Disable Vendor

**Scenario**: Campus dining complaint, vendor maintenance, suspension

```bash
# 1. Connect to MongoDB
mongo "mongodb://user:pass@localhost:27017/smart_campus"

# 2. Disable vendor (set status to suspended)
db.vendors.updateOne(
  { _id: ObjectId("507f1f77bcf86cd799439012") },
  { $set: { status: "suspended", updatedAt: new Date() } }
)

# 3. Verify update
db.vendors.findOne({ _id: ObjectId("507f1f77bcf86cd799439012") })
# Output: { ..., status: "suspended", ... }

# 4. Check active orders for this vendor
db.orders.find({ vendorId: ObjectId("507f1f77bcf86cd799439012"), status: { $ne: "completed" } })

# 5. Notify students (send in-app notification)
# Implementation: POST /notifications with vendor:suspended event

# 6. Re-enable vendor (when ready)
db.vendors.updateOne(
  { _id: ObjectId("507f1f77bcf86cd799439012") },
  { $set: { status: "active", updatedAt: new Date() } }
)
```

---

## Incident Response

### Level 1: Critical (Downtime)

**AKA**: Black site, all customers affected, revenue loss

**Impact**: API unreachable, > 100 students unable to order

**Response Time**: < 5 minutes to mitigation

#### 1a. API Complete Outage

**Diagnosis**:
```bash
curl -v http://api.smartcampus.edu/health
# Response: Connection refused or 503 Service Unavailable
```

**Immediate Action** (2 minutes):

```bash
# 1. Check if container is running
docker ps | grep api

# 2. Try to restart
docker-compose restart api

# 3. Wait for health check
sleep 30 && curl http://localhost:5000/health

# 4. If still down, check logs
docker logs -f api

# Common issues:
# - PORT already in use: lsof -i :5000; kill -9 PID
# - Out of memory: docker stats api (check memory usage)
# - Connection to DB failed: docker logs mongodb
```

**Escalation** (if restart fails):

```bash
# 1. Log incident: "API_OUTAGE_TIMESTAMP_REASON"
echo "API_OUTAGE_$(date +%s)_restart_failed" >> /var/log/incidents.log

# 2. Notify on-call engineer (PagerDuty/Slack)
curl -X POST https://hooks.slack.com/... \
  -d '{"text": "⚠️ API CRITICAL: Restart failed. Manual investigation needed."}'

# 3. Switch to backup infrastructure (if available)
# Or prepare rollback:
git log --oneline | head -5  # Show recent commits
docker tag smart_campus_api:current smart_campus_api:backup_$(date +%s)
git checkout COMMIT_HASH
docker-compose up -d api
```

---

#### 1b. Database Unavailable

**Diagnosis**:
```bash
# Check MongoDB
docker logs mongodb | tail -50 | grep -i error

# Try connection
mongo --eval "db.adminCommand('ping')"
# Response: { ok: 1 } = healthy, { error } = down
```

**Immediate Action**:

```bash
# 1. Check disk space (common cause)
df -h | grep /data
# If < 5% free: Emergency archive old orders
# db.orders.deleteMany({ createdAt: { $lt: new Date(...) }, status: "completed" })

# 2. Check memory
free -h

# 3. Restart database
docker-compose stop mongodb
sleep 5
docker-compose start mongodb

# 4. Wait for replica set to recover
mongo --eval "rs.status()" | grep myState
# Watch for: "ok": 1 (healthy)

# 5. Force journal recovery if needed
mongod --dbpath /data --repair
```

**Escalation**:

```bash
# If repair fails, restore from backup
# See "Database Restoration from Backup" below

# Notify team
echo "DB_RESTORE_INITIATED_$(date +%s)" >> /var/log/incidents.log
```

---

### Level 2: High (Degraded Performance)

**Impact**: API responds but slow (> 2 sec latency), some timeouts

**Response Time**: < 15 minutes

#### 2a. High Latency

**Diagnosis**:
```bash
# Check response times in logs
grep "response_time_ms" /var/log/api.log | tail -20
# Look for values > 2000ms

# Check bottleneck
# 1. Database latency
mongo --eval "db.serverStatus().opLatencies"

# 2. Memory pressure
free -h
ps aux | grep node | awk '{print $6}' | paste -sd+ | bc  # Total memory

# 3. CPU saturation
top -b -n 1 | head -20 | grep api
```

**Immediate Actions**:

```bash
# 1. Clear query cache
redis-cli FLUSHDB

# 2. Kill slow queries in MongoDB
mongo --eval "
  db.killOp(11)  // Replace 11 with actual operation ID from currentOp()
"

# 3. Add read replicas to MongoDB
# Enable secondary read preference:
# db.getMongo().setReadPref('secondaryPreferred')

# 4. Scale API horizontally
docker service scale smart_campus_api=4

# 5. Identify slow endpoint
grep "response_time_ms" /var/log/api.log | sort -t'=' -k3 -nr | head -10
# Trace query: grep "request_id:XYZ" /var/log/api.log
```

---

#### 2b. Memory Leak (Gradual Performance Degradation)

**Diagnosis**:
```bash
# Check memory trend over 1 hour
docker stats api --no-stream | awk '{print $4}' >> /tmp/memory.log
# Watch for consistently increasing values

# Node.js heap snapshot
node --inspect=0.0.0.0:9229 server.js
# Connect with Chrome DevTools: chrome://inspect
```

**Immediate Action**:

```bash
# 1. Restart API instance (temporary fix)
docker-compose restart api

# 2. Identify leak in code
# Common causes:
# - Event listeners not removed (on close, not removed)
# - Timers not cleared (setInterval without clearInterval)
# - Cache growing unbounded

# 3. Check logs for patterns
grep -i "memory\|heap" /var/log/api.log | tail -20

# 4. Implement fix
# Example: Clear old demand cache entries
redis-cli EVAL "
  local pattern = 'demand:*'
  local keys = redis.call('keys', pattern)
  if #keys > 1000 then
    redis.call('del', unpack(keys))
  end
" 0
```

---

### Level 3: Medium (Error Spike)

**Impact**: Some requests fail, ~5-10% error rate

**Response Time**: < 30 minutes

**Diagnosis**:

```bash
# Check error logs
grep 'ERROR\|5[0-9][0-9]' /var/log/api.log | tail -50

# Count errors by type
grep 'ERROR' /var/log/api.log | \
  grep -oP '(?<=error")[^"]*' | \
  sort | uniq -c | sort -rn

# Sample error
grep 'ERROR' /var/log/api.log | head -3 | jq '.error, .stackTrace'
```

**Common Causes & Fixes**:

| Error | Cause | Fix |
|-------|-------|-----|
| `MongoNetworkError` | DB connectivity issues | Restart DB, check network |
| `ValidationError` | Invalid input from client | No action (client issue) |
| `TypeError: Cannot read property` | Code bug (null reference) | Deploy fix + restart |
| `ECONNREFUSED` (port) | Service port conflict | Kill process, restart |
| `RequestTimeout` | Slow database query | Kill query, add index |

---

## Scaling & Performance

### Vertical Scaling (Increase Resources)

**When**: Single instance CPU/memory > 80% sustained

```bash
# 1. Update Docker resource limits
docker update --memory=2g --memory-swap=2g api

# 2. For Kubernetes
kubectl set resources deployment api-server \
  --requests=memory=1Gi,cpu=500m \
  --limits=memory=2Gi,cpu=1000m

# 3. Restart with new limits
docker-compose restart api

# 4. Monitor
docker stats
```

### Horizontal Scaling (Add Replicas)

**When**: API CPU > 70% across 2+ instances

```bash
# 1. Scale to 4 instances
docker service scale smart_campus_api=4
kubectl scale deployment api-server --replicas=4

# 2. Verify load distribution
docker service ps smart_campus_api
# Each should show: CURRENT STATE running (X seconds ago)

# 3. Check load balancer
# Nginx: upstream backend { server api-1:5000; server api-2:5000; }
# Kubernetes: endpoints via Service load balancing

# 4. Drain instance (for zero-downtime update)
docker service update --limit-cpu=0 api-server  # Drain traffic
docker-compose stop api-1
# Update/restart/test
docker-compose start api-1
docker service update --limit-cpu=0.5 api-server  # Resume
```

### Database Scaling

**Read-Heavy Workload** (analytics, forecasting):

```bash
# 1. Enable MongoDB replica set (if not already)
mongo --eval "rs.initiate()"  # Initialize single-node replica

# 2. Create secondary for reads
# Add secondary node (in docker-compose or Kubernetes)

# 3. Route analytics to secondary
// In service code:
const connection = mongoose.connect(uri, {
  readPreference: 'secondaryPreferred',  // Read from secondary if available
  retryWrites: true
})
```

**Write-Heavy Workload** (during peak ordering):

```bash
# 1. Enable write concern
// Mongoose schema option:
const orderSchema = new Schema(..., {
  writeConcern: { w: 1, j: false }  // Fast writes, eventual consistency
})

# 2. Use batch writes
db.collection('orders').insertMany([doc1, doc2, doc3, ...])

# 3. Consider sharding by vendorId (when collection > 100GB)
sh.shardCollection('smart_campus.orders', { vendorId: 1, createdAt: -1 })
```

---

## Database Maintenance

### Backup & Restore

**Automated Backup** (runs every 6 hours via cron):

```bash
#!/bin/bash
# /usr/local/bin/backup_mongo.sh

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/mongo"
RETENTION_DAYS=30

# 1. Dump database
mongodump --uri="mongodb://user:pass@localhost:27017/smart_campus" \
  --out=$BACKUP_DIR/dump_$TIMESTAMP \
  --gzip \
  --archive=$BACKUP_DIR/backup_$TIMESTAMP.tar.gz

# 2. Verify backup
tar -xzf $BACKUP_DIR/backup_$TIMESTAMP.tar.gz --to-stdout | head -100

# 3. Upload to S3 (off-site backup)
aws s3 cp $BACKUP_DIR/backup_$TIMESTAMP.tar.gz \
  s3://smart-campus-backups/mongo/backup_$TIMESTAMP.tar.gz

# 4. Clean old backups (> 30 days)
find $BACKUP_DIR -name "backup_*.tar.gz" -mtime +$RETENTION_DAYS -delete

# 5. Log result
echo "$(date): Backup $TIMESTAMP completed" >> /var/log/backup.log
```

**Crontab Entry**:
```bash
0 */6 * * * /usr/local/bin/backup_mongo.sh
```

**Restore from Backup**:

```bash
# 1. Stop API (prevent writes during restore)
docker-compose stop api

# 2. Restore from backup
mongorestore --uri="mongodb://user:pass@localhost:27017/smart_campus" \
  --archive=/backups/mongo/backup_20260208_060000.tar.gz \
  --gzip \
  --drop  # Drop existing collections

# 3. Verify restore
mongo --eval "db.orders.count()"  # Should match backup time count

# 4. Restart API
docker-compose start api
sleep 30
curl http://localhost:5000/health
```

---

### Index Optimization

**Regular Index Analysis**:

```bash
mongo --eval "
  db.orders.aggregate([
    { \$match: { createdAt: { \$gte: new Date(Date.now() - 86400000) } } }
  ]).explain('executionStats')
" | jq '.executionStats.executionStages'
# Look for: totalKeys matched, documents examined
# If documents >> keys, add index
```

**Add Missing Index**:

```javascript
db.orders.createIndex({ vendorId: 1, status: 1, createdAt: -1 })
```

**Remove Unused Index**:

```javascript
// Check index stats (MongoDB 4.4+)
db.orders.aggregate([{ $indexStats: {} }])

// Drop if not used
db.orders.dropIndex('vendorId_1_status_1_createdAt_-1')
```

---

### Data Cleanup

**Archive Completed Orders** (monthly):

```bash
# Archive orders older than 90 days
mongo --eval "
  var cutoff = new Date(Date.now() - 90*24*3600*1000);
  var archived = db.orders.find({ 
    status: 'completed', 
    completedAt: { \$lt: cutoff } 
  }).count();
  
  print('Archiving ' + archived + ' orders...');
  
  // Copy to archive collection
  db.orders.aggregate([
    { \$match: { status: 'completed', completedAt: { \$lt: cutoff } } },
    { \$out: 'orders_archive_2026_01' }
  ]);
  
  // Delete from main
  db.orders.deleteMany({ 
    status: 'completed', 
    completedAt: { \$lt: cutoff } 
  });
  
  print('Archived ' + archived + ' orders');
"
```

---

## Troubleshooting Guide

### General Debugging Process

1. **Check Service Health**
   ```bash
   curl http://api.smartcampus.edu:5000/health
   docker ps
   ```

2. **Review Logs** (last 100 lines)
   ```bash
   # Docker
   docker logs api | tail -100 | grep -i error
   
   # Systemd
   journalctl -u api -n 100 | grep -i error
   
   # File
   tail -100 /var/log/api.log | grep -i error
   ```

3. **Check Specific Issues**

---

### Students Cannot See Menu

**Symptom**: Empty menu items for vendors

**Diagnosis**:
```bash
# Check if vendor has menu items
mongo --eval "
  db.menuitems.count({ vendorId: ObjectId('507f1f77bcf86cd799439012'), available: true })
"

# Check if query uses correct index
db.menuitems.find({ vendorId: ObjectId(...), available: true }).explain('executionStats')
```

**Solutions**:

1. **Menu items not available**
   ```bash
   db.menuitems.updateMany(
     { vendorId: ObjectId('...') },
     { $set: { available: true } }
   )
   ```

2. **Vendor is inactive**
   ```bash
   db.vendors.updateOne(
     { _id: ObjectId('...') },
     { $set: { status: "active" } }
   )
   ```

3. **API caching issue**
   ```bash
   redis-cli DEL "menu:vendor:507f1f77bcf86cd799439012"
   curl -H "Authorization: Bearer TOKEN" http://localhost:5000/vendors/507f1f77bcf86cd799439012/menu
   ```

---

### Orders Not Appearing for Vendor

**Symptom**: Vendor dashboard shows 0 incoming orders

**Diagnosis**:
```bash
# Check if orders exist
mongo --eval "
  db.orders.count({ vendorId: ObjectId('507f1f77bcf86cd799439012') })
"

# Check order statuses
mongo --eval "
  db.orders.aggregate([
    { \$match: { vendorId: ObjectId('507f1f77bcf86cd799439012') } },
    { \$group: { _id: '\$status', count: { \$sum: 1 } } }
  ])
"
```

**Solutions**:

1. **Time slot unavailable**
   ```bash
   db.timeslots.findOne({ _id: ObjectId('...') })
   # Check if date is in past
   ```

2. **Student used wrong vendor ID**
   ```bash
   db.orders.findOne({ _id: ObjectId('...') })
   # Verify vendorId matches
   ```

3. **Caching issue**
   ```bash
   redis-cli DEL "orders:vendor:507f1f77bcf86cd799439012"
   ```

---

### High Error Rate on /demand/* Endpoints

**Symptom**: 500 errors when accessing demand forecasts

**Diagnosis**:
```bash
# Check demand snapshots exist
mongo --eval "
  db.demandsnapshots.count({ vendorId: ObjectId('...') })
"

# Check for forecast errors
grep 'demand\|forecast' /var/log/api.log | grep -i error | head -10
```

**Solutions**:

1. **Generate missing forecasts**
   ```bash
   # Trigger forecast recalculation
   curl -X POST http://localhost:5000/admin/demand/recalculate
   ```

2. **Check algorithm parameters**
   ```javascript
   // In demandForecastService.js
   const LOOKBACK_WEEKS = 4;  // Increase if not enough historical data
   const CONFIDENCE_THRESHOLD = 0.5;  // Lower if being too conservative
   ```

3. **Clear cached forecasts**
   ```bash
   redis-cli KEYS "forecast:*" | xargs redis-cli DEL
   ```

---

## Deployment & Rollback

### Blue-Green Deployment

**Goal**: Zero-downtime updates

```bash
# 1. Deploy new version to "green" environment
docker build -t smart_campus_api:v2.0.0 .
docker-compose -f docker-compose.green.yml up -d

# 2. Run tests against green
./tests/integration_tests.sh http://green-api:5000

# 3. If passed, switch load balancer
docker-compose -f docker-compose.yml down
docker-compose -f docker-compose.green.yml up -d
mv docker-compose.green.yml docker-compose.yml

# 4. Monitor for 5 minutes
docker logs -f api | grep -i error
curl http://api.smartcampus.edu/health

# 5. If failed, rollback
docker-compose down
git checkout docker-compose.yml
docker-compose up -d
```

---

### Rollback Procedure

```bash
# 1. Identify previous stable commit
git log --oneline | head -10

# 2. Check out previous version
git checkout COMMIT_HASH

# 3. Rebuild and restart
docker build -t smart_campus_api:rollback .
docker-compose -f docker-compose.rollback.yml up -d

# 4. Verify health
sleep 30 && curl http://localhost:5000/health

# 5. Switch traffic
docker-compose down
docker-compose -f docker-compose.rollback.yml up -d

# 6. Notify team
echo "ROLLBACK_TO_$(git log -1 --format=%h)" >> /var/log/incidents.log
```

---

### Gradual Rollout (Canary)

```bash
# 1. Deploy v2.0.0 to 1 instance (20% traffic)
docker service update --image=smart_campus_api:v2.0.0 smart_campus_api

# 2. Monitor for 10 minutes
docker stats | grep api
grep 'ERROR' /var/log/api.log | wc -l

# 3. If healthy, scale all to v2.0.0
docker service update --force smart_campus_api

# 4. If unhealthy, revert
docker service update --image=smart_campus_api:v1.9.9 smart_campus_api
```

---

## Monitoring & Alerting

### Key Metrics to Monitor

| Metric | Threshold | Action |
|--------|-----------|--------|
| API Error Rate | > 5% | Page on-call, check logs |
| API Response Time (p95) | > 2s | Scale horizontally |
| DB Connection Count | > 80% of max | Increase pool, investigate leaks |
| Memory Usage | > 85% | Restart, investigate leaks |
| Disk Usage | > 85% | Archive old data, expand volume |
| SSL Cert Expiry | < 30 days | Renew certificate |

### Setup Prometheus Scraping

```yaml
# /etc/prometheus/prometheus.yml
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'api'
    static_configs:
      - targets: ['localhost:5000']
    metrics_path: '/metrics'

  - job_name: 'mongodb'
    static_configs:
      - targets: ['localhost:27017']
```

### Alerting Rules

```yaml
# /etc/prometheus/rules.yml
groups:
  - name: smart_campus
    rules:
      - alert: HighErrorRate
        expr: rate(api_errors_total[5m]) > 0.05
        for: 5m
        annotations:
          summary: "High error rate detected"

      - alert: HighLatency
        expr: api_response_time_ms{quantile="0.95"} > 2000
        for: 10m
        annotations:
          summary: "API latency > 2 seconds"

      - alert: DatabaseDown
        expr: up{job="mongodb"} == 0
        for: 1m
        annotations:
          summary: "Database unreachable"

      - alert: LowDiskSpace
        expr: node_filesystem_free / node_filesystem_size < 0.15
        for: 5m
        annotations:
          summary: "Disk space < 15%"
```

### Slack Notifications

```bash
# Alert -> Prometheus Alertmanager -> Slack

# /etc/prometheus/alertmanager.yml
global:
  resolve_timeout: 5m

route:
  receiver: 'slack'
  group_by: ['alertname', 'job']

receivers:
  - name: 'slack'
    slack_configs:
      - api_url: 'https://hooks.slack.com/services/T.../B.../XXX'
        channel: '#ops-alerts'
        title: 'Alert: {{ .GroupLabels.alertname }}'
```

---

## Playbook Summary

### Critical Incident Flowchart

```
API Down?
├─ YES
│  ├─ Check container: docker ps
│  ├─ Restart: docker-compose restart api
│  ├─ Healthy? → Continue monitoring
│  └─ Still down? → Check logs, DB connectivity
│
└─ NO
   ├─ High latency (response_time > 2s)?
   │  ├─ YES → Scale horizontally, check DB
   │  └─ NO → Proceed to step 2
   │
   └─ High error rate (> 5%)?
      ├─ YES → Check logs, identify error type
      └─ NO → Healthy, continue normal ops
```

---

## Contacts & Escalation

- **On-Call Engineer**: PagerDuty (escalate after 5 min)
- **Database Admin**: escalate after 15 min
- **Manager**: escalate after 30 min
- **Slack Channel**: #ops-incidents (notify immediately)

---

## Related Documents

- [DEPLOYMENT_SECURITY.md](DEPLOYMENT_SECURITY.md) — Pre-deployment checklist, K8s examples
- [ARCHITECTURE.md](ARCHITECTURE.md) — System design, scaling strategy
- [DATABASE.md](DATABASE.md) — Schema, indexes, relationships
- [openapi.yaml](openapi.yaml) — API endpoint documentation
