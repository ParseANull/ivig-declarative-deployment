# Quick Start: Deploy IVIG with Helm

Get IVIG running on EKS in 5 minutes (demo mode) or 15 minutes (production setup).

## Table of Contents
1. [5-Minute Demo](#5-minute-demo)
2. [15-Minute Production Setup](#15-minute-production-setup)
3. [Next Steps](#next-steps)
4. [Troubleshooting](#troubleshooting)

---

## 5-Minute Demo

Perfect for testing, proof-of-concept, and development environments.

### Prerequisites

```bash
# 1. Install Helm 3.18+
helm version --template '{{ .Version }}'  # Must be 3.18 or higher

# 2. Configure kubectl for your EKS cluster
kubectl cluster-info
kubectl auth can-i create deployments --all-namespaces

# 3. Clone this repository
git clone https://github.com/ParseANull/ivig-declarative-deployment.git
cd ivig-declarative-deployment
```

### Deploy Demo

```bash
# Option A: Using make (recommended)
make install-demo
make status

# Option B: Using helm directly
kubectl create namespace ivig --dry-run=client -o yaml | kubectl apply -f -

helm install ivig smarterkit \
  -f smarterkit/values.yaml \
  -f smarterkit/values-config.yaml \
  --set-string LDAP_PASSWORD=demo123 \
  --set-string DB_PASSWORD=demo123 \
  --set-string APPSERVER_PASSWORD=demo123 \
  --set-string KEYSTORE_PASSWORD=demo123 \
  --set-string IMAGE_REGISTRY_PASSWORD=demo123 \
  -n ivig
```

### Monitor Startup

```bash
# Watch pods come up (takes 2-5 minutes)
kubectl get pods -n ivig -w

# Forward ports for local access
kubectl port-forward -n ivig svc/isvgim 9080:9080 9443:9443

# Access IVIG at http://localhost:9080/
# Default login: admin / password
```

**Demo includes**:
- ✅ IVIG Liberty application
- ✅ IBM Verify Directory (IVD/SDS)
- ✅ IVD operational proxy
- ✅ PostgreSQL 15.18 (bundled)
- ✅ IBM MQ (optional)
- ✅ Analytics (optional)

**Limitations**:
- ⚠ Bundled PostgreSQL - **NOT for production**
- ⚠ Self-signed certificates
- ⚠ Single instance (no high availability)
- ⚠ No persistent data beyond pod lifetime

---

## 15-Minute Production Setup

For production deployments with external Aurora PostgreSQL and proper TLS.

### Prerequisites

Same as demo, plus:

```bash
# 1. Create production values file
cp smarterkit/values-config.yaml production-values.yaml

# 2. Have Aurora database credentials ready
# - Host: mydb.xxxxxx.us-east-1.rds.amazonaws.com
# - Port: 5432
# - Database: ivig
# - Username: ivig_app
# - Password: <secure-password>

# 3. Have TLS certificates ready
# - Server certificate (PEM format)
# - Server private key (PEM format)
# - CA certificate(s) if using self-signed or internal CA

# 4. Prepare image pull secret for IBM registry
kubectl create secret docker-registry ibm-image-secret \
  --docker-server=icr.io \
  --docker-username=<ibm-user> \
  --docker-password=<ibm-password> \
  -n ivig
```

### Configure Production Values

Edit `production-values.yaml`:

```yaml
# 1. Disable bundled database, use external Aurora
general:
  install:
    deployDb: false  # Use external Aurora

# 2. Configure Aurora connection
database:
  host: "mydb.xxxxxx.us-east-1.rds.amazonaws.com"
  port: 5432
  name: "ivig"
  username: "ivig_app"
  # password: set via --set-string below
  db:
    security:
      protocol: "ssl"
      sslMode: "require"

# 3. Configure application settings
services:
  isvgim:
    liberty:
      jvmHeap: "-Xms2048m -Xmx4096m"  # Increase heap for production

# 4. Set resource limits
resources:
  requests:
    memory: "2Gi"
    cpu: "1000m"
  limits:
    memory: "4Gi"
    cpu: "2000m"
```

### Validate Configuration

```bash
# Pre-flight checks (no Helm required)
make validate

# Or manually:
./validate-templates.ps1  # PowerShell
# OR
./validate-chart.sh lint  # Bash
```

### Render and Review

```bash
# Render templates with your values
make render-prod

# Review the output
grep "^kind:" /tmp/ivig-helm/rendered-prod.yaml | sort | uniq -c

# Check for hardcoded secrets (should be none)
grep -i "password.*=" /tmp/ivig-helm/rendered-prod.yaml | grep -v "{{" | grep -v "#" || echo "✓ No hardcoded secrets"

# Check for unrendered Helm syntax (should be none)
grep "{{" /tmp/ivig-helm/rendered-prod.yaml || echo "✓ All templates rendered"
```

### Deploy to Cluster

```bash
# Option A: Using make
make install

# Option B: Using helm install
helm install ivig smarterkit \
  -f smarterkit/values.yaml \
  -f smarterkit/values-config.yaml \
  -f production-values.yaml \
  --set-string database.password='<secure-database-password>' \
  --set-string services.isvd.config.adminPassword='<secure-ldap-password>' \
  --set-string services.isvdseed.config.adminPassword='<secure-ldap-password>' \
  -n ivig

# Option C: Using kubectl apply (from rendered output)
kubectl apply -f /tmp/ivig-helm/rendered-prod.yaml
```

### Verify Deployment

```bash
# Monitor pods
make status

# Tail logs
make logs

# Forward ports
make port-forward

# Run diagnostics
make troubleshoot
```

---

## Common Customizations

### Change Liberty HTTP Port

```yaml
# production-values.yaml
services:
  isvgim:
    liberty:
      httpPort: 8080  # Change from 9080
      httpsPort: 8443  # Change from 9443
```

### Enable LDAP High-Consistency Routing

```yaml
# production-values.yaml
services:
  isvdproxy:
    config:
      highConsistency: true
      sessionAffinity: true  # Sticky backend connections
```

### Increase Application Memory

```yaml
# production-values.yaml
services:
  isvgim:
    liberty:
      jvmHeap: "-Xms4096m -Xmx8192m"  # 8GB heap for large deployments

resources:
  limits:
    memory: "10Gi"  # Adjust pod limit accordingly
```

### Enable Analytics/Risk Engine

```yaml
# production-values.yaml
general:
  install:
    deployAnalytics: true

services:
  analytics:
    enabled: true
```

---

## Next Steps

After successful deployment:

1. **Change default password**:
   ```bash
   kubectl port-forward -n ivig svc/isvgim 9080:9080
   # Visit http://localhost:9080/
   # Login as: admin / password
   # Change password in security settings
   ```

2. **Configure external authentication** (Optional):
   - OIDC configuration
   - SAML integration
   - See [CONFIGURATION-OVERRIDES.md](./docs/CONFIGURATION-OVERRIDES.md)

3. **Set up monitoring**:
   ```bash
   # View metrics
   kubectl top pod -n ivig
   
   # Enable Prometheus (optional)
   # See docs for details
   ```

4. **Configure backup**:
   - Database: Aurora automated backups
   - Directory: See [RECOVERY.md](./docs/RECOVERY.md)

5. **Document your configuration**:
   - Commit `production-values.yaml` to your repository
   - Document any customizations
   - Keep secrets in Vault or AWS Secrets Manager

---

## Troubleshooting

### "Pod won't start"

```bash
# Check pod events
kubectl describe pod <pod-name> -n ivig | grep -A 5 "Events:"

# Check logs
kubectl logs <pod-name> -n ivig --all-containers=true

# See detailed guide
make troubleshoot
# OR
cat docs/TROUBLESHOOTING-TIPS.md
```

### "JDBC connection refused"

```bash
# 1. Can we reach Aurora?
kubectl run -it --rm debug --image=alpine:latest --restart=Never -- \
  nc -zv mydb.xxxxxx.us-east-1.rds.amazonaws.com 5432

# 2. Check JDBC URL
kubectl get configmap isvgim-config -n ivig -o yaml | grep jdbc

# 3. Verify password
echo $DB_PASSWORD  # Should not be empty
```

**See [TROUBLESHOOTING-TIPS.md](./docs/TROUBLESHOOTING-TIPS.md) for complete diagnostics**

### "Cannot connect to LDAP"

```bash
# Wait for directory to initialize (2-5 minutes)
kubectl logs -f deployment/isvd-seed -n ivig

# Check proxy is running
kubectl get pod -n ivig -l app=isvd-proxy

# Test LDAP connectivity
kubectl run -it --rm debug --image=alpine:latest --restart=Never -- \
  nc -zv isvd-proxy.ivig.svc.cluster.local 389
```

---

## Documentation Index

| Document | Purpose |
|----------|---------|
| [DEPLOYMENT-GUIDE.md](./docs/DEPLOYMENT-GUIDE.md) | Complete deployment guide |
| [TROUBLESHOOTING-TIPS.md](./docs/TROUBLESHOOTING-TIPS.md) | Quick troubleshooting reference |
| [HELM-VALUES-REFERENCE.md](./docs/HELM-VALUES-REFERENCE.md) | All configurable values |
| [CONFIGURATION-OVERRIDES.md](./docs/CONFIGURATION-OVERRIDES.md) | Product-specific configuration |
| [LDAP-TOPOLOGY.md](./docs/LDAP-TOPOLOGY.md) | Directory architecture |
| [RECOVERY.md](./docs/RECOVERY.md) | Backup and recovery procedures |
| [LIBERTY-CONFIGURATION.md](./docs/LIBERTY-CONFIGURATION.md) | Liberty application settings |

---

## Getting Help

1. **Quick issues**: See [TROUBLESHOOTING-TIPS.md](./docs/TROUBLESHOOTING-TIPS.md)
2. **Configuration questions**: See [HELM-VALUES-REFERENCE.md](./docs/HELM-VALUES-REFERENCE.md)
3. **Deployment procedures**: See [DEPLOYMENT-GUIDE.md](./docs/DEPLOYMENT-GUIDE.md)
4. **Directory setup**: See [LDAP-TOPOLOGY.md](./docs/LDAP-TOPOLOGY.md)
5. **Recovery procedures**: See [RECOVERY.md](./docs/RECOVERY.md)

---

## Cleanup

To remove IVIG from your cluster:

```bash
# Option A: Using make
make uninstall

# Option B: Using helm
helm uninstall ivig -n ivig

# Delete namespace (if no longer needed)
kubectl delete namespace ivig
```

---

**Last Updated**: 2024-11-28  
**Helm Chart**: smarterkit/  
**Kubernetes**: 1.24+  
**Helm**: 3.18+

Ready to deploy? Start with:
```bash
make install-demo
```
