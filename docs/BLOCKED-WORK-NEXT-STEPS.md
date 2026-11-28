# Blocked Work: What to Do Next

**Purpose**: Guide for work that requires external verification or runtime resources  
**Status**: 2 items blocked on external resources, not on internal implementation

---

## Overview

Two TODOs are currently blocked on runtime validation that requires resources we don't have immediate access to:

1. **eks-security-validation** — TLS 1.3 runtime verification on running EKS
2. **ldap-production-topology** — IVD/SDS container lifecycle verification

This guide explains what needs to happen for each blocked item and what we've already delivered.

---

## 1. eks-security-validation

### What's Blocked

TLS 1.3 runtime validation on each component requires:
- Running AWS EKS cluster
- Deployed IVIG pods
- Network access to debug/inspect TLS negotiation

### What We've Delivered

✅ **Complete validation runbook**: [`docs/EKS-VALIDATION.md`](./EKS-VALIDATION.md)

The runbook includes:
- **Scope**: What to validate (TLS versions, cipher suites, certificate chains)
- **Prerequisite checks**: EKS version, kubectl connectivity, pod readiness
- **Component-by-component validation**:
  - Liberty (IVIG) — HTTPS probes, application TLS
  - IVD/SDS — LDAP and replication ports
  - IVD Proxy — Operational and reporting proxies
  - ISVDI — Directory integrator TLS
  - PostgreSQL/Aurora — Database connection TLS
  - MQ — Message queue TLS
- **Validation commands**: Ready-to-run bash/kubectl commands
- **Troubleshooting**: How to capture TLS handshake, cipher negotiation

### What You'll Do (When EKS Available)

1. **Provision EKS cluster** (if you don't have one)
   ```bash
   aws eks create-cluster ...
   ```

2. **Deploy IVIG to EKS** using deployment guide
   ```bash
   helm install ivig-system ./smarterkit \
     -f values-prod.yaml \
     -n ivig --create-namespace
   ```

3. **Run validation runbook**
   ```bash
   source docs/EKS-VALIDATION.md
   # Follow step-by-step validation for each component
   ```

4. **Document findings**
   - Supported TLS versions per component
   - Negotiated cipher suites
   - Certificate chain validation
   - Any deviations from TLS 1.3

5. **Update documentation**
   - Record findings in `docs/ARCHITECTURE.md`
   - Update component TLS sections with verified versions
   - Create `docs/TLS-VALIDATION-RESULTS.md` with your environment details

### Commands from Runbook

```bash
# Check Liberty TLS (HTTPS)
kubectl logs -n ivig -l app=isvgim | grep -i "ssl\|tls"

# Check IVD/SDS LDAP TLS
openssl s_client -connect <isvd-pod-ip>:636 -CAfile ca.crt

# Check IVD Proxy TLS
kubectl exec -it -n ivig <proxy-pod> -- \
  grep -i "tlsVersion\|protocol" /config/proxy-config.xml

# Check Aurora TLS
psql -h <aurora-endpoint> -d postgres \
  --sslmode=require --set=ssl_protocols=TLSv1.3
```

### Effort Estimate

- **Time**: 1–2 hours (if EKS already available)
- **Prerequisite**: Running EKS cluster with IVIG deployed
- **Skills needed**: Kubernetes, kubectl, OpenSSL, TLS basics

### Next Steps

1. **Request EKS environment** from your AWS team (if not available)
2. **Coordinate deployment**: Use DEPLOYMENT-GUIDE.md
3. **Execute validation**: Follow EKS-VALIDATION.md
4. **Report findings**: Create issue/PR with results

---

## 2. ldap-production-topology

### What's Blocked

Production LDAP topology requires verification of:
- IVD/SDS container replication lifecycle (startup, upgrade, seed, failover)
- Proxy container failover behavior (active/passive, connection affinity)
- Backend topology semantics (peer-to-peer replication, priority tiers)

These require either:
- Running IVD containers in Kubernetes
- Lab environment with IVD 11.0.0.1 and proxy containers
- Official IBM support confirmation

### What We've Delivered

✅ **Complete architecture design**: [`docs/LDAP-TOPOLOGY.md`](./LDAP-TOPOLOGY.md)
- Operational vs. reporting proxy separation
- Backend topology (peer-to-peer, replicas)
- Proxy routing (high consistency, failover, affinity)
- Configuration contract (Helm values)
- IBM reference findings on replication, proxy, failback

✅ **Complete schema reference**: [`docs/IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md`](./IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md)
- 100+ configuration properties
- Backend pool configuration
- Failover and failback behavior
- Health check tuning
- Replication setup
- Production validation checklist

✅ **Complete deployment guide**: [`docs/IBM-VERIFY-DIRECTORY-DEPLOYMENT-GUIDE.md`](./IBM-VERIFY-DIRECTORY-DEPLOYMENT-GUIDE.md)
- 8-phase deployment workflow
- Kubernetes setup
- Seed replication
- Proxy configuration
- 3 failover scenarios with expected behavior
- Troubleshooting procedures
- Scaling operations

### What You'll Do (When IVD Lab Available)

#### Option A: Deploy to Lab EKS

1. **Prepare lab environment**
   ```bash
   # EKS cluster with persistent volumes
   kubectl apply -f - <<EOF
   apiVersion: v1
   kind: PersistentVolumeClaim
   metadata:
     name: isvd-data-0
   spec:
     storageClassName: gp3
     accessModes:
       - ReadWriteOnce
     resources:
       requests:
         storage: 50Gi
   EOF
   ```

2. **Deploy IVD using deployment guide**
   ```bash
   # Follow IBM-VERIFY-DIRECTORY-DEPLOYMENT-GUIDE.md phases 1-7
   helm install ivig-directory ./smarterkit/isvd \
     -f values-prod.yaml -n ivig
   ```

3. **Test topology behaviors** (from deployment guide)
   ```bash
   # Test 1: High consistency verification
   # Test 2: Backend failover
   # Test 3: Proxy failover  
   # Test 4: Replication sync
   # Test 5: Health checks
   # Test 6: Manual failback
   ```

4. **Document findings**
   - Replication startup sequence
   - Seed timing and reliability
   - Proxy failover behavior
   - Backend affinity across failures
   - Health check detection time

5. **Update documentation**
   - Create `docs/LDAP-TOPOLOGY-VALIDATED.md` with lab results
   - Record timing data (seed, failover, replication)
   - Confirm/adjust configuration recommendations

#### Option B: Request IBM Support

If lab environment not available:

1. **Open IBM support ticket** (requires valid license)
   - Question: Container lifecycle procedures for replication
   - Ask: Safe zero-downtime replica scaling procedure
   - Ask: Proxy failover behavior with high consistency
   - Ask: Auto-failback exception scenarios

2. **Share findings** with team once received

### Validation Checklist (From Schema Reference)

```yaml
# 20-point validation checklist from IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md

Backend Count & Replication:
  - [ ] Minimum 2 replicas for high availability
  - [ ] All replicas in peer-to-peer replication topology
  - [ ] Replication agreements created and validated
  - [ ] Replication queue stable (< 50 MB threshold)

Operational Proxy Configuration:
  - [ ] High consistency enabled (primarywrite role on all backends)
  - [ ] All backends in same server group (mirrors)
  - [ ] autoFailback disabled in proxy configuration
  - [ ] Health check parameters tuned to latency expectations

Proxy Failover Behavior:
  - [ ] Connection affinity verified: same client on backend until failure
  - [ ] Failover to next available backend in group
  - [ ] Proxy container restart does not cause connection loss

Reporting Proxy (if enabled):
  - [ ] Separate proxy instance deployed
  - [ ] High consistency disabled on reporting proxy
  - [ ] Server group routing prioritizes backends NOT serving operational traffic
  - [ ] Falls back to operational backends if reporting backends unavailable

Kubernetes Integration:
  - [ ] Replica count in values.ldap.topology.backendCount
  - [ ] StatefulSet configured to maintain replica affinity across restarts
  - [ ] Container probes independent of proxy health checks
  - [ ] PVC provisioning for persistent replication state
```

### Commands to Test

```bash
# 1. Replication status
kubectl exec -it -n ivig isvd-0 -- \
  dsreplication status --adminUID admin -w $ADMIN_PASSWORD \
  --all --see-also-replica-ids

# 2. High consistency verification
kubectl exec -it -n ivig <proxy-pod> -- \
  grep "highConsistency\|primaryWrite" /config/proxy-config.xml

# 3. Failover test: Stop primary
kubectl scale deployment -n ivig isvd-0 --replicas=0

# 4. Verify proxy fails over
kubectl logs -n ivig <proxy-pod> --tail=50 | grep -i failover

# 5. Test replication after recovery
kubectl scale deployment -n ivig isvd-0 --replicas=1
kubectl exec -it -n ivig isvd-0 -- \
  dsreplication status --all | grep -i "replication\|queue"

# 6. Verify no automatic failback
# (Primary should not automatically take over write load)
```

### Effort Estimate

- **Time**: 2–4 hours (if lab EKS available)
- **Prerequisite**: Lab EKS cluster + storage + networking
- **Skills needed**: Kubernetes, LDAP concepts, TLS basics

### Next Steps

1. **Request lab environment** from your infrastructure team
   - EKS cluster with persistent volumes (EBS gp3)
   - Network connectivity for LDAP/replication traffic
   - Persistent DNS or service discovery

2. **Coordinate deployment**: Use DEPLOYMENT-GUIDE.md
   - Provision 3+ backend instances
   - Deploy operational proxy
   - Deploy reporting proxy (optional)

3. **Execute validation**:
   - Follow deployment guide phases
   - Run failover tests
   - Capture timing data
   - Document behavior

4. **Report findings**:
   - Create `docs/LDAP-TOPOLOGY-VALIDATED.md`
   - Adjust configuration recommendations if needed
   - Update TODO marking this item complete

---

## How to Request Resources

### For EKS Cluster

**Email Infrastructure Team**:
```
Subject: EKS Lab Environment for IVIG Deployment Validation

We need a temporary EKS cluster to validate TLS 1.3 negotiation and 
IVD topology behavior. Requirements:

- EKS cluster (Kubernetes 1.27+)
- 3+ node instance types (t3.large or larger)
- gp3 EBS storage (100GB recommended for testing)
- Persistent volume provisioner configured
- kubectl access from our development machine

Estimated duration: 1-2 weeks
Budget: Minimal (dev/test tier)

Contact: [your-name]
Timeline: [by what date do you need this?]
```

### For IBM Support Ticket

**IBM Support Portal**:
1. Log in to IBM support
2. Create case: Product → IBM Verify Directory 11.0.0
3. Category: "Deployment/Installation"
4. Title: "Container replication lifecycle and proxy failover verification"
5. Description:
   ```
   We are deploying IBM Verify Directory 11.0.0 to EKS using Helm charts.
   
   Need verification of:
   1. Safe zero-downtime replica scaling procedure
   2. Proxy failover behavior with high consistency enabled
   3. Auto-failback exception scenarios
   4. Seed/replication timing expectations
   
   Deployment: 3+ replicas, peer-to-peer replication, high-consistency proxy
   ```

---

## Related Documentation

- [docs/LDAP-TOPOLOGY.md](./LDAP-TOPOLOGY.md) — Architecture (read this first)
- [docs/IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md](./IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md) — Configuration reference
- [docs/IBM-VERIFY-DIRECTORY-DEPLOYMENT-GUIDE.md](./IBM-VERIFY-DIRECTORY-DEPLOYMENT-GUIDE.md) — Deployment procedures
- [docs/EKS-VALIDATION.md](./EKS-VALIDATION.md) — TLS 1.3 runtime validation
- [docs/RECOVERY.md](./RECOVERY.md) — Backup/restore procedures
- [docs/CONFIGURATION-OVERRIDES.md](./CONFIGURATION-OVERRIDES.md) — Customization guide

---

## Status Summary

| Item | Status | Deliverable | Blocker | Next Step |
|------|--------|-------------|---------|-----------|
| **TLS 1.3 Validation** | ⏸️ Blocked | EKS-VALIDATION.md runbook | Need EKS cluster | Request lab EKS |
| **LDAP Topology** | ⏸️ Blocked | Deployment guide + validation | Need IVD containers | Request lab EKS or IBM support |

**Both items are DOCUMENTED and READY**. Only runtime resources are needed.

---

## Quick Start to Unblock

**TL;DR** — Get this working in 24 hours:

1. **Request EKS environment** from infrastructure team (email now)
2. **Follow DEPLOYMENT-GUIDE.md** to deploy IVIG (2 hours)
3. **Run EKS-VALIDATION.md** commands (1 hour)
4. **Document results** (30 minutes)
5. **Mark TODOs complete** with findings (15 minutes)

**Total**: ~4 hours hands-on time + waiting for EKS provisioning

