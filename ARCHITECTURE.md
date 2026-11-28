# Target Architecture

This fork adapts the upstream Helm chart for an Amazon EKS deployment of IBM Verify Identity Governance (IVIG) 11.0.3.x.

## Deployment layers

1. **Infrastructure**: AWS, EKS, Aurora PostgreSQL, IAM, networking, storage, and secrets. Infrastructure-as-Code belongs in a separate repository.
2. **Product**: IVIG/Liberty, IVD/SDS, Directory Proxy, SDI/ISVDI, MQ, Analytics/Risk Engine, and product lifecycle behavior.
3. **GitOps/CD**: desired state, environment promotion, synchronization, drift detection, and rollback. Argo CD is the initial implementation.

## Product components

- IVIG/Liberty is the application workload.
- IVD/SDS is the directory server family.
- IVD Directory Proxy is operationally required for IVIG.
- SDI/ISVDI provides directory integration/runtime behavior.
- MQ is part of the upstream deployment option.
- Analytics/Risk Engine configuration is in scope; its current Spark
  configuration files are not yet rendered or passed through by Helm.
- Amazon Aurora PostgreSQL is the production database target.
- The chart's internal PostgreSQL is retained for demo/development, not production.

Product-specific native configuration surfaces and their current Helm
pass-through status are tracked in the
[product configuration catalog](docs/PRODUCT-CONFIGURATION-CATALOG.md).
Environment-specific YAML values are the desired input interface; adapters
must preserve native product formats and validate against the version-matched
product schema.

## Database boundary

Production data tiers use external Amazon Aurora PostgreSQL. The chart must continue to preserve IBM database initialization and upgrade mechanisms where practical. The exact supported Aurora engine version and PostgreSQL compatibility require validation against IBM and AWS documentation.

### External Aurora contract

Production configuration must use `general.install.deployDb: false`. This
gates the chart's internal PostgreSQL workload, PVC, Service, and credentials.

The existing database value contract remains:

- `db.dbtype: POSTGRESQL`;
- `db.ip` and `db.port` for the selected external endpoint;
- `db.name` for the logical database;
- `db.user` and `db.admin` for the IVIG and administrative identities;
- `db.security.protocol` for JDBC TLS;
- `db.forcedJdbcUrl` when an explicit JDBC URL is required.

Passwords remain secret values and must use an existing external secret
abstraction or pre-provisioned Kubernetes Secret. They must not be added to
`values-config.yaml` or Git.

Amazon Aurora infrastructure, endpoint selection, IAM, parameter groups,
networking, monitoring, backup, and restore belong in the separate AWS
Infrastructure-as-Code repository.

The chart's IBM database initialization and upgrade response files remain the
product lifecycle boundary. The generated JDBC URL and extracted response data
must be validated against the selected Aurora endpoint and PostgreSQL mode.

VERIFY before implementation:

- exact IBM-supported PostgreSQL/Aurora versions and JDBC driver behavior;
- writer endpoint selection for initialization and upgrades;
- tablespace creation support and filesystem-path semantics;
- TLS certificate/CA chain format;
- schema/user privileges required for initialization and upgrades;
- backup/restore compatibility with application and directory recovery points.

## Security baseline

TLS 1.3 is the desired baseline, but it must be enforced only after each
component and connection is verified. IBM's Verify Directory 11.0.0
documentation lists TLS 1.3 support and supported cipher suites for server
and client environments; that documentation does not replace negotiation
tests against the pinned container images and each configured peer.

| Connection or component | Current repository evidence | Status |
|---|---|---|
| IVD/SDS and proxy | Config files request TLS 1.2 and 1.3; [IBM Verify Directory documentation lists TLS 1.3 support for server and client environments](https://www.ibm.com/docs/en/verify-directory/11.0.0?topic=protocols-ciphers-in-version-1100) | VERIFY the pinned container image and negotiated protocols on each listener and backend connection |
| ISVDI | Config includes TLS 1.2 and 1.3 protocols | VERIFY at runtime |
| MQ | MQSC channels specify TLS 1.2-or-higher | VERIFY TLS 1.3 selection |
| IVIG database | [`values-config.yaml`](smarterkit/values-config.yaml) sets `security.protocol: ssl`; [`enRoleDatabase.properties`](smarterkit/data-tpl/enRoleDatabase.properties) emits `database.db.security.protocol=ssl` separately, while its generated PostgreSQL JDBC URL has no explicit `sslmode` | [AWS documents Aurora PostgreSQL TLS 1.3 support for 15.3+, 14.8+, 13.11+, 12.15+, and 11.20+](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/AuroraPostgreSQL.Security.html); VERIFY the selected version is also IBM-supported and that IVIG applies TLS with certificate verification rather than allowing fallback |
| IVIG LDAP | LDAP security protocol is configurable and truststore is generated | VERIFY proxy/backend support |
| IVIG Liberty | HTTPS probes and certificate Secrets are used; these do not establish a TLS minimum | [Liberty documents `TLSv1.3` as a supported `sslProtocol` value](https://www.ibm.com/docs/en/was-liberty/base?topic=configuration-ssl), subject to the underlying JRE | VERIFY the pinned image's JRE, effective SSL configuration, ciphers, and negotiated protocol |
| Analytics store (separate configuration) | [Spark infrastructure configuration](smarterkit/config/analytics/store/config/infrastructureConfig.properties) sets `db.sslEnabled=false` for sample DB2 endpoint values and `mq.sslEnabled=true` with `*TLS12ORHIGHER`; the job references this file through `INFRA_FILE_KEY` | VERIFY whether the analytics job is deployed and which environment overrides it; do not treat these sample values as production behavior or TLS 1.3 negotiation evidence |

Existing external-secret abstractions are preferred for database, LDAP, MQ,
certificate, registry, and OIDC credentials. AWS Secrets Manager or another
provider may integrate through the existing provider contract, but should not
replace the generic Helm Secret and ExternalSecret abstractions.

## Directory boundary

The operational directory is IVD/SDS behind an IVD Proxy. Backend count is environment-configurable and must remain distinct from Kubernetes replicas. Directory replication and proxy routing are product topology concerns, not generic pod scaling.

The operational proxy is high-consistency and active/passive. It selects a healthy read/write backend, remains on that backend until failure, does not automatically fail back, and preserves affinity across proxy failover when reliable. Availability takes precedence over affinity.

Reporting LDAP is optional. A reporting proxy uses converse routing: prefer healthy backends not currently serving operational IVIG, distribute reporting reads where appropriate, and retain the operational backend as fallback.

## GitOps boundary

Helm is the product deployment foundation and must remain usable outside Argo CD. Argo CD is an implementation of synchronization and environment promotion, not a required runtime dependency.

## Recovery boundary

Git/application configuration, Aurora PostgreSQL, IVD/SDS, and AWS infrastructure definitions require coordinated and independent recovery. Git rollback is not data rollback. Each recovery point must record application, database, directory, and infrastructure compatibility.
