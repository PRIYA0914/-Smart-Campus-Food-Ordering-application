# Deployment Checklist & Security Hardening Guide

## Pre-Deployment Security Checklist

### Environment & Secrets
- [ ] Generate new JWT secrets (≥32 chars) using `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
- [ ] Use MongoDB Atlas with strong authentication or managed MongoDB service
- [ ] Enable MongoDB IP whitelist / VPC
- [ ] Store all secrets in a secret manager (AWS Secrets Manager, HashiCorp Vault, Azure Key Vault)
- [ ] Never commit `.env` or secrets to version control
- [ ] Rotate JWT secrets every 90 days in production

### API Security
- [ ] **HTTPS/TLS**: All production traffic must be encrypted. Use TLS 1.3+ (disable TLS 1.0/1.1)
- [ ] **CORS**: Set `CORS_ORIGIN` to your frontend domain only (never `*`)
- [ ] **HSTS**: Helmet applies `Strict-Transport-Security: max-age=63072000` by default (18 months)
- [ ] **CSP**: Consider adding Content-Security-Policy headers
- [ ] **Rate Limiting**: Verified — 100 req/15min global, 20 req/15min on auth endpoints
- [ ] **Input Validation**: All routes validate via Joi — in place
- [ ] **NoSQL Injection**: `express-mongo-sanitize` removes `$` and `.` — in place
- [ ] **HPP**: `hpp()` prevents HTTP param pollution — in place
- [ ] **JWT Expiry**: Access token 15m, refresh token 7d — configured

### Database Security
- [ ] MongoDB user has minimal required permissions (not admin role)
- [ ] Connection string uses `authSource=admin` and SSL/TLS
- [ ] Database backups enabled with encryption at rest
- [ ] Point-in-time recovery enabled (MongoDB Atlas)
- [ ] MongoDB Audit Logging enabled in production

### Logging & Monitoring
- [ ] Logs shipped to centralized service (CloudWatch, DataDog, ELK Stack, Splunk)
- [ ] Sensitive data (passwords, tokens, SSNs) never logged — verified (logger pattern)
- [ ] Structured JSON logging in production — Winston configured
- [ ] Request correlation IDs tracked end-to-end
- [ ] Errors trigger alerts → ops team
- [ ] Uptime monitoring on `/health` endpoint

### Container & Deployment
- [ ] Docker image built with multi-stage (production stage only has production dependencies)
- [ ] Non-root user (uid 1001) runs container
- [ ] Image scanned for vulnerabilities (Trivy, Snyk, Anchore)
- [ ] No hardcoded secrets in Dockerfile or image
- [ ] Health check configured on `/health/ready`
- [ ] Keep-alive timeout tuned for load balancer (65s)

### API Gateway / Load Balancer (if using AWS ALB, nginx, etc.)
- [ ] TLS termination at gateway
- [ ] Remove sensitive headers before forwarding to origin? (X-Powered-By already stripped by Helmet)
- [ ] WAF (Web Application Firewall) enabled
- [ ] DDoS protection enabled (AWS Shield, Cloudflare, etc.)
- [ ] Request/response logging enabled

### Graceful Shutdown
- [ ] SIGTERM handler implemented — verified (server.js)
- [ ] 10-second timeout for in-flight requests — configured
- [ ] Database connections closed cleanly
- [ ] No data loss during rolling deployments

### Operational Runbooks
- [ ] Alert escalation path documented
- [ ] Incident response procedures documented
- [ ] Rollback strategy documented (blue-green or canary)
- [ ] Password reset & account recovery procedures
- [ ] How to generate new JWT secret rotation plan

## Environment-Specific Configurations

### Development
```bash
NODE_ENV=development
CORS_ORIGIN=http://localhost:19006
JWT_ACCESS_EXPIRY=15m  # Short lived for testing
LOG_LEVEL=debug
MONGOOSE_POOL_SIZE=5
Rate limiting: 100/15min global, 20/15min auth (same as prod, test before deployment)
```

### Staging
```bash
NODE_ENV=production  # Use production settings to catch env-specific issues
CORS_ORIGIN=https://staging-app.example.com
LOG_LEVEL=info  # Less verbose than dev
MongoDB Atlas: staging database with backups enabled
Rate limiting: Same as production (100/15min, 20/15min)
```

### Production
```bash
NODE_ENV=production
CORS_ORIGIN=https://app.example.com  # Your actual frontend domain
LOG_LEVEL=warn  # Only warnings and errors
HTTPS_ENABLED=true
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d
MongoDB: Dedicated cluster, sharded if >100M docs, encryption at rest + backups
Rate limiting: Monitor and adjust based on actual usage
Mongoose connection pool: 10-20 depending on traffic
```

## Deployment Instructions

### Docker Deployment

#### Build the image:
```bash
docker build -t smart-campus-food-api:1.0.0 .
```

#### Run locally with Docker Compose:
```bash
docker-compose up --build
```

This starts:
- MongoDB on localhost:27017 (credentials: admin/admin-dev-pwd)
- API on localhost:5000
- Mongo Express admin UI on localhost:8081

#### Push to registry (AWS ECR, Docker Hub, etc.):
```bash
# AWS ECR example:
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin 123456789.dkr.ecr.us-east-1.amazonaws.com
docker tag smart-campus-food-api:1.0.0 123456789.dkr.ecr.us-east-1.amazonaws.com/smart-campus-food:1.0.0
docker push 123456789.dkr.ecr.us-east-1.amazonaws.com/smart-campus-food:1.0.0
```

### Kubernetes Deployment (Example Manifest)

See `k8s/` directory for manifests including:
- Deployment
- Service (ClusterIP → LoadBalancer)
- ConfigMap (non-secret env vars)
- Secret (JWT secrets, CORS origin)
- HorizontalPodAutoscaler (scale based on CPU/memory)

```bash
kubectl apply -f k8s/
```

### Cloud Platforms

#### AWS ECS/Fargate:
1. Create task definition referencing image from ECR
2. Set environment variables via ECS task definition or Secrets Manager
3. Configure load balancer (ALB) with TLS listener
4. Enable CloudWatch logging
5. Set up CloudWatch alarms for error rate, latency

#### Heroku:
```bash
git push heroku main
# or
docker push registry.heroku.com/[app-name]/web
docker release registry.heroku.com/[app-name]/web
```

#### Google Cloud Run:
```bash
gcloud run deploy smart-campus-food-api \
  --image gcr.io/[project]/smart-campus-food:1.0.0 \
  --platform managed \
  --region us-central1 \
  --set-env-vars NODE_ENV=production,...
```

## Post-Deployment Verification

1. Health checks passing: `curl https://api.example.com/health`
2. Deep health passing: `curl https://api.example.com/health/ready`
3. HTTPS enforced: `curl -i http://api.example.com` → 301/308 redirect
4. CORS working: `curl -H "Origin: https://app.example.com" https://api.example.com/api/v1/...`
5. Rate limiting active: Send >100 requests/15min → 429 responses
6. Logs flowing to centralized system
7. Monitoring dashboards populated

## Rollback Strategy

If production deployment is bad:
1. Keep previous image tag in registry
2. Roll back to previous task definition (ECS) or deployment (K8s)
3. Verify health checks on rollback
4. Post-mortem: investigate errors in centralizedlogs

## Continuous Deployment Pipeline (CI/CD)

Recommended:
1. **Lint & Unit Tests** (GitHub Actions, GitLab CI, Jenkins)
   ```bash
   npm run lint
   npm run test  # When added
   ```
2. **Build & Push Image**
   ```bash
   docker build -t registry/image:$COMMIT_SHA .
   docker push registry/image:$COMMIT_SHA
   ```
3. **Deploy to Staging** (auto-approved)
4. **Run Integration Tests** against staging
5. **Manual Approval** for production
6. **Deploy to Production** (blue-green or canary)
7. **Monitor** for 5 minutes — auto-rollback if errors spike

## Performance Tuning

- **MongoDB Connection Pool**: Increase `MONGOOSE_POOL_SIZE` if connection timeout errors appear
- **Node cluster mode**: For multi-core servers, consider `pm2` or `node --cluster`
- **CDN**: Put `/health` endpoint on WAF exclusion to reduce health check traffic
- **Caching**: Add Redis for session store if horizontal scaling needed (currently in-memory refresh token queue)
- **Database Indexing**: Verify all indexes present (already configured in models)

## Troubleshooting

### 502/503 errors after deployment
- Check health: `curl https://api.example.com/health/ready`
- Review logs: `docker logs [container-id]` or centralized logging
- Verify DB connection: `MONGODB_URI` and network access

### High latency
- Check MongoDB query performance: enable `explain()` on slow queries
- Monitor connection pool exhaustion: review Mongoose pool size
- Check for rate limiting: review `globalLimiter` settings

### Memory leaks
- Use `clinic.js` or Node.js built-in profiler
- Review async operations — ensure callbacks complete
- Check for circular references in user data

## Security Incident Response

1. **Suspected compromise (JWT secret exposed)**:
   - Generate new `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`
   - Invalidate all existing refresh tokens (set `maxTokens: 0` temporarily, require re-login)
   - Redeploy with new secrets
   - Notify users to change passwords

2. **Database breach**:
   - Enable MongoDB backup recovery
   - Review audit logs to identify what data was accessed
   - Notify data protection officer / legal team
   - Reset all user passwords

3. **DDoS attack**:
   - Enable stricter rate limiting or use WAF rules
   - Scale horizontally (more instances)
   - Consider using CDN with DDoS protection (Cloudflare, AWS Shield)

## References

- OWASP Top 10: https://owasp.org/www-project-top-ten/
- Node.js Security Best Practices: https://nodejs.org/en/docs/guides/security/
- Express.js Security: https://expressjs.com/en/advanced/best-practice-security.html
- MongoDB Security: https://docs.mongodb.com/manual/security/
- Kubernetes Security: https://kubernetes.io/docs/concepts/security/
