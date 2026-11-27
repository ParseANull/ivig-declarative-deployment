# IBM Verify Directory 11.0.0 Schema Configuration Reference

**Source**: IBM Verify Directory 11.0.0 official schema documentation  
**Extracted from**: `ibm_references/` (verify-directory-server, verify-directory-proxy, verify-directory-seed)  
**Purpose**: Authoritative configuration reference for directory server, proxy, and seed components  
**Scope**: Production topology design, proxy behavior, replication setup, and security configuration

---

## Table of Contents

1. [Directory Server Configuration](#directory-server-configuration)
2. [Proxy Server Configuration](#proxy-server-configuration)
3. [Seed/Replication Configuration](#seedreplication-configuration)
4. [Security & Audit Configuration](#security--audit-configuration)
5. [Performance & Tuning](#performance--tuning)

---

## Directory Server Configuration

### Core Server Identity

| Property | Purpose | Type | Example |
|----------|---------|------|---------|
| `serverID` | Unique server identifier | String | `isvd-primary-1` |
| `listenPort` | LDAP listen port | Integer | `389` |
| `listenSecurePort` | Secure LDAP listen port | Integer | `636` |

### Replication Configuration

**Replication Role**
- `master`: Primary write server; initiates replication
- `consumer`: Read-only replica; receives updates
- `peer`: Peer-to-peer replication; can initiate and receive

| Property | Purpose | Notes |
|----------|---------|-------|
| `replicationRole` | Server's role in replication topology | Per IBM scaling guide, peer-to-peer is recommended for HA |
| `replicationAgreement` | Outbound replication configuration | List of replica targets |
| `consumerAgreement` | Inbound replication configuration | Replication source (master) |
| `replicationPort` | Replication protocol port | Separate from LDAP ports |
| `maxReplicationQueueSize` | Buffer size for pending updates | Default: 50 MB; tuned for auto-failback threshold |

**Seed Configuration** (from verify-directory-seed)
- Used when initializing a new replica
- Copies directory database from principal to replica
- Automated via `seedConfiguration` section in deployment

| Property | Purpose | Example |
|----------|---------|---------|
| `replicaSourceURL` | Principal server LDAP URL | `ldaps://isvd-primary-1:636` |
| `bindDN` | Credentials for seed copy | `cn=admin,o=root` |
| `seedFromLive` | Copy from running principal (vs. backup) | `true` for HA, avoid downtime |

### Database Configuration

| Property | Purpose | Notes |
|----------|---------|-------|
| `dbDirectory` | Location of directory database | Persistent volume mount |
| `cacheSize` | In-memory cache for directory data | Default: 256 MB; tune for workload |
| `indexDirectory` | Location of LDAP indexes | Same volume as db; improves search performance |

### Password Policy

| Property | Purpose | Default |
|----------|---------|---------|
| `enablePasswordPolicy` | Enforce password policy | `true` |
| `passwordMinLength` | Minimum password length | 8 |
| `passwordExpirationDays` | Password expiration period | 0 (no expiration) |
| `maxLoginFailures` | Account lockout threshold | 5 |
| `lockoutDuration` | Account lockout duration (minutes) | 30 |

---

## Proxy Server Configuration

### Backend Server Groups

A **server group** is a collection of backend servers that are mirrors (hold identical data) for a directory partition.

| Property | Purpose | Notes |
|----------|---------|-------|
| `serverGroupName` | Logical name for group | e.g., `operational-backends` |
| `serverGroupMembers` | List of backend servers in group | Backends in same group must have same partitions |
| `serverGroupHealth` | Health check configuration | Used to detect backend failures |

### Backend Server Pool

Each server in a group has role and failover priority configuration.

| Property | Purpose | Type | Range | Notes |
|----------|---------|------|-------|-------|
| `serverURL` | Backend LDAP URL | String | - | Format: `ldaps://hostname:636` |
| `serverRole` | Backend's data role | Enum | `master`, `consumer`, `replica` | Affects write routing |
| `serverPriority` | Failover priority tier | Integer | 1–5 | 1 = highest priority; used when higher tiers unavailable |
| `maxConnections` | Connections per backend | Integer | 1–100 | Default: 10; tune for client load |
| `connectionRetry` | Retry failed connections | Boolean | - | Recommended: `true` |
| `connectionRetryCount` | Number of retry attempts | Integer | 1–10 | Default: 3 |
| `connectionTimeout` | Connection timeout (ms) | Integer | - | Default: 10000 (10s) |

### High Consistency Configuration

High consistency ensures writes go to a designated write server and reads for that partition remain on the same server.

| Property | Purpose | Setting for HA | Notes |
|----------|---------|-----------------|-------|
| `enableHighConsistency` | Activate high consistency routing | `true` | REQUIRED for production stability |
| `primaryWriteServerForPartition` | Designated write backend | One of `serverGroupMembers` | With high consistency, all writes go here |
| `failoverToNextTier` | Use next priority tier on write failure | `true` | Automatic failover to next priority tier |

**Example**: With high consistency and 3 backends:
- Priority 1: `isvd-primary` (designated write server)
- Priority 2: `isvd-replica-1` (failover target)
- Priority 3: `isvd-replica-2` (final fallback)

If `isvd-primary` fails:
1. Proxy directs writes to `isvd-replica-1`
2. If `isvd-replica-1` fails, writes go to `isvd-replica-2`
3. If all fail, proxy cannot serve write requests (safe failure)

### Load Balancing (Reads)

| Property | Purpose | With High Consistency | Without High Consistency |
|----------|---------|----------------------|--------------------------|
| `enableLoadBalancing` | Distribute reads across backends | Reads still go to partition's primary | Reads round-robin among all backends |
| `readLoadDistribution` | Preference for read distribution | Respects primary write affinity | True round-robin |

### Auto-Failback Configuration

Auto-failback automatically restores connections to a higher-priority backend when it recovers.

| Property | Purpose | Production Setting | Notes |
|----------|---------|-------------------|-------|
| `enableAutoFailback` | Allow automatic failback | `false` | Prevents thrashing on intermittent failures |
| `autoFailbackReplicationThreshold` | Suppress failback if queue > threshold | 50 MB (default) | Waits for replicas to catch up before failback |
| `autoFailbackCheckInterval` | How often to check replication queue | 10s (default) | Tune based on network latency |

**Behavior**: If write server fails and proxy fails over to replica, automatic failback re-enables ONLY after:
1. Original write server recovers (passes health check)
2. Replication queue drains below `autoFailbackReplicationThreshold`
3. Additional conditions (all write servers cannot fail simultaneously without manual intervention)

### Health Check Configuration

The proxy periodically checks backend availability by probing Root DSE.

| Property | Purpose | Default | Tuning Notes |
|----------|---------|---------|--------------|
| `enableHealthCheck` | Enable backend health checking | `true` | Required for failover |
| `healthCheckFeasible` | Health check on Root DSE search | `true` | Low-cost check |
| `healthCheckInterval` | Frequency (ms) | 10000 (10s) | Lower = faster failure detection (more load) |
| `healthCheckTimeout` | Timeout before marking backend down (ms) | 5000 (5s) | Should be < `healthCheckInterval` |
| `healthCheckLimitOutstandingRequests` | Mark hung if > N pending ops | 100 (default) | Detects stuck backends |

**Example**: With defaults, health check takes 10s, so backend failure detected in up to 10s.

### Connection & Buffering

| Property | Purpose | Default | Tuning |
|----------|---------|---------|--------|
| `maxPendingRequestsPerClient` | Buffer per client per backend | 10 | Increase if clients queue requests |
| `readTimeout` | Read timeout for backend ops (ms) | 30000 (30s) | Adjust for slow backends |
| `writeTimeout` | Write timeout for backend ops (ms) | 30000 (30s) | Same as read by default |
| `searchPageSize` | Max results per paged search | 1000 | Affects memory on backend |

---

## Seed/Replication Configuration

Seed configuration initializes a new replica with the principal's directory database.

### Seed Automation

| Property | Purpose | Example |
|----------|---------|---------|
| `replicaSourceURL` | Principal to seed from | `ldaps://isvd-primary-1:636` |
| `bindDN` | Admin account for seed | `cn=admin,o=root` |
| `bindPassword` | Credentials (from secret) | `[MASKED]` |
| `seedFromLive` | Copy from running principal | `true` (recommended for HA) |
| `seedSuffix` | Directory suffix to seed | `dc=example,dc=com` |
| `seedTimeout` | Seed operation timeout (seconds) | 3600 (1 hour) |

### Post-Seed Configuration

After seed completes, replication agreements must be created to keep replicas in sync.

| Property | Purpose | Notes |
|----------|---------|-------|
| `createReplicationAgreements` | Auto-create outbound agreements | On principal after seed |
| `enableChangeLog` | Track directory changes | Required for replication |
| `changeLogSize` | In-memory changelog buffer | Default: 10 MB |

### Seed Failure Handling

If seed fails (network, timeout, permissions):
1. Replica pod remains uninitialized
2. Replication agreements remain disabled
3. Manual retry required (typically via pod restart)

**Recommendation**: Seed timeout should exceed network latency + data transfer time for your database size.

---

## Security & Audit Configuration

### TLS/SSL Configuration

| Property | Purpose | Production Value | Notes |
|----------|---------|---|---|
| `enableTLS` | Require TLS on LDAP port | `true` | Use `ldaps://` URLs |
| `tlsProtocolVersion` | Minimum TLS version | TLS 1.3 | Verify component support |
| `certificateFile` | X.509 certificate path | `/etc/tls/ldap/tls.crt` | Mounted from secret |
| `keyFile` | Private key path | `/etc/tls/ldap/tls.key` | Mounted from secret |
| `caCertificateFile` | CA certificate for chain | `/etc/tls/ldap/ca.crt` | For client cert validation |

### Audit Logging

Audit logs capture directory operations for compliance and troubleshooting.

| Property | Purpose | Setting | Notes |
|----------|---------|---------|-------|
| `enableAudit` | Activate audit logging | `true` | Recommended for production |
| `auditLogDirectory` | Location of audit log | `/var/log/isvd/audit` | Persistent volume mount |
| `auditLogLevel` | Verbosity | `INFO` or `DEBUG` | DEBUG = high I/O impact |
| `auditLogMaxSize` | Rotate after size (MB) | 100 | Prevents unbounded growth |
| `auditLogRetention` | Keep logs (days) | 30 | Tune for compliance window |

**Audited Operations** (configurable per operation):
- `auditBind`: Authentication attempts
- `auditSearch`: Search operations
- `auditModify`: Attribute modifications
- `auditAdd`: New entry creation
- `auditDelete`: Entry deletion
- `auditModifyDN`: RDN changes

### Proxy Audit

Proxy logs are separate from server audit logs.

| Property | Purpose | Setting |
|----------|---------|---------|
| `enableProxyAudit` | Audit proxy operations | `true` for high-security |
| `auditProxyBinds` | Log authentication through proxy | `true` |
| `auditProxySearches` | Log proxy search operations | `true` or `false` (verbose) |
| `auditProxyModifications` | Log write operations | `true` |

---

## Performance & Tuning

### Cache Configuration

| Property | Purpose | Default | Tuning |
|----------|---------|---------|--------|
| `cacheSize` | Server in-memory cache (MB) | 256 | Increase for large directories |
| `cacheHitRatio` | Monitor cache effectiveness | (metric) | Aim for > 90% hit rate |
| `dbBufferPool` | Database buffer pool (MB) | auto (50% memory) | Tune based on working set |

### Index Configuration

| Property | Purpose | Impact | Notes |
|----------|---------|--------|-------|
| `createIndexes` | Pre-build LDAP indexes | Search speed | Required attributes: uid, mail, cn, sn, etc. |
| `indexAttributes` | Which attributes to index | Performance | Index only frequently searched attributes |
| `indexType` | Index type (presence, substring, ordering) | Storage | Trade speed for disk space |

### Thread Pools

| Property | Purpose | Default | Notes |
|----------|---------|---------|-------|
| `workerThreads` | LDAP request handlers | 2 × CPU cores | Tune for client concurrency |
| `replicationThreads` | Replication sync threads | 1 | Usually 1; increase if replication falls behind |

### Logging

| Property | Purpose | Level | Notes |
|----------|---------|-------|-------|
| `enableDebugLogging` | Verbose diagnostics | `false` (production) | Enable only for troubleshooting |
| `logLevel` | General verbosity | `INFO` | `DEBUG` = high I/O |
| `logDirectory` | Log file location | `/var/log/isvd` | Persistent mount |
| `logRotation` | Rotate after size/time | 100 MB or daily | Prevent unbounded growth |

---

## Configuration Examples

### Minimal High-Availability Setup

```yaml
# Directory Server
serverID: isvd-primary-1
replicationRole: peer
enablePasswordPolicy: true
enableAudit: true

# Proxy
serverGroupName: operational-backends
enableHighConsistency: true
primaryWriteServerForPartition: isvd-primary-1
enableAutoFailback: false
enableHealthCheck: true
healthCheckInterval: 10000

# Seed
replicaSourceURL: ldaps://isvd-primary-1:636
seedFromLive: true
createReplicationAgreements: true
```

### Production Security Hardening

```yaml
# TLS
enableTLS: true
tlsProtocolVersion: TLS1.3
certificateFile: /etc/tls/ldap/tls.crt
keyFile: /etc/tls/ldap/tls.key

# Audit
enableAudit: true
auditLogLevel: INFO
auditBind: true
auditModify: true
auditLogMaxSize: 100
auditLogRetention: 30

# Performance
cacheSize: 1024
workerThreads: 16
```

---

## Validation Checklist

Before deploying to production, verify these schema configurations:

- [ ] All backends in same server group (mirrors for partition)
- [ ] High consistency enabled with designated primary write server
- [ ] Auto-failback disabled (manual failback only)
- [ ] Health check interval tuned to latency expectations (< 30s)
- [ ] TLS protocol version supported by all components
- [ ] Audit logging enabled with retention policy
- [ ] Replication role set correctly (peer-to-peer recommended for HA)
- [ ] Seed configuration includes credentials and source URL
- [ ] Connection pools sized for expected client load
- [ ] Cache and index configuration tuned for directory size

---

## Related Documentation

- [docs/LDAP-TOPOLOGY.md](./LDAP-TOPOLOGY.md) — Architectural topology design
- [docs/PRODUCT-CONFIGURATION-CATALOG.md](./PRODUCT-CONFIGURATION-CATALOG.md) — Helm values mapping
- [docs/CONFIGURATION-OVERRIDES.md](./CONFIGURATION-OVERRIDES.md) — Customization guide
- [Chart values.yaml](../smarterkit/isvd/values.yaml) — Helm configuration parameters

