# Recovery

## Recovery domains

The deployment recovery model covers:

- Git and application configuration;
- Amazon Aurora PostgreSQL;
- IVD/SDS;
- AWS infrastructure definitions.

Each domain must be recoverable independently and in a coordinated restore.

## Rules

- Git rollback is configuration rollback, not data rollback.
- Database restores must record the application and schema version used.
- Directory restores must record the topology, replication state, proxy configuration, and application compatibility.
- Infrastructure restores must be performed from the separate infrastructure repository.
- Restore procedures must identify application, database, directory, and infrastructure compatibility before execution.

## Current inventory

The existing chart includes internal demo/development PostgreSQL and IVD resources, but it does not provide the production external-Aurora or IVD recovery contracts required by this fork.

## External PostgreSQL restore contract

Production uses Amazon Aurora PostgreSQL. Restore automation must not enable
or recreate the smarterkit internal PostgreSQL Deployment for this purpose.

A database recovery record must capture:

- application/chart and Fixpack/Interim Fix version;
- IBM database initialization or upgrade version;
- Aurora engine and compatibility information;
- database name, endpoint configuration, and JDBC URL;
- schema/user and privilege state;
- certificates and secret references;
- IVD topology/version and application compatibility;
- recovery timestamp and backup/Snapshot identifier.

The operational restore sequence and data rollback authorization remain
separate from Git synchronization.

## Recovery compatibility record

Every recovery point should produce or reference a record containing:

| Domain | Required record |
|---|---|
| Git/application | Chart commit/tag, values revision, image tags/digests, license state, certificate references |
| Aurora | Snapshot/backup ID, engine version, database name, schema version, endpoint, JDBC/TLS configuration |
| IVD/SDS | Directory topology, backend identities, replication state, proxy configuration, certificates, directory version |
| AWS infrastructure | IaC commit, EKS version, networking, storage, IAM, DNS, and secret-provider state |

No restore may proceed unless the application, database, directory, and
infrastructure combinations are known to be compatible.

## Independent restoration

Each domain must be restorable without automatically restoring the others:

- **Git/application:** redeploy configuration while preserving or intentionally
  replacing the target data tier.
- **Aurora:** restore a snapshot or perform point-in-time recovery, then verify
  application and schema compatibility.
- **IVD/SDS:** restore the directory at a topology-compatible point, then verify
  operational/reporting proxy routing.
- **AWS infrastructure:** recreate the EKS and network foundation from the
  separate IaC repository, then validate endpoints and identities.

## Coordinated restoration

Coordinated recovery should follow a pre-approved runbook:

1. freeze application changes and stop writes;
2. record source and target compatibility;
3. restore AWS infrastructure definitions and required connectivity;
4. restore Aurora and IVD/SDS at compatible points;
5. restore or pin application configuration;
6. run product initialization/upgrade checks;
7. verify proxy, database, certificates, readiness, and smoke behavior;
8. document the final compatibility point.

The runbook must require explicit authorization before destructive database or
directory operations.
