# IBM References & Technical Documentation Index

**Purpose**: Guide users through IBM Verify Directory 11.0.0 configuration, deployment, and troubleshooting  
**Updated**: 2026-11-26  
**Status**: Extracted from official IBM schema documentation (`ibm_references/`)

---

## Quick Links

| Need | Document | Purpose |
|------|----------|---------|
| **Getting started** | [Quick Start Guide](./QUICK-START.md) | 5-minute deployment |
| **Architecture** | [LDAP Topology](./LDAP-TOPOLOGY.md) | Directory design & routing |
| **Configuration options** | [IBM Schema Reference](./IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md) | All configuration properties |
| **Step-by-step deployment** | [IBM Deployment Guide](./IBM-VERIFY-DIRECTORY-DEPLOYMENT-GUIDE.md) | Full deployment workflow |
| **Customization** | [Configuration Overrides](./CONFIGURATION-OVERRIDES.md) | How to customize per environment |
| **Helm values** | [Helm Values Reference](./HELM-VALUES-REFERENCE.md) | All Helm chart parameters |
| **Product configuration** | [Product Catalog](./PRODUCT-CONFIGURATION-CATALOG.md) | All products & their options |

---

## Documentation Structure

### Level 1: Architecture & Design

These documents explain the system design and why we made specific choices.

#### [docs/LDAP-TOPOLOGY.md](./LDAP-TOPOLOGY.md)
**When to read**: Understanding directory architecture, replication topology, proxy routing  
**Key topics**:
- Operational vs. reporting LDAP separation
- Backend topology (IVD/SDS replicas)
- Proxy routing: high consistency, failover, affinity
- Configuration contract (Helm values)
- IBM reference findings on replication, proxy behavior

**Key decisions**:
- Active/passive proxy (not active/active)
- No automatic failback (manual only)
- High consistency for operational IVIG
- Peer-to-peer replication topology

---

### Level 2: Technical Reference

These documents provide detailed configuration and implementation details.

#### [docs/IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md](./IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md)
**When to read**: Customizing directory behavior, tuning performance, understanding proxy configuration  
**Key sections**:
- **Directory Server Configuration** — TLS, replication role, password policy
- **Proxy Server Configuration** — Backend pools, high consistency, auto-failback, health checks
- **Seed/Replication Configuration** — Automated replica initialization
- **Security & Audit** — TLS protocol versions, audit logging, compliance
- **Performance & Tuning** — Cache, indexes, thread pools, logging

**Usage**: Reference specific configuration properties when customizing deployment

**Example**: Tuning health check interval
```yaml
# From schema reference
healthCheckInterval: 10000  # milliseconds (default)
healthCheckTimeout: 5000    # mark backend down after this delay
# If your network has 15ms RTT, adjust:
healthCheckInterval: 20000  # 20 seconds for slower detection
healthCheckTimeout: 10000   # 10 second wait
```

---

### Level 3: Implementation Guide

These documents provide step-by-step procedures for deployment and troubleshooting.

#### [docs/IBM-VERIFY-DIRECTORY-DEPLOYMENT-GUIDE.md](./IBM-VERIFY-DIRECTORY-DEPLOYMENT-GUIDE.md)
**When to read**: Deploying to EKS, testing failover, troubleshooting issues  
**Key sections**:
- **Deployment Workflow** (8 phases)
  1. Pre-deployment validation
  2. Prepare Helm values
  3. Create Kubernetes secrets
  4. Deploy directory servers
  5. Initialize seed replication
  6. Deploy operational proxy
  7. Deploy reporting proxy (optional)
  8. Validate production topology
- **Production Topology Diagram** — Visual reference
- **Failover Behavior** — 3 scenarios with expected behavior
- **Troubleshooting** — Common issues and solutions
- **Scaling Operations** — Add/remove replicas

**Usage**: Follow step-by-step during deployment; return for troubleshooting

**Example**: Validating high consistency
```bash
# From deployment guide, Phase 8
kubectl exec -it -n ivig <proxy-pod> -- \
  ldapsearch -h localhost -D "cn=admin,o=root" -w $ADMIN_PASSWORD \
  -b "dc=example,dc=com" whoami
# Should always return same backend (not round-robin)
```

---

### Level 4: Operational Guides

These documents provide day-to-day customization and management procedures.

#### [docs/CONFIGURATION-OVERRIDES.md](./CONFIGURATION-OVERRIDES.md)
**When to read**: Customizing configuration for your environment (TLS certs, passwords, ports, etc.)  
**Key topics**:
- Server identity (hostname, ports)
- LDAP ports (389/636/3268/3269)
- Audit logging enablement
- TLS certificate installation
- Password policy customization
- Monitoring and alerting

**Usage**: Reference when deploying to specific environment (dev/test/prod)

---

#### [docs/HELM-VALUES-REFERENCE.md](./HELM-VALUES-REFERENCE.md)
**When to read**: Understanding all Helm chart parameters  
**Key sections**:
- Chart structure and defaults
- Global configuration
- Per-service configuration (IVIG, IVD, proxy, etc.)
- TLS/certificate configuration
- Database configuration
- Monitoring setup

---

#### [docs/PRODUCT-CONFIGURATION-CATALOG.md](./PRODUCT-CONFIGURATION-CATALOG.md)
**When to read**: Seeing all available configuration options across all products  
**Key sections**:
- Product inventory (7 products: IVIG, IVD server, proxy, seed, ISVDI, ISVART, Aurora)
- Configuration options per product (passed through, not wired, native-only, needs verification)
- Official sources for each option
- Helm values mapping

---

## Information Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                 IBM References                                   │
│      verify-directory-{server,proxy,seed}.html                   │
│         (Official IBM schema documentation)                      │
└────┬────────────────────────────────────────────────────────────┘
     │ Extracted & organized
     ▼
┌─────────────────────────────────────────────────────────────────┐
│          IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md                │
│     Complete property catalog with types & defaults               │
└────┬────────────────────────────────────────────────────────────┘
     │ Organized into phases
     ▼
┌──────────────────────────────────────┬──────────────────────────┐
│   IBM-VERIFY-DIRECTORY-DEPLOYMENT   │   LDAP-TOPOLOGY.md       │
│          -GUIDE.md                   │                          │
│   8-phase deployment workflow        │  Architecture & design   │
│   with validation & troubleshooting   │  Production validation   │
└──────────────────────────────────────┴──────────────────────────┘
     │                                   │
     │ Helm values from schema            │ Referenced by deployment
     ▼                                   ▼
┌──────────────────────────────────────────────────────────────────┐
│          HELM-VALUES-REFERENCE.md                                 │
│      All chart parameters & examples                              │
└────┬───────────────────────────────────────────────────────────┘
     │ Applied to your environment
     ▼
┌──────────────────────────────────────────────────────────────────┐
│          CONFIGURATION-OVERRIDES.md                               │
│      Environment-specific customization                           │
└────┬───────────────────────────────────────────────────────────┘
     │ Per-service configuration
     ▼
┌──────────────────────────────────────────────────────────────────┐
│         PRODUCT-CONFIGURATION-CATALOG.md                          │
│      All 7 products & their options                               │
└──────────────────────────────────────────────────────────────────┘
```

---

## Configuration Decision Tree

**When you need to...**

### Configure LDAP for HA
1. Start: [LDAP-TOPOLOGY.md](./LDAP-TOPOLOGY.md) — Understand the architecture
2. Reference: [IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md](./IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md) — Backend pools, high consistency
3. Deploy: [IBM-VERIFY-DIRECTORY-DEPLOYMENT-GUIDE.md](./IBM-VERIFY-DIRECTORY-DEPLOYMENT-GUIDE.md) — Step-by-step
4. Customize: [CONFIGURATION-OVERRIDES.md](./CONFIGURATION-OVERRIDES.md) — Your environment specifics

### Tune proxy behavior
1. Reference: [IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md](./IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md) — Proxy section
2. Configure: [HELM-VALUES-REFERENCE.md](./HELM-VALUES-REFERENCE.md) — Helm parameters
3. Apply: [CONFIGURATION-OVERRIDES.md](./CONFIGURATION-OVERRIDES.md) — Custom values

### Troubleshoot failover issues
1. Understand: [LDAP-TOPOLOGY.md](./LDAP-TOPOLOGY.md) — Expected behavior
2. Reference: [IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md](./IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md) — Health check, auto-failback config
3. Diagnose: [IBM-VERIFY-DIRECTORY-DEPLOYMENT-GUIDE.md](./IBM-VERIFY-DIRECTORY-DEPLOYMENT-GUIDE.md) — Troubleshooting section

### Customize for your environment
1. Plan: [CONFIGURATION-OVERRIDES.md](./CONFIGURATION-OVERRIDES.md) — What needs customizing
2. Find parameters: [HELM-VALUES-REFERENCE.md](./HELM-VALUES-REFERENCE.md) — All available options
3. Set values: [PRODUCT-CONFIGURATION-CATALOG.md](./PRODUCT-CONFIGURATION-CATALOG.md) — Cross-reference all products

---

## Common Configuration Scenarios

### Scenario 1: 3-Node HA Directory with Operational Proxy

**Files to read**:
- [LDAP-TOPOLOGY.md](./LDAP-TOPOLOGY.md) — Peer-to-peer replication
- [IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md](./IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md) — High consistency section
- [IBM-VERIFY-DIRECTORY-DEPLOYMENT-GUIDE.md](./IBM-VERIFY-DIRECTORY-DEPLOYMENT-GUIDE.md) — Phases 1–6

**Key values**:
```yaml
ldap.topology.backendCount: 3
ldap.operationalProxy.enabled: true
ldap.operationalProxy.highConsistency: true
ldap.operationalProxy.autoFailback: false
```

---

### Scenario 2: Separate Operational & Reporting LDAP

**Files to read**:
- [LDAP-TOPOLOGY.md](./LDAP-TOPOLOGY.md) — Converse routing
- [IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md](./IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md) — Proxy load balancing
- [IBM-VERIFY-DIRECTORY-DEPLOYMENT-GUIDE.md](./IBM-VERIFY-DIRECTORY-DEPLOYMENT-GUIDE.md) — Phase 7

**Key values**:
```yaml
ldap.topology.operationalProxy.enabled: true
ldap.topology.operationalProxy.highConsistency: true
ldap.topology.reportingProxy.enabled: true
ldap.topology.reportingProxy.highConsistency: false
```

---

### Scenario 3: Tune for Slow Network (High Latency)

**Files to read**:
- [IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md](./IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md) — Health check, timeout tuning
- [IBM-VERIFY-DIRECTORY-DEPLOYMENT-GUIDE.md](./IBM-VERIFY-DIRECTORY-DEPLOYMENT-GUIDE.md) — Troubleshooting: "Proxy Failover Not Working"

**Key tuning**:
```yaml
# Health check takes longer with high latency
healthCheckInterval: 30000  # 30 seconds
healthCheckTimeout: 15000   # 15 second timeout
connectionTimeout: 30000    # 30 second connection timeout
```

---

## File References in `ibm_references/`

The following IBM reference files were extracted and analyzed:

| File | Purpose | Key Sections |
|------|---------|---|
| `verify-directory-server.html` | Server configuration schema | Replication, password policy, TLS, indexes, logging |
| `verify-directory-proxy.html` | Proxy configuration schema | Backend pools, failover, health checks, auto-failback |
| `verify-directory-seed.html` | Seed/replication automation | Replica initialization, replication agreements |
| `verify-directory-virtualdir.html` | Virtual directory services | (Not primary focus for this deployment) |
| `verify-directory-webadmin.html` | Administration console | (Not primary focus for this deployment) |

**How they were used**:
1. Extracted configuration properties and their descriptions
2. Organized by component (server, proxy, replication)
3. Added to schema reference document with examples
4. Integrated into deployment guide validation steps
5. Cross-referenced in topology documentation

---

## Glossary

| Term | Definition | Reference |
|------|-----------|-----------|
| **Backend** | Directory server instance (IVD/SDS replica) | LDAP-TOPOLOGY.md |
| **High Consistency** | Routing: writes to designated server, reads stay on that server | IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md |
| **Server Group** | Collection of backend servers (mirrors) for a partition | IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md |
| **Primary Write Server** | Designated write backend in high consistency | IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md |
| **Failover** | Automatic routing to next-tier backend on primary failure | IBM-VERIFY-DIRECTORY-DEPLOYMENT-GUIDE.md |
| **Failback** | Return to higher-priority backend after recovery | IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md |
| **Auto-Failback** | Automatic failback when primary recovers | IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md |
| **Operational Proxy** | High-consistency proxy for IVIG | LDAP-TOPOLOGY.md |
| **Reporting Proxy** | Optional load-balanced proxy for analytics | LDAP-TOPOLOGY.md |
| **Peer-to-Peer Replication** | Topology where all replicas can initiate updates | LDAP-TOPOLOGY.md |
| **Seed** | Automated copy of directory data to new replica | IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md |
| **Replication Queue** | Pending updates to be sent to replicas | IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md |

---

## Related Documentation

- [docs/QUICK-START.md](./QUICK-START.md) — 5-minute getting started
- [docs/DEPLOYMENT-GUIDE.md](./DEPLOYMENT-GUIDE.md) — General IVIG deployment
- [docs/RECOVERY.md](./RECOVERY.md) — Backup and recovery
- [smarterkit/isvd/values.yaml](../smarterkit/isvd/values.yaml) — Helm chart values
- [smarterkit/isvd/templates/](../smarterkit/isvd/templates/) — Helm templates

---

## Support

For issues or questions:

1. **Configuration questions**: Check [IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md](./IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md)
2. **Deployment issues**: See [IBM-VERIFY-DIRECTORY-DEPLOYMENT-GUIDE.md](./IBM-VERIFY-DIRECTORY-DEPLOYMENT-GUIDE.md) troubleshooting section
3. **Architecture clarification**: Read [LDAP-TOPOLOGY.md](./LDAP-TOPOLOGY.md)
4. **Helm customization**: Check [HELM-VALUES-REFERENCE.md](./HELM-VALUES-REFERENCE.md)

For IBM Verify Directory product support, contact IBM support (requires valid license).

