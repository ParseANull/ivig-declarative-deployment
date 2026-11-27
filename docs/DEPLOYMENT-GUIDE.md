# IVIG Helm Chart Deployment Guide

This guide helps operators deploy the IVIG Helm chart to Amazon EKS with customized configuration for their environment.

## Table of Contents

1. [Deployment Overview](#deployment-overview)
2. [Pre-Deployment Checklist](#pre-deployment-checklist)
3. [Helm Values and Configuration](#helm-values-and-configuration)
4. [Deployment Workflow](#deployment-workflow)
5. [Render, Verify, Deploy](#render-verify-deploy)
6. [Troubleshooting](#troubleshooting)
7. [Recovery and Rollback](#recovery-and-rollback)

## Deployment Overview

The IVIG Helm chart (`smarterkit/`) deploys:

- **IVIG Application**: WebSphere Liberty running IBM Verify Identity Governance
- **IVD/SDS Directory**: Operational directory backend with high-consistency proxy
- **IVD Seed**: Directory initialization service
- **ISVDI Dispatcher**: SDI adapter for directory operations
- **ISVART**: Analytics and Risk Engine
- **Database**: Aurora PostgreSQL (production) or demo PostgreSQL (development)
- **MQ**: IBM MQ queue manager (optional)

The chart supports **two deployment modes**:

| Mode | Description | Use Case |
|------|-------------|----------|
| **Demo** | Bundled data services (PostgreSQL, IVD, MQ, analytics) | Development, testing, proof-of-concept |
| **External** | External Aurora PostgreSQL; bundled directory and analytics optional | Production environments |

## Pre-Deployment Checklist

### Environment Prerequisites

- [ ] **Helm 3.18+** installed and configured
  ```bash
  helm version --template '{{ .Version }}'
  ```

- [ ] **kubectl** configured for target EKS cluster
  ```bash
  kubectl cluster-info
  kubectl auth can-i create deployments --all-namespaces
  ```

- [ ] **Namespace created** (or will be created by Helm)
  ```bash
  kubectl create namespace ivig --dry-run=client -o yaml | kubectl apply -f -
  ```

- [ ] **Storage classes** available (EBS, EFS)
  ```bash
  kubectl get storageclass
  ```

- [ ] **Secret provider** configured (AWS Secrets Manager, HashiCorp Vault, or Kubernetes Secrets)
  - See [VAULT.md](./VAULT.md) for secret management patterns

### Image and Registry Access

- [ ] **IBM image registry** credentials configured
  - Credentials required for IBM Verify 11.0.3.x images
  - Create a Kubernetes secret:
    ```bash
    kubectl create secret docker-registry ibm-image-secret \
      --docker-server=<registry> \
      --docker-username=<username> \
      --docker-password=<password> \
      --docker-email=<email> \
      -n ivig
    ```

- [ ] **Image registry mirror** (if using a private registry)
  - Configure in `values.yaml`: `global.image.registry`

### Database Preparation

#### Demo Mode
- No database preparation needed; PostgreSQL 15.18 deploys automatically

#### External Aurora Mode
- [ ] **Aurora PostgreSQL cluster** created and accessible
- [ ] **Database user and password** configured
  - Database: `ivig`
  - User: `ivig_app` (or custom)
  - Ensure user has schema creation privileges
- [ ] **Network connectivity** verified
  - Security groups allow EKS pods to reach Aurora on port 5432
  - Test: `nc -zv <aurora-host> 5432` from EKS node
- [ ] **TLS/SSL certificates** (if requiring encrypted connections)
  - PostgreSQL server certificate (CA bundle)
  - Configure in `values.yaml`: `database.db.security.*`

### Directory Infrastructure

#### Demo Mode
- [ ] Directory backend will be automatically created
- [ ] Proxy will be deployed for high-consistency routing

#### Operational (EKS Cluster)
- [ ] **IVD/SDS backend topology** designed
  - Number of backends (replicas)
  - Replication agreements
  - See [LDAP-TOPOLOGY.md](./LDAP-TOPOLOGY.md)

### Secrets and Certificates

- [ ] **TLS certificates** prepared
  - Cluster TLS certificate and key (for LDAPS, HTTPS)
  - Intermediate/root CA certificates
  - Configure in `values.yaml`: `tls.*`

- [ ] **Service account passwords** configured
  - Directory admin bind password
  - Application user passwords
  - Configure in `values.yaml` or external secrets
  - See [VAULT.md](./VAULT.md) for secure injection patterns

- [ ] **API keys and secrets** secured
  - Office 365 client secrets
  - OIDC secrets
  - Configure via external secrets provider (not in Git)

## Helm Values and Configuration

### Values File Hierarchy

Helm applies values in order (last wins):

1. **smarterkit/Chart.yaml**: Chart metadata and dependencies
2. **smarterkit/values.yaml**: Default values and structure (committed to Git)
3. **smarterkit/values-config.yaml**: Configuration options reference (committed to Git)
4. **Custom values**: Environment-specific overrides (`-f environment-values.yaml`)
5. **CLI overrides**: `--set` and `--set-string` flags (highest priority)

```bash
# Example: stack values files for environment-specific deployment
helm template ivig smarterkit \
  -f smarterkit/values.yaml \
  -f smarterkit/values-config.yaml \
  -f production-values.yaml \
  --set database.host=aurora.example.com \
  --set-string database.password=<secret> \
  > rendered.yaml
```

### Configuration Sections

| Section | Purpose | Reference |
|---------|---------|-----------|
| `global` | Global settings (image registry, TLS, namespaces) | values.yaml:50-100 |
| `general.install` | Service deployment flags (deployDb, deployLdap, etc.) | values.yaml:150-180 |
| `database` | Aurora/external PostgreSQL connection | values.yaml:200-250 |
| `services.isvgim.liberty` | IVIG Liberty application settings | [LIBERTY-CONFIGURATION.md](./LIBERTY-CONFIGURATION.md) |
| `services.isvd.config` | IVD/SDS server configuration | [PRODUCT-CONFIGURATION-CATALOG.md](./PRODUCT-CONFIGURATION-CATALOG.md) |
| `services.isvdproxy.config` | IVD Proxy high-consistency routing | [LDAP-TOPOLOGY.md](./LDAP-TOPOLOGY.md) |
| `services.isvdseed.config` | Directory seed initialization | [PRODUCT-CONFIGURATION-CATALOG.md](./PRODUCT-CONFIGURATION-CATALOG.md) |
| `tls` | TLS/SSL certificate configuration | [DECISIONS.md](./DECISIONS.md) |

### Common Customizations

#### 1. Enable External Aurora Database

Create `production-values.yaml`:

```yaml
general:
  install:
    deployDb: false  # Disable bundled PostgreSQL

database:
  host: "mydb.xxxxxx.us-east-1.rds.amazonaws.com"
  port: 5432
  name: "ivig"
  username: "ivig_app"
  # password: Use --set-string or external secrets
  db:
    security:
      protocol: "ssl"
      sslMode: "require"
      # Optional: provide CA certificate for server verification
      caCert: |
        -----BEGIN CERTIFICATE-----
        ...
        -----END CERTIFICATE-----
```

#### 2. Enable High-Consistency LDAP Proxy

```yaml
services:
  isvdproxy:
    config:
      highConsistency: true
      partitionCount: 3
      sessionAffinity: true  # Sticky backend connections
```

#### 3. Customize IVIG Liberty Configuration

```yaml
services:
  isvgim:
    liberty:
      httpPort: 9080
      httpsPort: 9443
      tlsEnabled: true
      tlsVersion: "TLSv1.3"
      compression: true
      headerPassThrough: true
```

#### 4. Enable Analytics/Risk Engine

```yaml
general:
  install:
    deployAnalytics: true

services:
  analytics:
    config:
      enabled: true
      sparkMaster: "k8s://https://kubernetes.default:443"
```

## Deployment Workflow

### Step 1: Prepare Environment-Specific Values

```bash
# 1. Copy template values file
cp smarterkit/values-config.yaml production-values.yaml

# 2. Customize for your environment
# - Edit database connection details
# - Set deployment flags (which services to deploy)
# - Configure TLS certificates
# - Inject secrets via environment variables or Vault

# 3. Validate YAML syntax
helm template --values production-values.yaml --debug > /dev/null
```

### Step 2: Validate Chart

```bash
# Pre-flight validation (no Helm install)
./validate-templates.ps1  # PowerShell
# or
./validate-chart.sh lint  # Bash

# Results: 20 checks pass, no hardcoded secrets
```

### Step 3: Render Templates

```bash
# Render to file for review
helm template ivig smarterkit \
  -f smarterkit/values.yaml \
  -f smarterkit/values-config.yaml \
  -f production-values.yaml \
  -n ivig \
  > rendered-manifests.yaml

# Review the output
wc -l rendered-manifests.yaml  # Expect 100-500 lines
grep "^kind:" rendered-manifests.yaml | sort | uniq -c  # Count resource types
```

### Step 4: Review Rendered Output

**Security Review Checklist**:

- [ ] No plaintext passwords in ConfigMaps or Deployments
  ```bash
  grep -i "password.*=" rendered-manifests.yaml | grep -v "{{" | grep -v "#"
  ```

- [ ] All secrets reference external secret provider or k8s Secrets
  ```bash
  grep "secretRef:" rendered-manifests.yaml
  ```

- [ ] No hardcoded API keys or OAuth secrets
  ```bash
  grep -E "(client.secret|api.key|oauth.*secret)" rendered-manifests.yaml
  ```

- [ ] TLS is enabled for all inter-service communication
  ```bash
  grep -i "tls:" rendered-manifests.yaml | head -5
  ```

**Functional Review Checklist**:

- [ ] All required ConfigMaps present (config, secrets, certificates)
  ```bash
  grep "^kind: ConfigMap" rendered-manifests.yaml
  ```

- [ ] All required Deployments present (application, directory, analytics)
  ```bash
  grep "^kind: Deployment" rendered-manifests.yaml
  ```

- [ ] All required Services present (LDAP, LDAPS, Liberty, analytics)
  ```bash
  grep "^kind: Service" rendered-manifests.yaml
  ```

- [ ] No unrendered Helm template syntax
  ```bash
  grep "{{.*}}" rendered-manifests.yaml
  ```

### Step 5: Deploy to Cluster

```bash
# Option A: Using helm install
helm install ivig smarterkit \
  -f smarterkit/values.yaml \
  -f smarterkit/values-config.yaml \
  -f production-values.yaml \
  -n ivig \
  --create-namespace

# Option B: Using kubectl (from rendered manifests)
kubectl apply -f rendered-manifests.yaml

# Option C: Using GitOps (Argo CD)
# Commit rendered-manifests.yaml or values to Git
# Configure Argo CD Application to sync automatically
# See ARGO-CD.md for details
```

### Step 6: Verify Deployment

```bash
# Wait for pods to be ready
kubectl wait --for=condition=ready pod \
  -l app=isvgim \
  -n ivig \
  --timeout=300s

# Check pod status
kubectl get pods -n ivig

# Check deployment events
kubectl describe deployment isvgim -n ivig

# Tail logs
kubectl logs -f deployment/isvgim -n ivig

# Port-forward to test connectivity
kubectl port-forward -n ivig svc/isvgim 9080:9080
# Visit http://localhost:9080/
```

## Render, Verify, Deploy

The recommended workflow minimizes risk and enables rollback:

```
┌─────────────────────────────────────────────────────────┐
│ 1. Prepare Values                                       │
│    └─ Create environment-values.yaml                   │
└──────────────────┬──────────────────────────────────────┘
                   │
┌──────────────────▼──────────────────────────────────────┐
│ 2. Validate Chart                                       │
│    └─ helm lint smarterkit/                            │
│    └─ ./validate-templates.ps1                        │
└──────────────────┬──────────────────────────────────────┘
                   │
┌──────────────────▼──────────────────────────────────────┐
│ 3. Render Templates                                     │
│    └─ helm template > rendered.yaml                    │
└──────────────────┬──────────────────────────────────────┘
                   │
┌──────────────────▼──────────────────────────────────────┐
│ 4. Review Rendered Output                               │
│    └─ Security checklist (secrets, TLS)                │
│    └─ Functional checklist (resources, syntax)         │
└──────────────────┬──────────────────────────────────────┘
                   │
┌──────────────────▼──────────────────────────────────────┐
│ 5. Deploy to EKS                                        │
│    └─ kubectl apply -f rendered.yaml                   │
│    └─ OR helm install (live rendering)                 │
└──────────────────┬──────────────────────────────────────┘
                   │
┌──────────────────▼──────────────────────────────────────┐
│ 6. Verify Health                                        │
│    └─ kubectl get pods, describe, logs                 │
│    └─ Endpoint connectivity tests                      │
│    └─ Smoke tests (login, LDAP search)                 │
└─────────────────────────────────────────────────────────┘
```

**Advantages of render-verify-deploy**:

✅ **Auditability**: Review all manifests before deployment  
✅ **Reproducibility**: Same rendered output every time  
✅ **Rollback**: Easy to revert by applying old rendered manifests  
✅ **CI/CD Integration**: Render step in pipeline, review in pull request  

## Troubleshooting

### Pod Fails to Start

**Symptom**: `kubectl describe pod` shows `ImagePullBackOff`, `CrashLoopBackOff`, or `Pending`

**Diagnosis**:

```bash
# Check pod events and logs
kubectl describe pod <pod-name> -n ivig
kubectl logs <pod-name> -n ivig --all-containers=true

# Check image availability
kubectl get events -n ivig --sort-by='.lastTimestamp' | tail -20
```

**Solutions**:

| Issue | Solution |
|-------|----------|
| `ImagePullBackOff` | Check image registry credentials and URL in `global.image.registry` |
| `CrashLoopBackOff` | Check application logs; ensure required ConfigMaps/Secrets exist |
| `Pending` | Check storage availability; ensure PersistentVolumes can be provisioned |

### Database Connection Fails

**Symptom**: Liberty logs show "Cannot connect to database" or "JDBC connection refused"

**Diagnosis**:

```bash
# Check database URL in rendered ConfigMap
kubectl get configmap isvgim-config -n ivig -o yaml | grep -i "jdbc.url"

# Test network connectivity from pod
kubectl run -it --rm debug --image=alpine:latest --restart=Never -- \
  nc -zv <aurora-host> 5432

# Check database credentials
echo $DB_PASSWORD  # Should not be empty
```

**Solutions**:

1. **Verify Aurora security group** allows inbound on port 5432 from EKS nodes
2. **Check database username/password** in `production-values.yaml`
3. **Verify database name** exists in Aurora (`ivig` by default)
4. **Check TLS requirements**: If Aurora requires SSL, ensure `database.db.security.protocol=ssl` and CA certificate configured
5. **Verify DNS resolution**: Can pods resolve Aurora hostname?
   ```bash
   kubectl run -it --rm debug --image=alpine:latest --restart=Never -- \
     nslookup <aurora-host>
   ```

### LDAP/Directory Issues

**Symptom**: "Cannot connect to directory" in logs, or LDAP operations fail

**Diagnosis**:

```bash
# Check IVD deployment
kubectl get deployment -n ivig | grep isvd

# Check IVD proxy service
kubectl get svc -n ivig | grep proxy

# Test LDAP connectivity
kubectl run -it --rm debug --image=alpine:latest --restart=Never -- \
  nc -zv isvd-proxy 389
```

**Solutions**:

1. **Wait for IVD to initialize**: Directory seed takes 2-5 minutes
2. **Check IVD logs**: `kubectl logs -f deployment/isvd-seed -n ivig`
3. **Verify LDAP bind credentials**: Check directory admin password in Secrets
4. **Check high-consistency routing**: Ensure proxy is healthy
   ```bash
   kubectl get pod -n ivig -l app=isvd-proxy -o wide
   ```

### Configuration Not Applied

**Symptom**: Override value not reflected in running pod (e.g., Liberty HTTP port)

**Diagnosis**:

```bash
# 1. Verify value is in rendered output
grep "httpPort" rendered-manifests.yaml

# 2. Check ConfigMap content
kubectl get configmap isvgim-liberty-config -n ivig -o yaml

# 3. Verify pod reloaded the config
kubectl rollout status deployment/isvgim -n ivig
```

**Solutions**:

1. **Re-render and re-deploy** after changing values
2. **Restart pods** to pick up ConfigMap changes:
   ```bash
   kubectl rollout restart deployment/isvgim -n ivig
   ```
3. **Check if value exists in ConfigMap** (not all values are automatically templated)

### High Memory or CPU Usage

**Symptom**: Pod repeatedly crashes due to `OOMKilled`, or reaches resource limits

**Diagnosis**:

```bash
# Check resource usage
kubectl top pod -n ivig | grep isvgim

# Check requested vs. actual
kubectl get pod -o json -n ivig | \
  jq '.items[] | .spec.containers[] | {name: .name, requests: .resources.requests, limits: .resources.limits}'
```

**Solutions**:

1. **Increase resource limits** in values:
   ```yaml
   resources:
     requests:
       memory: "2Gi"
       cpu: "1000m"
     limits:
       memory: "4Gi"
       cpu: "2000m"
   ```
2. **Tune application heap size** for Liberty and directory:
   ```yaml
   services:
     isvgim:
       liberty:
         jvmHeap: "-Xmx2048m"
   ```
3. **Enable pod autoscaling** (HPA):
   ```bash
   kubectl autoscale deployment isvgim --min=2 --max=10 --cpu-percent=80 -n ivig
   ```

### Persistent Volume Claims Stuck in `Pending`

**Symptom**: `kubectl get pvc -n ivig` shows `Pending` status

**Diagnosis**:

```bash
# Check PVC events
kubectl describe pvc -n ivig

# Check available storage classes
kubectl get storageclass
```

**Solutions**:

1. **Ensure storage class exists**:
   ```bash
   kubectl get storageclass
   # If none, create one (e.g., gp3-ebs for EBS)
   ```
2. **Increase EBS volume quota** in AWS account
3. **Specify storage class** in values:
   ```yaml
   persistence:
     storageClass: "gp3-ebs"
   ```

## Recovery and Rollback

### Rollback to Previous Deployment

**Option 1: Helm Rollback** (if using `helm install`):

```bash
# List release history
helm history ivig -n ivig

# Rollback to previous release
helm rollback ivig 1 -n ivig  # 1 = revision number

# Verify rollback
helm status ivig -n ivig
```

**Option 2: Git Revert** (if using GitOps/Argo CD):

```bash
# Revert to previous commit
git revert <bad-commit-hash>
git push

# Argo CD automatically syncs to previous state
```

**Option 3: Manual Restore** (if using `kubectl apply`):

```bash
# Apply previous rendered manifests
kubectl apply -f rendered-manifests-previous.yaml
```

### Database Recovery

**For Aurora PostgreSQL**:

1. **Restore from snapshot** (AWS Console)
2. **Point-in-time recovery** (AWS RDS)
3. **Manual backup** (documented in [RECOVERY.md](./RECOVERY.md))

**For demo PostgreSQL** (bundled):

1. **Restore from PVC snapshot** (if available)
2. **Re-seed from backup**:
   ```bash
   kubectl delete pod -l app=postgres -n ivig
   # New pod recreates database (lossy)
   ```

### Directory Recovery

See [RECOVERY.md](./RECOVERY.md) for directory-specific recovery procedures.

---

**Last Updated**: 2024-11-28  
**Helm Chart Version**: Check `smarterkit/Chart.yaml` for current version  
**Compatible With**: IVIG 11.0.3.x, Kubernetes 1.24+, Helm 3.18+
