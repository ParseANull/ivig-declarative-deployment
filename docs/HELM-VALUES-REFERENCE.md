# Helm Values Reference

Complete reference for all configurable values in the IVIG Helm chart (`smarterkit/`).

This document describes every value field, its purpose, default value, and when to modify it.

## Table of Contents

1. [Global Settings](#global-settings)
2. [Service Installation Flags](#service-installation-flags)
3. [Database Configuration](#database-configuration)
4. [IVIG Liberty Application](#ivig-liberty-application)
5. [IVD/SDS Directory](#ivdsds-directory)
6. [Analytics and Risk Engine](#analytics-and-risk-engine)
7. [TLS/SSL Certificates](#tlsssl-certificates)
8. [Image Registry and Secrets](#image-registry-and-secrets)
9. [Resource Limits](#resource-limits)

---

## Global Settings

### `global.namespace`

**Type**: String  
**Default**: `"ivig"`  
**When to modify**: If deploying to a different namespace  
**Example**:
```yaml
global:
  namespace: "identity-governance"
```

### `global.image.registry`

**Type**: String  
**Default**: `"<IBM registry URL>"`  
**When to modify**: If using a private image registry or mirror  
**Example**:
```yaml
global:
  image:
    registry: "myregistry.azurecr.io/ibm"
```

**Note**: Requires image pull secret configured in the same namespace.

### `global.image.pullPolicy`

**Type**: String (enum: `Always`, `IfNotPresent`, `Never`)  
**Default**: `"IfNotPresent"`  
**When to modify**: For development/testing (use `Always`) or restricted networks (use `Never`)  
**Example**:
```yaml
global:
  image:
    pullPolicy: "Always"  # Always pull latest tag
```

### `global.imagePullSecrets`

**Type**: Array of objects  
**Default**: `[]`  
**When to modify**: If using private image registry  
**Example**:
```yaml
global:
  imagePullSecrets:
    - name: "ibm-image-secret"  # Must exist in namespace
    - name: "private-registry-secret"
```

**Setup**:
```bash
kubectl create secret docker-registry ibm-image-secret \
  --docker-server=icr.io \
  --docker-username=<user> \
  --docker-password=<token> \
  -n ivig
```

### `global.tls.enabled`

**Type**: Boolean  
**Default**: `true`  
**When to modify**: Only for development (never disable in production)  
**Example**:
```yaml
global:
  tls:
    enabled: false  # TLS disabled (NOT RECOMMENDED)
```

### `global.tls.minVersion`

**Type**: String (enum: `TLSv1.2`, `TLSv1.3`)  
**Default**: `"TLSv1.3"`  
**When to modify**: If components don't support TLS 1.3  
**Example**:
```yaml
global:
  tls:
    minVersion: "TLSv1.2"  # Support older clients
```

---

## Service Installation Flags

Control which services are deployed. Set to `false` to skip a service and use an external instance instead.

### `general.install.deployDb`

**Type**: Boolean  
**Default**: `true`  
**When to modify**: Set to `false` for production (use external Aurora)  
**Example**:
```yaml
general:
  install:
    deployDb: false  # Use external Aurora, not bundled PostgreSQL
```

**When true**: Deploys PostgreSQL 15.18 internally  
**When false**: Requires `database` values configured for external database

### `general.install.deployLdap`

**Type**: Boolean  
**Default**: `true`  
**When to modify**: Set to `false` to use external LDAP directory  
**Example**:
```yaml
general:
  install:
    deployLdap: false  # Use external directory server
```

**When true**: Deploys IVD/SDS backend and proxy  
**When false**: Requires external LDAP configuration

### `general.install.deployIsvdi`

**Type**: Boolean  
**Default**: `true`  
**When to modify**: Set to `false` if SDI adapter not needed  
**Example**:
```yaml
general:
  install:
    deployIsvdi: false
```

### `general.install.deployIsvart`

**Type**: Boolean  
**Default**: `true`  
**When to modify**: Set to `false` if Analytics not needed  
**Example**:
```yaml
general:
  install:
    deployIsvart: false  # No analytics
```

### `general.install.deployMq`

**Type**: Boolean  
**Default**: `true`  
**When to modify**: Set to `false` for minimal deployment without MQ  
**Example**:
```yaml
general:
  install:
    deployMq: false
```

### `general.install.deployAnalytics`

**Type**: Boolean  
**Default**: `false`  
**When to modify**: Set to `true` to enable Risk Engine analytics  
**Example**:
```yaml
general:
  install:
    deployAnalytics: true
```

**Note**: Experimental; requires Spark cluster or Spark on Kubernetes

---

## Database Configuration

### `database.host`

**Type**: String  
**Default**: `"postgres"` (internal PostgreSQL)  
**When to modify**: For external Aurora  
**Example**:
```yaml
database:
  host: "mydb.xxxxxx.us-east-1.rds.amazonaws.com"
```

### `database.port`

**Type**: Integer  
**Default**: `5432`  
**When to modify**: If Aurora uses non-standard port  
**Example**:
```yaml
database:
  port: 5433
```

### `database.name`

**Type**: String  
**Default**: `"ivig"`  
**When to modify**: If Aurora database name is different  
**Example**:
```yaml
database:
  name: "igov_prod"
```

### `database.username`

**Type**: String  
**Default**: `"ivig_app"`  
**When to modify**: If using different database user  
**Example**:
```yaml
database:
  username: "identity_app"
```

### `database.password`

**Type**: String  
**Default**: Empty (must be provided)  
**When to modify**: Always set (via `--set-string` or external secrets)  
**Example**:
```bash
helm install ivig smarterkit \
  --set-string database.password='<secure-password>'
```

**Security**: Never commit to Git. Use external secrets provider (see VAULT.md)

### `database.db.type`

**Type**: String (enum: `DB2`, `ORACLE`, `POSTGRESQL`)  
**Default**: `"POSTGRESQL"`  
**When to modify**: If using DB2 or Oracle instead of PostgreSQL  
**Example**:
```yaml
database:
  db:
    type: "ORACLE"
```

### `database.db.security.protocol`

**Type**: String (enum: `none`, `ssl`)  
**Default**: `"ssl"`  
**When to modify**: Only for internal testing (never disable in production)  
**Example**:
```yaml
database:
  db:
    security:
      protocol: "ssl"
```

### `database.db.security.sslMode`

**Type**: String (enum: `disable`, `allow`, `prefer`, `require`, `verify-ca`, `verify-full`)  
**Default**: `"require"` (for Aurora)  
**When to modify**: If certificate validation needs adjustment  
**Example**:
```yaml
database:
  db:
    security:
      sslMode: "verify-full"  # Strict certificate validation
```

**Recommended Values**:
- Aurora: `"require"` (minimum) or `"verify-ca"` (better)
- Internal PostgreSQL: `"disable"`

### `database.db.security.caCert`

**Type**: String (PEM format)  
**Default**: Empty  
**When to modify**: If Aurora requires CA certificate for validation  
**Example**:
```yaml
database:
  db:
    security:
      caCert: |
        -----BEGIN CERTIFICATE-----
        MIIBkTCB+wIJAKHHCgWvRwZeMA0GCSqGSIb3DQEBBQUAMBMxETAPBgNVBAMMCENB
        ...
        -----END CERTIFICATE-----
```

**How to get Aurora RDS CA certificate**:
```bash
# Download AWS RDS CA bundle
wget https://truststore.pki.rds.amazonaws.com/rds-ca-2019-root.pem

# Add to values:
kubectl create configmap aurora-ca \
  --from-file=ca.pem=rds-ca-2019-root.pem \
  -n ivig
```

---

## IVIG Liberty Application

### `services.isvgim.liberty.httpPort`

**Type**: Integer  
**Default**: `9080`  
**When to modify**: If port 9080 is unavailable or conflicts  
**Example**:
```yaml
services:
  isvgim:
    liberty:
      httpPort: 8080
```

### `services.isvgim.liberty.httpsPort`

**Type**: Integer  
**Default**: `9443`  
**When to modify**: If port 9443 is unavailable  
**Example**:
```yaml
services:
  isvgim:
    liberty:
      httpsPort: 8443
```

### `services.isvgim.liberty.tlsEnabled`

**Type**: Boolean  
**Default**: `true`  
**When to modify**: Only for development  
**Example**:
```yaml
services:
  isvgim:
    liberty:
      tlsEnabled: false  # NOT RECOMMENDED
```

### `services.isvgim.liberty.tlsVersion`

**Type**: String (enum: `TLSv1.2`, `TLSv1.3`)  
**Default**: `"TLSv1.3"`  
**When to modify**: If clients don't support TLS 1.3  
**Example**:
```yaml
services:
  isvgim:
    liberty:
      tlsVersion: "TLSv1.2"
```

### `services.isvgim.liberty.jvmHeap`

**Type**: String  
**Default**: `"-Xms1024m -Xmx2048m"`  
**When to modify**: If experiencing memory pressure or OOMKilled  
**Example**:
```yaml
services:
  isvgim:
    liberty:
      jvmHeap: "-Xms2048m -Xmx4096m"  # Increase heap to 4GB
```

**Sizing Guide**:
- **Small**: `-Xms512m -Xmx1024m` (< 100 users)
- **Medium**: `-Xms1024m -Xmx2048m` (100-500 users, default)
- **Large**: `-Xms2048m -Xmx4096m` (500+ users)
- **Very Large**: `-Xms4096m -Xmx8192m` (1000+ users)

**Note**: Memory limit should be at least 500MB larger than max heap

### `services.isvgim.liberty.compression`

**Type**: Boolean  
**Default**: `true`  
**When to modify**: Set to `false` if compression causes issues  
**Example**:
```yaml
services:
  isvgim:
    liberty:
      compression: false
```

### `services.isvgim.liberty.headerPassThrough`

**Type**: Boolean  
**Default**: `true`  
**When to modify**: Set to `false` for stricter security (may break integrations)  
**Example**:
```yaml
services:
  isvgim:
    liberty:
      headerPassThrough: false  # Strict header validation
```

---

## IVD/SDS Directory

### `services.isvd.config.serverName`

**Type**: String  
**Default**: `"isvd-server"`  
**When to modify**: For custom server identification  
**Example**:
```yaml
services:
  isvd:
    config:
      serverName: "dir-prod-01"
```

### `services.isvd.config.ldapPort`

**Type**: Integer  
**Default**: `389`  
**When to modify**: If port 389 is unavailable  
**Example**:
```yaml
services:
  isvd:
    config:
      ldapPort: 1389
```

### `services.isvd.config.ldapsPort`

**Type**: Integer  
**Default**: `636`  
**When to modify**: If port 636 is unavailable  
**Example**:
```yaml
services:
  isvd:
    config:
      ldapsPort: 1636
```

### `services.isvd.config.auditEnabled`

**Type**: Boolean  
**Default**: `true`  
**When to modify**: Set to `false` to disable audit logging (not recommended)  
**Example**:
```yaml
services:
  isvd:
    config:
      auditEnabled: false
```

### `services.isvd.config.adminPassword`

**Type**: String  
**Default**: Empty (must be provided)  
**When to modify**: Set via external secrets  
**Example**:
```bash
kubectl create secret generic ldap-admin-creds \
  --from-literal=password='<secure-password>' \
  -n ivig
```

### `services.isvdproxy.config.highConsistency`

**Type**: Boolean  
**Default**: `true`  
**When to modify**: Set to `false` for read-load-balancing mode (not recommended for production)  
**Example**:
```yaml
services:
  isvdproxy:
    config:
      highConsistency: true  # Sticky connections to same backend
```

### `services.isvdproxy.config.sessionAffinity`

**Type**: Boolean  
**Default**: `true`  
**When to modify**: Set to `false` to disable backend affinity  
**Example**:
```yaml
services:
  isvdproxy:
    config:
      sessionAffinity: true
```

### `services.isvdproxy.config.partitionCount`

**Type**: Integer  
**Default**: `1`  
**When to modify**: For multi-partition topology (advanced)  
**Example**:
```yaml
services:
  isvdproxy:
    config:
      partitionCount: 3
```

### `services.isvdseed.config.adminPassword`

**Type**: String  
**Default**: Same as ISVD admin password  
**When to modify**: If seed service needs different password  
**Example**:
```yaml
services:
  isvdseed:
    config:
      adminPassword: "<password>"
```

---

## Analytics and Risk Engine

### `services.analytics.enabled`

**Type**: Boolean  
**Default**: `false`  
**When to modify**: Set to `true` to enable analytics  
**Example**:
```yaml
services:
  analytics:
    enabled: true
```

### `services.analytics.sparkMaster`

**Type**: String  
**Default**: `"k8s://https://kubernetes.default:443"`  
**When to modify**: If using external Spark cluster  
**Example**:
```yaml
services:
  analytics:
    sparkMaster: "spark://spark-master:7077"
```

---

## TLS/SSL Certificates

### `tls.clusterCert`

**Type**: String (PEM format)  
**Default**: Self-signed certificate  
**When to modify**: For production, use signed certificate  
**Example**:
```yaml
tls:
  clusterCert: |
    -----BEGIN CERTIFICATE-----
    MIIBkTCB+wIJAKHHCgWvRwZeMA0GCSqGSIb3DQEBBQUAMBMxETAPBgNVBAMMCENB
    ...
    -----END CERTIFICATE-----
```

**How to generate**:
```bash
# Self-signed (development only)
openssl req -x509 -newkey rsa:2048 -keyout key.pem -out cert.pem -days 365 -nodes

# Production: obtain from CA (DigiCert, Let's Encrypt, internal CA)
```

### `tls.clusterKey`

**Type**: String (PEM format)  
**Default**: Self-signed key  
**When to modify**: For production  
**Example**:
```yaml
tls:
  clusterKey: |
    -----BEGIN PRIVATE KEY-----
    MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQDT...
    ...
    -----END PRIVATE KEY-----
```

### `tls.caCertificates`

**Type**: Array of strings (PEM format)  
**Default**: Empty  
**When to modify**: If trusting self-signed or internal CA  
**Example**:
```yaml
tls:
  caCertificates:
    - |
      -----BEGIN CERTIFICATE-----
      MIIBkTCB+wIJAKHHCgWvRwZeMA0GCSqGSIb3DQEBBQUAMBMxETAPBgNVBAMMCENB
      ...
      -----END CERTIFICATE-----
```

---

## Image Registry and Secrets

### `imagePullSecrets`

**Type**: Array of objects  
**Default**: `[]`  
**When to modify**: If using private image registry  
**Example**:
```yaml
imagePullSecrets:
  - name: "ibm-registry-secret"
  - name: "private-mirror-secret"
```

---

## Resource Limits

### `resources.requests.memory`

**Type**: String (Kubernetes memory format)  
**Default**: `"1Gi"`  
**When to modify**: For high-load environments  
**Example**:
```yaml
resources:
  requests:
    memory: "2Gi"  # Request 2GB guaranteed
```

**Sizing Guide**:
- Small: `1Gi`
- Medium: `2Gi` (recommended)
- Large: `4Gi`
- Very Large: `8Gi` or more

### `resources.requests.cpu`

**Type**: String (Kubernetes CPU format)  
**Default**: `"500m"` (half a CPU core)  
**When to modify**: For high-load environments  
**Example**:
```yaml
resources:
  requests:
    cpu: "1000m"  # Request 1 full CPU core
```

### `resources.limits.memory`

**Type**: String  
**Default**: `"2Gi"`  
**When to modify**: To prevent OOMKilled  
**Example**:
```yaml
resources:
  limits:
    memory: "4Gi"  # Hard limit, pod killed if exceeded
```

**Rule**: Limits should be at least 20-50% higher than requests

### `resources.limits.cpu`

**Type**: String  
**Default**: `"2000m"`  
**When to modify**: For CPU-intensive workloads  
**Example**:
```yaml
resources:
  limits:
    cpu: "4000m"
```

---

## Complete Example: Production Configuration

```yaml
# production-values.yaml
general:
  install:
    deployDb: false        # Use external Aurora
    deployLdap: true       # Internal directory
    deployIsvdi: true      # SDI adapter
    deployIsvart: true     # Analytics optional
    deployMq: false        # Optional

database:
  host: "mydb.xxxxxx.us-east-1.rds.amazonaws.com"
  port: 5432
  name: "ivig"
  username: "ivig_app"
  # password: set via --set-string or external secret
  db:
    type: "POSTGRESQL"
    security:
      protocol: "ssl"
      sslMode: "require"
      caCert: |
        -----BEGIN CERTIFICATE-----
        # RDS CA certificate contents
        -----END CERTIFICATE-----

services:
  isvgim:
    liberty:
      httpPort: 9080
      httpsPort: 9443
      tlsEnabled: true
      tlsVersion: "TLSv1.3"
      jvmHeap: "-Xms2048m -Xmx4096m"
      compression: true
  
  isvd:
    config:
      auditEnabled: true
      ldapsPort: 636
  
  isvdproxy:
    config:
      highConsistency: true
      sessionAffinity: true
      partitionCount: 1

tls:
  clusterCert: |
    -----BEGIN CERTIFICATE-----
    # Production certificate from CA
    -----END CERTIFICATE-----
  clusterKey: |
    -----BEGIN PRIVATE KEY-----
    # Production private key
    -----END PRIVATE KEY-----

resources:
  requests:
    memory: "2Gi"
    cpu: "1000m"
  limits:
    memory: "4Gi"
    cpu: "2000m"

global:
  tls:
    minVersion: "TLSv1.3"
```

**Deploy with**:
```bash
helm install ivig smarterkit \
  -f smarterkit/values.yaml \
  -f smarterkit/values-config.yaml \
  -f production-values.yaml \
  --set-string database.password='<secure-password>' \
  --set-string services.isvd.config.adminPassword='<secure-password>' \
  -n ivig
```

---

**Last Updated**: 2024-11-28  
**Helm Chart**: smarterkit/  
**Chart Version**: Check `smarterkit/Chart.yaml`  
**Kubernetes**: 1.24+
