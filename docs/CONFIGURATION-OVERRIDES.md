# Configuration Override Guide

This guide explains how to safely uncomment and override configuration options for IVIG and its components using Helm values.

## Overview

The declarative deployment chart exposes configuration options for each component through the `values.yaml` file. All options are **commented by default** to preserve native product defaults. This approach ensures:

- **Safety**: No accidental changes to production behavior
- **Clarity**: Defaults are explicitly documented inline
- **Flexibility**: Override only what you need
- **Auditability**: Git history shows exactly what was changed

## General Pattern

For each product component, configuration is organized under `services.<component>.config` in `values.yaml`:

```yaml
services:
  <component>:
    config:
      # Commented options below
      # Uncomment and modify to override defaults
      #option1: value1
      #option2: value2
```

To enable an override:
1. Locate the component's configuration section in `values.yaml`
2. Uncomment the desired options
3. Modify the value as needed
4. Use `helm template` or `helm install` to render/deploy

## Component-Specific Guides

### IBM Verify Directory Server (IVD)

**Configuration section**: `services.isvd.config`

**Key configuration categories**:

| Category | Key Options | Typical Use Cases |
|----------|-------------|-------------------|
| **Server Identity** | `serverId` | Unique topology identification |
| **LDAP Ports** | `ldapPort`, `ldapsPort` | Custom port assignment (ldapPort=0 disables LDAP, enforces LDAPS) |
| **Admin Credentials** | `adminDN`, `adminPassword` | Override default admin identity; password ref format: `secret:isvdcred/key` |
| **Audit Logging** | `auditEnabled`, `auditToFile`, `auditJsonFormat` | Enable operation logging; choose file vs buffer; JSON format |
| **Audit Operations** | `auditOperations.{add,bind,compare,delete,modify,...}` | Granular control over which operations are audited |
| **Password Policy** | `passwordPolicyEnabled` | Enforce IBM administrative password policy |
| **TLS/SSL** | `tlsProtocols`, `tlsAuthMode`, `tlsCertLabel`, `tlsFips` | TLS 1.3 enforcement, mutual auth, certificate selection, FIPS |
| **License** | `licenseAcceptance`, `licenseKey` | License type ("limited", "standard", "enterprise"); material (never commit key) |

**Example: Enable audit logging for critical operations**

```yaml
services:
  isvd:
    config:
      auditEnabled: true
      auditToFile: true
      auditJsonFormat: true
      auditOperations:
        add: true
        bind: true
        delete: true
        modify: true
        modifyDn: true
        compare: false        # Disable high-volume operations
        search: false
```

**Validation**:
```bash
# Preview rendered configuration
helm template ivig smarterkit -f values-prod.yaml | grep -A 50 "audit:"

# Apply dry-run to verify
helm install ivig smarterkit -f values-prod.yaml --dry-run --debug
```

### IBM Verify Directory Proxy

**Configuration section**: `services.isvdproxy.config`

**Key configuration categories**:

| Category | Key Options | Typical Use Cases |
|----------|-------------|-------------------|
| **Proxy Identity** | `proxyId` | Unique proxy identifier in topology |
| **LDAP Port** | `ldapPort` | Custom LDAP listener port (0 disables) |
| **Routing & Consistency** | `highConsistency`, `numPartitions` | High-consistency routing for critical writes; partition count for load distribution |
| **TLS/SSL** | `tlsProtocols`, `tlsAuthMode`, `tlsCertLabel` | TLS protocol selection, mutual authentication, certificate label |
| **Audit** | `auditEnabled` | Enable proxy operation audit logging |

**Example: Enable high-consistency routing**

```yaml
services:
  isvdproxy:
    config:
      proxyId: isvd-proxy-operational
      highConsistency: true
      numPartitions: 1
      tlsProtocols:
        - "TLS13"
      auditEnabled: true
```

**Validation**:
```bash
helm template ivig smarterkit -f values-prod.yaml | grep -A 20 "proxy:" | grep -A 5 "consistency"
```

### IBM Verify Directory Integrator (ISVDI/SDI)

**Configuration section**: `services.isvdi.config`

**Key configuration categories**:

| Category | Key Options | Typical Use Cases |
|----------|-------------|-------------------|
| **Logging** | `logging.level`, `logging.maxFileSize`, `logging.maxFiles` | Control dispatch verbosity; tune log rotation |
| **TLS/SSL** | `tlsProtocols`, `tlsAuthMode`, `tlsCertLabel`, `tlsFips` | TLS version, mutual auth, certificate, FIPS |
| **License** | `licenseAcceptance`, `licenseKey` | License type and material |

**Example: Enable debug logging for troubleshooting**

```yaml
services:
  isvdi:
    config:
      logging:
        level: DEBUG
        maxFileSize: 100
        maxFiles: 20
      tlsProtocols:
        - "TLS13"
```

**Validation**:
```bash
helm template ivig smarterkit -f values-prod.yaml | grep -A 10 "logging:"
```

**Note**: Script autodiscovery and plugin loading paths are preserved and cannot be overridden through values. Modify `config/adapters/isvdi_config.yaml` directly only for undocumented behavior.

### IBM Verify Analytics & Risk (ISVART)

**Configuration section**: `services.isvart.config`

**Key configuration categories**:

| Category | Key Options | Typical Use Cases |
|----------|-------------|-------------------|
| **HTTP/HTTPS Ports** | `httpPort`, `httpsPort`, `externalPort` | Custom listener ports |
| **Connection Settings** | `connectionTimeout`, `readTimeout`, `maxConnections` | Tune for network/workload |
| **TLS/SSL** | `tlsEnabled`, `tlsProtocols`, `tlsCertLabel`, `tlsFips` | HTTPS enforcement, protocol version, certificate, FIPS |
| **Logging** | `logging.level`, `logging.maxFileSize`, `logging.maxFiles` | Verbosity and rotation |
| **Audit & Metrics** | `auditEnabled`, `metricsEnabled` | Operational instrumentation |

**Example: Secure ISVART with TLS 1.3**

```yaml
services:
  isvart:
    config:
      httpsPort: 9472
      tlsEnabled: true
      tlsProtocols:
        - "TLSv1.3"
      tlsCertLabel: isvart-tls
      connectionTimeout: 60000
      maxConnections: 500
      metricsEnabled: true
```

**Validation**: ISVART uses JSON format; validate syntax:
```bash
helm template ivig smarterkit -f values-prod.yaml | grep -A 50 '"service"' | python3 -m json.tool
```

### Local PostgreSQL (Demo Only)

**Configuration section**: `services.postgres.config`

**Key configuration categories**:

| Category | Key Options | Typical Use Cases |
|----------|-------------|-------------------|
| **Connections** | `maxConnections` | Total concurrent connection limit |
| **Memory** | `sharedBuffers`, `effectiveCacheSize` | Tune for workload and available RAM |
| **Write-Ahead Logging** | `walLevel`, `maxWalSenders`, `walKeepSize` | Replication configuration |
| **SSL/TLS** | `sslEnabled`, `sslCertFile`, `sslKeyFile` | HTTPS encryption |
| **Logging** | `logConnections`, `logDisconnections`, `logStatement`, `logMinDuration` | Operational monitoring |

**Example: Production-like configuration (demo only)**

```yaml
services:
  postgres:
    config:
      maxConnections: 400
      sharedBuffers: "2GB"
      effectiveCacheSize: "4GB"
      walLevel: "replica"
      maxWalSenders: 5
      walKeepSize: "1GB"
      sslEnabled: true
      sslCertFile: "/var/lib/postgresql/server.crt"
      sslKeyFile: "/var/lib/postgresql/server.key"
      logStatement: "mod"
      logMinDuration: 1000
```

**⚠️ IMPORTANT**: This PostgreSQL configuration is **demo-only**. Production databases use external Amazon Aurora PostgreSQL, configured and managed in a separate AWS Infrastructure-as-Code repository.

**Validation**:
```bash
helm template ivig smarterkit -f values-prod.yaml | grep "max_connections\|shared_buffers\|ssl ="
```

## Common Workflow: Preparing an Override File

### Step 1: Create an override values file
```bash
# Start with the default
cp smarterkit/values.yaml my-prod-overrides.yaml

# Edit and uncomment only the options you need
# Leave the rest commented
```

### Step 2: Preview rendered output
```bash
# View the rendered configuration for a specific component
helm template ivig smarterkit -f my-prod-overrides.yaml | grep -A 30 "audit:"  # Example: view audit section
```

### Step 3: Validate the override
```bash
# Render the entire chart and check for errors
helm template ivig smarterkit -f my-prod-overrides.yaml --debug

# Or use the validation script (requires Helm 3.18+):
pwsh scripts/test-value-renders.ps1  # Windows
bash scripts/test-value-renders.sh   # Linux/macOS
```

### Step 4: Apply to cluster
```bash
# Dry-run first
helm install ivig smarterkit -f my-prod-overrides.yaml --dry-run --debug

# Then install
helm install ivig smarterkit -f my-prod-overrides.yaml

# Or upgrade if already installed
helm upgrade ivig smarterkit -f my-prod-overrides.yaml
```

## Troubleshooting

### "Pattern not found in rendered output"
**Problem**: The override wasn't applied.

**Solution**:
1. Verify the YAML structure is correct (no extra indentation, correct key names)
2. Check for YAML syntax errors:
   ```bash
   helm template ivig smarterkit -f my-overrides.yaml | head -50
   ```
3. Confirm the value file is being passed:
   ```bash
   helm template ivig smarterkit -f my-overrides.yaml --debug 2>&1 | grep "my-overrides"
   ```

### "Helm template: execution error"
**Problem**: Template rendering failed.

**Solution**:
1. Check YAML indentation (Helm is strict about whitespace)
2. Verify all quoted values are properly closed
3. Look for undefined values (e.g., referencing a path that doesn't exist)
   ```bash
   helm template ivig smarterkit -f my-overrides.yaml 2>&1
   ```

### "Config changes didn't take effect after deploy"
**Problem**: Pod is running but configuration wasn't updated.

**Solution**:
1. Verify the ConfigMap was updated:
   ```bash
   kubectl get configmap -n ivig -o yaml | grep -A 5 "serverId"
   ```
2. Check if the pod was restarted (required for config file changes):
   ```bash
   kubectl rollout restart deployment isvd -n ivig
   ```
3. Verify the mounted file was updated:
   ```bash
   kubectl exec -it pod/isvd-0 -n ivig -- cat /etc/isvd/ldap_config.yaml
   ```

## Best Practices

1. **Version control your overrides**: Commit override files to Git (not secrets)
   ```bash
   git add my-prod-overrides.yaml
   git commit -m "Override audit logging for production"
   ```

2. **Use separate override files per environment**:
   - `values-dev-overrides.yaml` - development test settings
   - `values-staging-overrides.yaml` - staging validation
   - `values-prod-overrides.yaml` - production settings

3. **Document why you override**: Add comments in the override file
   ```yaml
   services:
     isvd:
       config:
         # Prod requires audit for compliance (SOC 2)
         auditEnabled: true
         # Increase pool size for 500+ concurrent users
         # See incident #1234 for context
         maxConnections: 600
   ```

4. **Review diffs before deployment**:
   ```bash
   helm diff upgrade ivig smarterkit -f values-prod-overrides.yaml
   # (Install helm-diff plugin first)
   ```

5. **Preserve native defaults**: Don't uncomment values you don't need to change

## References

- **Full configuration catalog**: [docs/PRODUCT-CONFIGURATION-CATALOG.md](../docs/PRODUCT-CONFIGURATION-CATALOG.md)
- **LDAP topology & proxy design**: [docs/LDAP-TOPOLOGY.md](../docs/LDAP-TOPOLOGY.md)
- **Helm templating reference**: https://helm.sh/docs/chart_template_guide/
- **Kubernetes ConfigMaps**: https://kubernetes.io/docs/concepts/configuration/configmap/

## Support

For questions about specific configuration options:
1. Check the inline comments in `smarterkit/values.yaml`
2. Review the product configuration catalog: `docs/PRODUCT-CONFIGURATION-CATALOG.md`
3. Consult IBM Verify documentation (links provided in the catalog)
