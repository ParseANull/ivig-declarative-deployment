# Target Architecture

This fork adapts the upstream Helm chart for an Amazon EKS deployment of IBM Verify Identity Governance (IVIG) 11.0.3.x.

## Deployment layers

1. **Infrastructure**: AWS, EKS, Aurora PostgreSQL, IAM, networking, storage, and secrets. Infrastructure-as-Code belongs in a separate repository.
2. **Product**: IVIG/Liberty, IVD/SDS, Directory Proxy, SDI/ISVDI, MQ, and product lifecycle behavior.
3. **GitOps/CD**: desired state, environment promotion, synchronization, drift detection, and rollback. Argo CD is the initial implementation.

## Product components

- IVIG/Liberty is the application workload.
- IVD/SDS is the directory server family.
- IVD Directory Proxy is operationally required for IVIG.
- SDI/ISVDI provides directory integration/runtime behavior.
- MQ is part of the upstream deployment option.
- Amazon Aurora PostgreSQL is the production database target.
- The chart's internal PostgreSQL is retained for demo/development, not production.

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
component and connection is verified.

| Connection or component | Current chart behavior | Status |
|---|---|---|
| IVD/SDS and proxy | Config files include TLS 1.2 and 1.3 protocols | VERIFY at runtime |
| ISVDI | Config includes TLS 1.2 and 1.3 protocols | VERIFY at runtime |
| MQ | MQSC channels specify TLS 1.2-or-higher | VERIFY TLS 1.3 selection |
| IVIG database | JDBC security protocol and explicit/forced JDBC URL are configurable | VERIFY Aurora driver and endpoint support |
| IVIG LDAP | LDAP security protocol is configurable and truststore is generated | VERIFY proxy/backend support |
| IVIG Liberty | HTTPS probes and certificate Secrets are used | VERIFY cipher and minimum protocol |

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
