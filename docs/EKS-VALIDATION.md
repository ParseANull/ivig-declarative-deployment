# EKS Validation

This runbook validates an already-approved EKS deployment. It uses read-only
and diff operations only. It does not restore database or directory data,
delete workloads, or make AWS changes.

## Preconditions

- `helm` 3.18 or newer and `kubectl` are installed.
- The operator is authenticated to the intended EKS cluster.
- The target namespace and environment values are known.
- The environment has a compatible database and directory topology.
- Destructive database or LDAP operations are not authorized by this runbook.

## Chart validation

Run the repository chart assertions:

```bash
./validate-chart.sh
```

Compare rendered manifests against the live cluster without applying them:

```bash
helm template ivig-idm smarterkit \
  -f smarterkit/values.yaml \
  -f smarterkit/values-config.yaml \
  -f smarterkit/secrets.yaml \
  -f smarterkit/regcred.yaml \
  --set revision="$(git rev-parse --short HEAD)" |
  kubectl diff --namespace ivig-idm -f -
```

Use an environment-specific values file or Argo CD parameter set instead of
the example files when validating a real environment.

## Kubernetes safety

Record the live resource inventory:

```bash
kubectl get all,configmap,secret,pvc -n ivig-idm
kubectl get pod -n ivig-idm -o wide
kubectl get service,poddisruptionbudget -n ivig-idm
kubectl get events -n ivig-idm --sort-by='.lastTimestamp'
```

Inspect Pod security and service boundaries:

```bash
kubectl get pod -n ivig-idm -o json |
  jq '.items[] | {name:.metadata.name,securityContext:.spec.securityContext,containers:[.spec.containers[].securityContext]}'

kubectl get networkpolicy -n ivig-idm
kubectl get service -n ivig-idm -o wide
```

## IVIG readiness

Wait for the application and inspect logs:

```bash
kubectl -n ivig-idm wait --for=condition=Ready \
  --timeout=10m pod/isvgim-0

kubectl -n ivig-idm logs isvgim-0 -c isvgim --tail=200
kubectl -n ivig-idm logs isvgim-0 -c logs-im --tail=200
```

Perform the existing IVIG login and list-users smoke test. Do not run data-tier
initialization or upgrade commands unless the environment runbook explicitly
authorizes that lifecycle operation.

## Aurora evidence

Record compatibility evidence without reading or changing data:

- database/Aurora engine and PostgreSQL compatibility;
- JDBC endpoint and TLS configuration;
- database service endpoint connectivity;
- application logs for JDBC/TLS failures;
- IBM initialization/upgrade version selection;
- writer endpoint used for initialization or upgrade;
- recovery/snapshot identifier for the compatibility record.

## IVD evidence

Before IVD implementation can proceed, capture official or deployed evidence:

- IVD/SDS container entrypoint and startup options;
- proxy container entrypoint and mounted configuration;
- proxy certificate/key names and trust chain;
- proxy health and Service endpoints;
- backend Service names and DNS;
- backend replication bootstrap procedure;
- supported backend count;
- failover, affinity, and no-failback behavior;
- upgrade and independent restore procedure.

This evidence must come from IBM documentation or the controlled container
runtime. No implementation should be inferred solely from the current
single-backend demo chart.

## TLS evidence

Test the actual listener protocols and certificates rather than relying on
configuration strings:

```bash
openssl s_client -connect isvgim.example.com:443 -tls1_3 \
  -servername isvgim.example.com

openssl s_client -connect isvd-proxy.example.com:9636 -tls1_3 \
  -servername isvd-proxy.example.com

openssl s_client -connect aurora.example.com:5432 -tls1_3
```

Replace hostnames and ports with environment values. If a connection fails,
record the negotiated protocol, cipher, certificate chain, and component logs.
Do not treat TLS 1.2-or-higher configuration as proof of TLS 1.3 support.

## Result record

Attach these values to the recovery compatibility record:

- EKS cluster and Kubernetes version;
- chart commit and Helm release revision;
- application image and Fixpack/Interim Fix;
- database engine, endpoint, and recovery point;
- directory topology, image, replication state, and proxy point;
- certificate/secret references;
- negotiated protocols and cipher evidence;
- Helm diff result and smoke-test verdict.
