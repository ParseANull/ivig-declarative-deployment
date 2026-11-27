# Helm Chart Troubleshooting Quick Reference

Fast diagnostics and solutions for common deployment issues.

## Quick Diagnosis

### "Pod won't start" - Quick Fix

```bash
# 1. What's the problem?
kubectl describe pod <pod-name> -n ivig | grep -A 5 "Events:"

# 2. Check the logs
kubectl logs <pod-name> -n ivig --all-containers=true --previous  # If crashed

# 3. Check resources exist
kubectl get configmap,secret -n ivig | grep -E "config|creds"
```

| Status | Cause | Fix |
|--------|-------|-----|
| `ImagePullBackOff` | Cannot pull image | Check registry credentials in secret |
| `CrashLoopBackOff` | App crashed on start | Check logs: `kubectl logs ... --previous` |
| `Pending` | No resources available | Check PVCs, check node capacity |
| `CreateContainerConfigError` | Missing ConfigMap/Secret | Check values rendered correctly |

---

## Common Issues and Solutions

### Database

#### "JDBC Connection refused"

```bash
# 1. Can we reach the database?
kubectl run -it --rm debug --image=alpine:latest --restart=Never -- \
  nc -zv mydb.rds.amazonaws.com 5432

# 2. What's the JDBC URL?
kubectl get configmap isvgim-config -n ivig -o jsonpath='{.data.database\.jdbc\.url}'

# 3. Are credentials correct?
kubectl get secret db-credentials -n ivig -o jsonpath='{.data.password}' | base64 -d

# Fix: Verify values in production-values.yaml
# - database.host
# - database.port (default 5432)
# - database.username
# - database.password (via --set-string or external secret)
```

#### "Database user does not exist"

```bash
# 1. What user is configured?
kubectl get configmap isvgim-config -n ivig -o jsonpath='{.data.database\.db\.user}'

# 2. Create user in Aurora
# Connect as aurora_admin user and run:
# CREATE USER ivig_app WITH PASSWORD 'password123';
# ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO ivig_app;
```

#### "SSL certificate validation failed"

```bash
# 1. Is SSL required?
kubectl get configmap isvgim-config -n ivig -o jsonpath='{.data.database\.db\.security\.protocol}'

# 2. Is CA cert configured?
kubectl get secret aurora-tls-ca -n ivig 2>/dev/null || echo "Missing"

# Fix: Add Aurora RDS CA certificate
kubectl create secret generic aurora-tls-ca \
  --from-file=ca.crt=/path/to/rds-ca-bundle.pem \
  -n ivig
```

---

### Directory / LDAP

#### "Cannot connect to LDAP"

```bash
# 1. Is IVD running?
kubectl get pod -n ivig | grep isvd

# 2. Can we reach the proxy?
kubectl run -it --rm debug --image=alpine:latest --restart=Never -- \
  nc -zv isvd-proxy.ivig.svc.cluster.local 389

# 3. What do the IVD logs say?
kubectl logs -f deployment/isvd-seed -n ivig  # During initialization
kubectl logs -f deployment/isvd -n ivig        # After initialization
kubectl logs -f deployment/isvd-proxy -n ivig  # Proxy startup

# Fix: Wait for IVD to initialize (takes 2-5 minutes)
kubectl wait --for=condition=ready pod -l app=isvd -n ivig --timeout=300s
```

#### "Directory replication conflict"

```bash
# 1. Check replica status
kubectl exec -it pod/isvd-replica-1 -n ivig -- \
  ldapsearch -H ldaps://localhost:636 -D "cn=admin,o=internet" \
  -w password -b "cn=replication,cn=config" "(objectClass=*)"

# 2. Check replication agreements
kubectl get configmap isvd-replication -n ivig -o yaml

# Fix: See LDAP-TOPOLOGY.md for replication repair
```

#### "LDAP bind fails (authentication)"

```bash
# 1. Check admin password in secrets
kubectl get secret ldap-admin-creds -n ivig -o jsonpath='{.data.password}' | base64 -d

# 2. Test LDAP bind manually
kubectl run -it --rm debug --image=alpine:latest --restart=Never -- \
  ldapsearch -H ldaps://isvd-proxy:636 -D "cn=admin,o=internet" \
  -w <password> -b "o=internet" "(objectClass=person)" | head -20

# Fix: Ensure password matches what was used in seed initialization
# Reseed if necessary (see RECOVERY.md)
```

---

### Application (IVIG / Liberty)

#### "Liberty won't start (HTTP port)"

```bash
# 1. Check Liberty logs
kubectl logs -f deployment/isvgim -n ivig

# 2. What port is configured?
kubectl get configmap isvgim-liberty-config -n ivig -o jsonpath='{.data}'

# 3. Is port 9080 already in use?
kubectl port-forward -n ivig svc/isvgim 9080:9080
# Try to access http://localhost:9080/

# Fix: Customize HTTP port in values
services:
  isvgim:
    liberty:
      httpPort: 9080  # or use different port if needed
```

#### "TLS/HTTPS not working"

```bash
# 1. What's the certificate status?
kubectl get secret isvgim-tls -n ivig -o yaml | grep -A 5 "tls.crt"

# 2. Is HTTPS enabled?
kubectl get configmap isvgim-liberty-config -n ivig -o yaml | grep -i "https"

# 3. Test HTTPS
kubectl port-forward -n ivig svc/isvgim 9443:9443
curl -k https://localhost:9443/  # -k ignores cert validation

# Fix: Ensure TLS certificate is in secret
# kubectl create secret tls isvgim-tls \
#   --cert=/path/to/server.crt \
#   --key=/path/to/server.key \
#   -n ivig
```

#### "Memory or CPU limit exceeded"

```bash
# 1. Check actual usage
kubectl top pod -n ivig | grep isvgim

# 2. Check configured limits
kubectl get deployment isvgim -n ivig -o yaml | grep -A 10 "resources:"

# 3. Find memory leak candidates
kubectl logs -f deployment/isvgim -n ivig | grep -i "memory\|heap"

# Fix: Increase limits in values or tune JVM heap
resources:
  requests:
    memory: "2Gi"
    cpu: "1000m"
  limits:
    memory: "4Gi"
    cpu: "2000m"

# Or tune Liberty JVM heap:
services:
  isvgim:
    liberty:
      jvmHeap: "-Xmx2048m"
```

---

### Storage and Persistence

#### "PersistentVolumeClaim stuck in Pending"

```bash
# 1. What's blocking it?
kubectl describe pvc -n ivig

# 2. Available storage classes
kubectl get storageclass

# 3. How much storage is available?
kubectl get nodes -o wide
kubectl top nodes

# Fix: Create storage class or increase quota
# Example for EBS:
# apiVersion: storage.k8s.io/v1
# kind: StorageClass
# metadata:
#   name: gp3-ebs
# provisioner: ebs.csi.aws.com
# parameters:
#   type: gp3
#   iops: "3000"
#   throughput: "125"
```

#### "Pod evicted due to disk pressure"

```bash
# 1. Check node disk usage
df -h /var/lib/kubelet

# 2. What's consuming space?
docker ps  # Find pod
docker exec <container-id> du -sh /*

# 3. Remove old logs and images
docker system prune -a

# Fix: Increase node size or add nodes to cluster
```

---

### Networking

#### "Cannot reach IVIG from outside cluster"

```bash
# 1. Service is there?
kubectl get svc -n ivig | grep isvgim

# 2. What type is it?
kubectl get svc isvgim -n ivig -o jsonpath='{.spec.type}'

# 3. External IP or LoadBalancer?
kubectl get svc isvgim -n ivig -o wide

# 4. Test from pod
kubectl run -it --rm debug --image=alpine:latest --restart=Never -- \
  wget -O - http://isvgim:9080/

# Fix: Expose via LoadBalancer or Ingress
# kubectl patch svc isvgim -n ivig -p '{"spec": {"type": "LoadBalancer"}}'
# Or use Ingress - see GITOPS-CONTRACT.md
```

#### "Pod-to-pod communication fails"

```bash
# 1. Test connectivity between pods
kubectl run -it --rm debug --image=alpine:latest --restart=Never -- \
  nc -zv isvgim.ivig.svc.cluster.local 9080

# 2. Check NetworkPolicy
kubectl get networkpolicy -n ivig

# 3. Check DNS resolution
kubectl run -it --rm debug --image=alpine:latest --restart=Never -- \
  nslookup isvgim.ivig.svc.cluster.local

# Fix: Ensure NetworkPolicy allows traffic or disable restrictive policies
# kubectl delete networkpolicy <policy-name> -n ivig  # If too restrictive
```

---

## Validation Scripts

### Fast Pre-Deployment Check

```bash
#!/bin/bash
# Runs all pre-flight checks before helm install

echo "✓ Helm version"
helm version --template '{{ .Version }}'

echo "✓ Cluster access"
kubectl cluster-info

echo "✓ Chart validation"
helm lint smarterkit/

echo "✓ Chart rendering"
helm template ivig smarterkit \
  -f smarterkit/values.yaml \
  -f smarterkit/values-config.yaml \
  > /tmp/check-render.yaml

echo "✓ No unrendered templates"
grep "{{" /tmp/check-render.yaml && exit 1 || echo "OK"

echo "✓ No hardcoded secrets"
grep -i "password.*=" /tmp/check-render.yaml | grep -v "{{" | grep -v "#" && exit 1 || echo "OK"

echo ""
echo "All checks passed! Ready to deploy."
```

### Post-Deployment Health Check

```bash
#!/bin/bash
# Runs after deployment to verify everything is healthy

NAMESPACE="ivig"

echo "Pod Status:"
kubectl get pods -n $NAMESPACE

echo ""
echo "Deployment Status:"
kubectl get deployment -n $NAMESPACE

echo ""
echo "Failed Events (last 10 minutes):"
kubectl get events -n $NAMESPACE --sort-by='.lastTimestamp' | \
  tail -20 | grep -i "error\|fail\|backoff"

echo ""
echo "Service IPs:"
kubectl get svc -n $NAMESPACE -o wide

echo ""
echo "Volume Mounts:"
kubectl get pvc -n $NAMESPACE

echo ""
echo "Resource Usage:"
kubectl top pod -n $NAMESPACE --no-headers || echo "(Top not available)"
```

---

## Debug Mode

### Enable Verbose Logging

```bash
# 1. Update Liberty log level
kubectl patch deployment isvgim -n ivig -p '{"spec": {"template": {"spec": {"containers": [{"name": "isvgim", "env": [{"name": "LOG_LEVEL", "value": "DEBUG"}]}]}}}}'

# 2. Check Debug output
kubectl logs -f deployment/isvgim -n ivig | grep -i "debug"

# 3. Revert to normal
kubectl patch deployment isvgim -n ivig -p '{"spec": {"template": {"spec": {"containers": [{"name": "isvgim", "env": [{"name": "LOG_LEVEL", "value": "INFO"}]}]}}}}'
```

### Open Debug Port

```bash
# Forward Java Debug Wire Protocol (JDWP) for remote debugging
kubectl port-forward -n ivig deployment/isvgim 5005:5005

# Connect IDE debugger to localhost:5005
# Note: Requires JDWP enabled in JVM (may impact performance)
```

### Inspect ConfigMaps and Secrets

```bash
# View full ConfigMap
kubectl get configmap isvgim-config -n ivig -o yaml

# Extract specific key
kubectl get configmap isvgim-config -n ivig -o jsonpath='{.data.application\.properties}'

# View all secrets (names only)
kubectl get secrets -n ivig

# View secret value (base64 decoded)
kubectl get secret db-credentials -n ivig -o jsonpath='{.data.password}' | base64 -d
```

---

## Prevention

### Pre-Deployment Testing

```bash
# Test render with all test value files
for test_file in smarterkit/values-test-*.yaml; do
  echo "Testing $test_file..."
  helm template ivig smarterkit \
    -f smarterkit/values.yaml \
    -f smarterkit/values-config.yaml \
    -f "$test_file" \
    > /tmp/test-render.yaml || exit 1
  
  # Verify resources
  grep "^kind:" /tmp/test-render.yaml | sort | uniq -c
done

echo "✓ All test scenarios render successfully"
```

### Monitor Health After Deployment

```bash
# Watch pod status continuously
watch -n 2 'kubectl get pods -n ivig'

# Monitor for pod restarts
kubectl get pods -n ivig -o jsonpath='{range .items[*]}{.metadata.name}{"\t"}{.status.containerStatuses[0].restartCount}{"\n"}{end}' | sort -k2 -rn

# Alert on high error rates in logs
kubectl logs -f deployment/isvgim -n ivig | grep -i "error\|exception" | head -10
```

---

**Last Updated**: 2024-11-28  
**Helm Chart**: smarterkit/  
**Kubernetes**: 1.24+  
**Helm**: 3.18+

For detailed recovery and topology procedures, see:
- [LDAP-TOPOLOGY.md](./LDAP-TOPOLOGY.md)
- [RECOVERY.md](./RECOVERY.md)
- [DEPLOYMENT-GUIDE.md](./DEPLOYMENT-GUIDE.md)
