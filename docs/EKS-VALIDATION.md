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

## Local chart preflight (2026-11-26)

We validated the demo and external-data-tier renders with Helm 4.3.2; both
passed. No `kubectl` context is configured in the current workspace, so we did
not query a cluster. The following are chart-source observations, not live
cluster findings:

- Pod hardening is incomplete in the chart. Several workloads set only
  `fsGroup`; the chart does not set `runAsNonRoot`, seccomp profiles, dropped
  capabilities, `allowPrivilegeEscalation`, or `readOnlyRootFilesystem`.
  IVD and local PostgreSQL set `runAsUser` when `isOpenShift` is false; ISVDI
  and ISVART set `fsGroup: 0`. Verify image-specific identity and writable-path
  requirements before changing these defaults.
- The Hazelcast Role is namespaced and read-only for endpoints, Pods, and
  Services. The IVD Role grants `get`, `list`, and `watch` on every Secret in
  the namespace; verify whether the image needs that API access and narrow it
  if possible. The optional Vault flow binds its ServiceAccount to the
  cluster-scoped `system:auth-delegator` role.
- The chart contains no NetworkPolicy resources. IVIG and optional ISVART use
  NodePort Services, so permitted client sources and east-west traffic must be
  confirmed against the EKS security groups, CNI, and ingress design.
- Image pulls use the `regcred` Secret, generated from chart values unless the
  ExternalSecret path is enabled. `regcred.yaml` contains placeholders only.
  The local certificate scripts create an ECDSA CA and component certificates;
  the CA and leaf validity periods are 10 and 5 years respectively. Certificate
  renewal is an explicit script operation, and application reload behavior
  still requires runtime verification. Generated private material is excluded
  by `.gitignore` and no certificate keys are tracked.

We keep the security review open until an operator selects an approved cluster
context and captures the live inventory, NetworkPolicy and Service boundaries,
Pod security settings, registry Secret source, and certificate rotation/reload
behavior described below.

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
- confirm the selected Aurora PostgreSQL version supports TLS 1.3 and is
  compatible with the supported IVIG/JDBC combination;
- capture the effective JDBC URL and `database.db.security.protocol` value;
  verify TLS and certificate validation are enforced and cannot fall back to
  plaintext;
- the current PostgreSQL URL template does not add an explicit `sslmode`;
  verify the pinned IVIG/JDBC driver's behavior for `database.db.security.protocol=ssl`
  or use a product-supported explicit URL only after compatibility is confirmed;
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
Repeat the check for every distinct connection, including IVIG-to-LDAP proxy,
proxy-to-directory backend, IVIG-to-Aurora, IVIG-to-MQ, and IVIG-to-ISVDI.
If the separate analytics store job is deployed, capture its effective
infrastructure configuration and test its database and MQ connections too;
the tracked sample configuration disables database SSL and does not prove
TLS 1.3 for MQ.
For Aurora, observe the negotiated protocol and cipher on an actual IVIG
database session; a separate `openssl` or `psql` connection does not establish
the JDBC driver's behavior.
Use protocol-aware clients and application diagnostics where a generic TLS
client cannot observe the negotiated session. Record each connection
separately; success on an external listener does not prove the protocol used
on its backend connections.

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
