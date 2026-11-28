# IBM Verify Directory Integration & Deployment Guide

**Purpose**: Step-by-step guide for deploying IBM Verify Directory 11.0.0 with Helm, integrating schema reference configuration, and establishing production topology.

**Audience**: Platform engineers deploying IVIG to EKS; directory administrators configuring replication and proxy behavior.

---

## Quick Reference

| Component | Helm Value | Purpose | Production Example |
|-----------|-----------|---------|---|
| Backend Count | `ldap.topology.backendCount` | Number of replicas | `3` |
| Operational Proxy | `ldap.topology.operationalProxy.enabled` | Active/passive proxy | `true` |
| Reporting Proxy | `ldap.topology.reportingProxy.enabled` | Separate read proxy | `true` |
| High Consistency | `ldap.operationalProxy.highConsistency` | Stable write routing | `true` |
| Auto-Failback | `ldap.operationalProxy.autoFailback` | Manual failback only | `false` |
| TLS Version | `ldap.tls.minVersion` | Minimum TLS | `TLS1.3` |

---

## Deployment Workflow

### Phase 1: Pre-Deployment Validation

**Checklist**:
- [ ] EKS cluster available with persistent volumes (EBS gp3 recommended)
- [ ] StorageClass configured for directory database (SSD recommended)
- [ ] TLS certificates and keys available (self-signed or CA-signed)
- [ ] Admin passwords generated and stored in AWS Secrets Manager
- [ ] Network policies allow LDAP (389/636) and replication ports

**Validation Command**:
```bash
# Check EKS environment
kubectl get storageclass
kubectl get pv
aws ec2 describe-volume-types --region us-east-1 | grep gp3

# Verify TLS certificates
openssl x509 -in /path/to/ldap.crt -noout -text -subject -issuer
openssl verify -CAfile ca.crt ldap.crt
```

### Phase 2: Prepare Helm Values

Create environment-specific `values-prod.yaml`:

```yaml
# From docs/PRODUCT-CONFIGURATION-CATALOG.md
ldap:
  topology:
    backendCount: 3  # Production: 3+ for HA
    operationalProxy:
      enabled: true
      mode: active-passive
      autoFailback: false
      highConsistency: true
    reportingProxy:
      enabled: true
      
  tls:
    enabled: true
    minVersion: TLS1.3
    certificateSecret: ldap-tls-secret
    
  auditLogging:
    enabled: true
    level: INFO
    
  replication:
    role: peer  # peer-to-peer HA topology
    maxQueueSize: 52428800  # 50 MB (auto-failback threshold)
    
  passwordPolicy:
    minLength: 12
    expirationDays: 90
    lockoutThreshold: 5
    lockoutDuration: 30
```

**Validation**:
```bash
helm template ivig-ldap ./smarterkit/isvd -f values-prod.yaml | head -50
```

### Phase 3: Create Kubernetes Secrets

Directory credentials and TLS certificates must be stored in secrets:

```bash
# TLS certificates
kubectl create secret tls ldap-tls-secret \
  --cert=ldap.crt \
  --key=ldap.key \
  -n ivig

# Admin credentials
kubectl create secret generic ldap-admin-secret \
  --from-literal=password=$(openssl rand -base64 32) \
  -n ivig

# Verify
kubectl get secrets -n ivig | grep ldap
kubectl describe secret ldap-tls-secret -n ivig
```

### Phase 4: Deploy Directory Servers

Deploy backend directory servers (StatefulSet):

```bash
helm install ivig-directory ./smarterkit/isvd \
  -f values-prod.yaml \
  --namespace ivig \
  --create-namespace \
  --wait \
  --timeout 5m
```

**Validation**:
```bash
# Check pod status
kubectl get pods -n ivig -l app=isvd
kubectl logs -n ivig -l app=isvd --tail=50 --timestamps=true

# Check database initialization
kubectl exec -it -n ivig isvd-0 -- \
  ldapsearch -h localhost -D "cn=admin,o=root" -w $ADMIN_PASSWORD \
  -b "dc=example,dc=com" -s base objectClass=*

# Check replication status
kubectl exec -it -n ivig isvd-0 -- \
  dsreplication status --adminUID admin -w $ADMIN_PASSWORD \
  --hostname localhost --port 636 --useSSL
```

### Phase 5: Initialize Seed Replication

For each replica, seed from principal:

```bash
# kubectl patch resource with seed configuration
# This triggers seed automation in the seed init container
kubectl annotate pod -n ivig isvd-1 \
  seed-trigger="$(date +%s)" \
  --overwrite

# Monitor seed progress
kubectl logs -n ivig isvd-1 -c seed --follow
```

**Expected Output**:
```
Starting seed from ldaps://isvd-0:636
Connected to principal: isvd-0
Starting data copy...
Seed complete: 15,432 entries copied
Replication agreements created
```

### Phase 6: Deploy Operational Proxy

Deploy the high-consistency proxy (Deployment):

```bash
# Update values for operational proxy
helm install ivig-proxy ./smarterkit/isvd-proxy \
  -f values-prod.yaml \
  --set operationalProxy.enabled=true \
  --set operationalProxy.highConsistency=true \
  --namespace ivig \
  --wait
```

**Proxy Configuration Verification**:
```bash
kubectl exec -it -n ivig <proxy-pod> -- cat /config/proxy-config.xml | \
  grep -A 10 "serverGroup\|primaryWrite\|autoFailback"
```

### Phase 7: Deploy Reporting Proxy (Optional)

If reporting LDAP is enabled:

```bash
helm install ivig-proxy-reporting ./smarterkit/isvd-proxy \
  -f values-prod.yaml \
  --set reportingProxy.enabled=true \
  --set reportingProxy.highConsistency=false \
  --namespace ivig \
  --wait
```

### Phase 8: Validate Production Topology

Run comprehensive validation tests:

```bash
# 1. Connectivity to all backends
for i in 0 1 2; do
  kubectl exec -it -n ivig <proxy-pod> -- \
    ldapsearch -h isvd-$i -D "cn=admin,o=root" -w $ADMIN_PASSWORD \
    -b "dc=example,dc=com" -s base "objectClass=*" dn
done

# 2. High consistency: verify writes go to primary
kubectl exec -it -n ivig <proxy-pod> -- \
  ldapsearch -h localhost -D "cn=admin,o=root" -w $ADMIN_PASSWORD \
  -b "dc=example,dc=com" whoami

# 3. Test failover: stop primary, verify proxy fails over
kubectl scale deployment -n ivig isvd-0 --replicas=0
kubectl logs -n ivig <proxy-pod> --tail=50 | grep -i failover

# 4. Replication status: verify all replicas in sync
kubectl exec -it -n ivig isvd-0 -- \
  dsreplication status --adminUID admin -w $ADMIN_PASSWORD \
  --all --see-also-replica-ids
```

---

## Production Topology Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    Kubernetes Service                        │
│                   LDAP VIP (10.0.0.100)                      │
└──────────────────────────────────────────────────────────────┘
     │                              │
     ├──────────────────────────────┼──────────────────────────┐
     │                              │                          │
┌────▼─────────────┐    ┌───────────▼────────┐    ┌──────────▼──────┐
│  Operational     │    │  Reporting Proxy   │    │   Admin Portal  │
│    Proxy         │    │  (optional)        │    │   (optional)    │
│ (High Cons.)     │    │ (Load balancing)   │    │  (High Cons.)   │
│ Pod (1 replica)  │    │  Pod (1 replica)   │    │                 │
└────┬─────────────┘    └────────┬────────────┘    └────────┬────────┘
     │ ldaps:// 636             │ ldaps:// 636             │ ldaps:// 636
     │ (Writes)                  │ (Reads)                   │ (Reads)
     │                            │                          │
     └────────────────┬───────────┴──────────────┬───────────┘
                      │
        ┌─────────────┼─────────────────────────┐
        │             │                         │
   ┌────▼────┐   ┌────▼────┐   ┌─────────────┐
   │ isvd-0  │   │ isvd-1  │   │  isvd-2    │
   │ Primary │   │ Replica │   │  Replica   │
   │ Write   │   │         │   │            │
   │ Server  │   │         │   │            │
   │         │◄──┤  repl ◄─────┤ Replication│
   │ (SDS)   │   │  port  │   │  Peer-to-  │
   │         │   │        │   │  Peer      │
   └────┬────┘   └────┬───┘   └────────────┘
        │  PVC     │  PVC             │  PVC
        │  EBS     │  EBS             │  EBS
        │          │                   │
        └──────────┴───────────────────┘
            Persistent Storage (gp3)
```

---

## Failover Behavior

### Scenario 1: Operational Proxy Connection Affinity

**Initial State**: Client connected to `isvd-0` (primary)

```
Client ──(LDAP)─► Proxy ──(high consistency)─► isvd-0 (write server)
```

**During Independent Requests**: Proxy maintains backend affinity
- Request 1 → isvd-0
- Request 2 → isvd-0
- Request 3 → isvd-0

Proxy does NOT round-robin among healthy backends (high consistency behavior).

### Scenario 2: Primary Backend Failure

```
Client ──(LDAP)─► Proxy ──► isvd-0 (FAILED)
                        └─► isvd-1 (failover, next tier)
```

**Proxy Behavior**:
1. Health check detects isvd-0 down (< 30 seconds)
2. Proxy directs writes to isvd-1 (next priority tier)
3. All new requests go to isvd-1
4. Auto-failback disabled → no automatic return to isvd-0

**Manual Failback**:
```bash
# Restart isvd-0, manually flush proxy cache
kubectl rollout restart deployment -n ivig <proxy-pod>
# Or restart proxy pod
kubectl delete pod -n ivig <proxy-pod>
```

### Scenario 3: Reporting Proxy (Optional)

**Without High Consistency**: Reads distributed across available backends

```
     Client (reporting)
            │
            ▼
      Reporting Proxy
     (high consistency disabled)
            │
       ┌────┼────┐
       ▼    ▼    ▼
    isvd-0, isvd-1, isvd-2 (round-robin reads)
```

**Converse Routing** (prefers backends NOT serving operational traffic):
- If `isvd-0` has operational connection → reads go to `isvd-1`, `isvd-2`
- Fallback to `isvd-0` if all others down

---

## Troubleshooting

### Backend Stuck in Replication Queue

```bash
# Check replication queue size
kubectl exec -it -n ivig isvd-0 -- \
  dsreplication status --all | grep -i "replication\|queue\|pending"

# If queue stuck:
# 1. Check replica backend logs
kubectl logs -n ivig isvd-1 --tail=100

# 2. Check replication agreement on principal
kubectl exec -it -n ivig isvd-0 -- \
  ldapsearch -D "cn=admin,o=root" -w $ADMIN_PASSWORD \
  -b "cn=config" "objectClass=ibmReplicationAgreement"

# 3. Restart replication (last resort)
kubectl delete pod -n ivig isvd-1  # Triggers re-seed
```

### Proxy Failover Not Working

```bash
# Check proxy configuration
kubectl exec -it -n ivig <proxy-pod> -- \
  grep -i "highConsistency\|primaryWrite\|autoFailback" /config/proxy-config.xml

# Verify backend health checks
kubectl logs -n ivig <proxy-pod> --tail=100 | grep -i "health\|backend"

# Test manual failover
kubectl scale deployment -n ivig isvd-0 --replicas=0
sleep 5
# Try LDAP bind through proxy
kubectl exec -it -n ivig <proxy-pod> -- \
  ldapwhoami -h localhost -D "cn=admin,o=root" -w $ADMIN_PASSWORD
```

### TLS Connection Issues

```bash
# Verify certificate and key
kubectl get secret ldap-tls-secret -n ivig -o yaml | \
  grep -A 2 "tls\.crt" | base64 -d | openssl x509 -noout -dates

# Test TLS connectivity
kubectl exec -it -n ivig <client-pod> -- \
  openssl s_client -connect isvd-0:636 -CAfile /path/to/ca.crt

# Check TLS version
kubectl exec -it -n ivig <proxy-pod> -- \
  grep -i "tlsVersion\|protocol" /config/proxy-config.xml
```

---

## Scaling Operations

### Add a New Replica

1. Increase `backendCount` in values:
   ```yaml
   ldap.topology.backendCount: 4
   ```

2. Apply changes:
   ```bash
   helm upgrade ivig-directory ./smarterkit/isvd -f values-prod.yaml
   kubectl rollout status sts -n ivig isvd
   ```

3. Seed the new replica:
   ```bash
   kubectl annotate pod -n ivig isvd-3 seed-trigger="$(date +%s)" --overwrite
   kubectl logs -n ivig isvd-3 -c seed --follow
   ```

4. Verify replication:
   ```bash
   kubectl exec -it -n ivig isvd-0 -- \
     dsreplication status --all --see-also-replica-ids
   ```

### Remove a Replica

1. Drain connections:
   ```bash
   kubectl set env deployment -n ivig <proxy-pod> DRAIN_TIMEOUT=300
   ```

2. Remove from server group in proxy config
3. Decrease `backendCount`:
   ```yaml
   ldap.topology.backendCount: 2
   ```

4. Apply:
   ```bash
   helm upgrade ivig-directory ./smarterkit/isvd -f values-prod.yaml
   ```

---

## Related Documentation

- [docs/LDAP-TOPOLOGY.md](./LDAP-TOPOLOGY.md) — Architecture and design decisions
- [docs/IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md](./IBM-VERIFY-DIRECTORY-SCHEMA-REFERENCE.md) — Configuration schema
- [docs/PRODUCT-CONFIGURATION-CATALOG.md](./PRODUCT-CONFIGURATION-CATALOG.md) — Helm values
- [docs/CONFIGURATION-OVERRIDES.md](./CONFIGURATION-OVERRIDES.md) — Customization guide
- [docs/RECOVERY.md](./RECOVERY.md) — Backup and recovery procedures

---

## Validation Checklist

Before declaring production ready:

- [ ] All 3+ backends initialized and in sync (zero replication queue)
- [ ] Operational proxy health checks < 30s detection time
- [ ] High consistency verified: writes consistent across reads
- [ ] Manual failover tested: primary down, proxy routes to replica
- [ ] Auto-failback disabled: no automatic return to primary
- [ ] TLS 1.3 negotiated on all connections
- [ ] Audit logging enabled with 30-day retention
- [ ] Reporting proxy (if enabled) distributes reads to non-operational backends
- [ ] Backup/restore procedures documented and tested
- [ ] Monitoring and alerting configured for replication lag, health checks, TLS errors

