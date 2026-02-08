# Backend API Architecture & Deployment Guide

## System Architecture

```
┌─────────────┐
│   Client    │ (React Native + Expo)
│  (Frontend) │
└──────┬──────┘
       │ HTTPS
       ▼
┌──────────────────────────────────────────┐
│        Load Balancer / API Gateway       │ TLS termination, WAF, rate limiting
│    (AWS ALB, nginx, Cloudflare, etc.)    │
└──────┬───────────────────────────────────┘
       │ HTTP
       ▼
┌──────────────────────────────────────────┐
│         Docker Container (API)           │
│                                          │
│  ┌────────────────────────────────────┐  │
│  │ Express Application (Node.js)      │  │
│  │                                    │  │
│  │  Middleware Pipeline:              │  │
│  │  1. Request ID (correlation)       │  │
│  │  2. Helmet (security headers)      │  │
│  │  3. CORS                           │  │
│  │  4. Rate Limiting                  │  │
│  │  5. Body Parsing                   │  │
│  │  6. Input Sanitization             │  │
│  │  7. Request Logging (Winston)      │  │
│  │  8. Routes (/api/v1/*)             │  │
│  │  9. Error Handler                  │  │
│  └────────────────────────────────────┘  │
│                                          │
│  ┌────────────────────────────────────┐  │
│  │ Controllers → Services → Repo       │  │
│  │                                    │  │
│  │ Domain: Auth, Vendor, Menu, Order  │  │
│  │         TimeSlot, Demand           │  │
│  └────────────────────────────────────┘  │
└──────┬───────────────────────────────────┘
       │ TCP (Mongoose driver)
       ▼
┌──────────────────────────────────────────┐
│    MongoDB (Database)                    │
│                                          │
│  ├─ 6 Collections (+ indexes)           │
│  ├─ Connection pooling                  │
│  ├─ Sharding (if >100M docs)            │
│  ├─ Replication (Primary + Replica Set) │
│  ├─ Backups (daily)                     │
│  └─ Encryption at rest & in transit     │
└──────────────────────────────────────────┘

Observability:
  Logs → Winston (stdout) → CloudWatch / ELK / DataDog
  Metrics → /health + /health/ready endpoints
  Tracing → Request ID (req.requestId) throughout
  Alerts → Error spikes trigger ops team notifications
```

## Request Flow (Example: Place Order)

```
Client (React Native)
    │
    ├─ POST /api/v1/orders
    ├─ Headers: Authorization: Bearer [access_token]
    └─ Body: { vendor, timeSlot, items }
           │
           ▼
    ┌─────────────────────────┐
    │ requestId Middleware    │ → Assigns UUID to req.requestId
    │ (enable correlation)    │
    └────────┬────────────────┘
             │
             ▼
    ┌─────────────────────────┐
    │ Helmet (security)       │ → Adds X-Frame-Options, CSP, etc.
    │ CORS                    │ → Validates origin
    │ Rate Limiter            │ → Allows 100 req/15min
    └────────┬────────────────┘
             │
             ▼
    ┌─────────────────────────┐
    │ Body Parser             │ → Parses JSON, max 10kb
    │ Input Sanitizer         │ → Removes $ and .
    │ HPP                     │ → Dedup query params
    └────────┬────────────────┘
             │
             ▼
    ┌─────────────────────────┐
    │ Routes Matcher          │ → POST /api/v1/orders → orderRoutes
    └────────┬────────────────┘
             │
             ▼
    ┌─────────────────────────┐
    │ Auth Middleware         │ → Validates JWT access token
    │ (authenticate)          │ → Decodes & sets req.user
    └────────┬────────────────┘
             │
             ▼
    ┌─────────────────────────┐
    │ Validation Middleware   │ → Joi schema on req.body
    │ (validate)              │ → Returns 422 if invalid
    └────────┬────────────────┘
             │
             ▼
    ┌─────────────────────────┐
    │ Controller              │ → orderController.place()
    │ (route handler)         │ → Delegates to service
    └────────┬────────────────┘
             │
             ▼
    ┌─────────────────────────┐
    │ Service                 │ → orderService.place()
    │ (business logic)        │ → Calls repositories
    │ (request correlation    │ → Uses req.log for structured
    │  via req.log)           │    logging with requestId
    └────────┬────────────────┘
             │
             ├─ vendorRepository.findById()
             │     ▼
             │  [MongoDB query 1]
             │
             ├─ menuRepository.findItems()
             │     ▼
             │  [MongoDB query 2]
             │
             ├─ timeSlotRepository.findById()
             │     ▼
             │  [MongoDB query 3]
             │
             └─ orderRepository.create()
                   ▼
                [MongoDB insert]
    │
    └─ Returns: { orderId, status, created:At }
           │
           ▼
    ┌─────────────────────────┐
    │ Response Helper         │ → sendSuccess()
    │ (sendSuccess/sendError) │ → 201 Created + standardized envelope
    └──────┬──────────────────┘
           │
           ▼
    ┌─────────────────────────┐
    │ Error Handler (if error)│ → Catches AppError or unknown
    │ (errorHandler)          │ → Logs via Winston with requestId
    │                         │ → Returns 4xx/5xx with safe message
    └──────┬──────────────────┘
           │
           ▼
    Client receives HTTP response + X-Request-Id header
```

## Scaling Strategy

### Horizontal Scaling
1. **Stateless API**: Each instance is identical → easy to scale
2. **Session Store**: Currently in-memory refresh token queue
   - **Scale Issue**: If using multiple instances, token rotation won't work across instances
   - **Solution**: Migrate refresh token store to Redis (shared cache)
3. **Load Balancer**: Sticky sessions NOT required (JWT is stateless)

### Vertical Scaling
1. Increase Node.js memory: `--max-old-space-size=4096`
2. Tune MongoDB connection pool: `MONGOOSE_POOL_SIZE=20`
3. Enable clustering: `node --cluster server.js` (Node.js uses all CPU cores)

### Caching Strategy (Future)
- **Query Cache**: Redis for frequently accessed vendor lists, menu items
- **Session Cache**: Redis for refresh token store (required for multi-instance)
- **Rate Limit Store**: Currently in-memory; move to Redis for coordination

## Disaster Recovery

### Backup Strategy
- **Database**: MongoDB automated backups (Atlas) → S3 daily
- **Code**: Git repository (GitHub/GitLab) with branch protection
- **Secrets**: Stored in AWS Secrets Manager / HashiCorp Vault (not in Git)

### Recovery Time Objective (RTO)
- **Data Loss**: < 1 hour (daily backups)
- **Service Down**: < 15 minutes (blue-green deployment, auto-failover)

### Rollback Plan
1. Keep previous 3 Docker images tagged in registry
2. Revert to previous deployment with single command
3. Run smoke tests (automated API tests)
4. Monitor error rate for 5 minutes → auto-rollback if >5% error rate

## Monitoring & Alerting

### Health Endpoints
- `GET /health` — Liveness probe (process alive)
- `GET /health/ready` — Readiness probe (DB connected, memory OK)

### Key Metrics
- **Request latency**: p50, p95, p99 (goal: <100ms p95)
- **Error rate**: 4xx, 5xx per minute (alert if >1%)
- **Throughput**: Requests per second
- **Database**: Query latency, connection pool usage
- **Memory**: Heap used, RSS (alert if >80%)
- **CPU**: (alert if >70% sustained)

### Alerting Rules
1. **Error rate > 1%** → PagerDuty high priority
2. **Latency p95 > 500ms** → PagerDuty medium priority
3. **Health check failing** → PagerDuty critical
4. **Memory > 80%** → Ops team Slack notification
5. **MongoDB down** → PagerDuty critical

### Logging Strategy
- **Development**: colorized printf in console
- **Production**: JSON to stdout → CloudWatch / ELK / DataDog
- **Sensitive Data**: Never log passwords, tokens, SSNs, tokens
- **Request Context**: All logs within request include `requestId` for tracing

## Network Security

### Firewall Rules (Ingress)
- MongoDB: Accept only from API container (security group)
- API:80 → Redirect to HTTPS
- API:443 → Accept from load balancer only
- SSH:22 → Accept from VPN only (or disable SSH)

### Firewall Rules (Egress)
- API → MongoDB: Port 27017 (or MongoDB Atlas SRV records)
- API → SMTP (if needed): Port 587/465

## Production Checklist (Before Deploying)

- [ ] All environment variables set (NODE_ENV=production)
- [ ] JWT secrets generated (new, ≥32 chars each)
- [ ] MongoDB connection string validated (Atlas with IP whitelist)
- [ ] CORS_ORIGIN set to frontend domain only
- [ ] HTTPS enabled at load balancer (TLS 1.3+)
- [ ] Health checks configured on load balancer
- [ ] Logging destination configured (CloudWatch / ELK)
- [ ] Error tracking configured (Sentry, DataDog, etc.)
- [ ] Backups enabled for MongoDB
- [ ] Monitoring dashboards created
- [ ] Alert rules configured
- [ ] Runbooks written (incident response)
- [ ] Code reviewed and approved
- [ ] Tests passing (lint, unit, integration)
- [ ] Staging deployment successful
- [ ] Load testing completed
- [ ] Security scanning passed (OWASP, dependency audit)
- [ ] Rollback procedure documented & tested

## References

- Express.js: https://expressjs.com/
- Mongoose: https://mongoosejs.com/
- Node.js Best Practices: https://github.com/goldbergyoni/nodebestpractices
- 12-Factor App: https://12factor.net/
- OWASP API Top 10: https://owasp.org/www-project-api-security/
