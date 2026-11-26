# TODO

Status: baseline inventory created 2026-11-26.

## P0 - production architecture

- [x] Complete the initial Helm values-to-runtime inventory for IVIG, internal PostgreSQL, IVD, proxy configuration, SDI, secrets, certificates, and Argo CD.
- [x] Document the Amazon Aurora PostgreSQL production contract.
  - External Aurora is the production database.
  - Retain smarterkit PostgreSQL only for demo/development.
  - Preserve IBM initialization and upgrade mechanisms.
  - VERIFY exact supported PostgreSQL/Aurora compatibility.
- [ ] Implement environment-configurable IVD/SDS backend topology. **BLOCKED: verify IVD/SDS official replication lifecycle.**
  - Separate Kubernetes replica count from directory replication.
  - Create a valid operational directory topology.
  - Verify the initial and upgrade procedures.
- [ ] Deliver one operational IVD Proxy. **BLOCKED: verify proxy entrypoint, mounts, certificates, health, and Service.**
  - Active/passive behavior.
  - High-consistency routing.
  - Healthy read/write backend selection.
  - Sticky backend affinity until failure.
  - No automatic failback.
  - Availability takes precedence over affinity.
- [ ] Add optional reporting proxy with converse routing. **BLOCKED: depends on verified proxy lifecycle.**
  - Prefer backends not serving operational IVIG.
  - Distribute reporting reads where appropriate.
  - Retain operational backend as fallback.

## P0 - recovery and safety

- [x] Document coordinated and independent recovery for Git/application configuration, Aurora, IVD/SDS, and AWS infrastructure definitions.
- [x] Define compatibility records for application, database, directory, and infrastructure recovery points.
- [x] State that Git rollback is not data rollback.
- [x] Verify origin/upstream remote policy and protect upstream from writes.
- [x] Keep AWS infrastructure in a separate repository.
- [x] Do not enable destructive database or LDAP operations without explicit authorization.

## P1 - GitOps and deployment

- [x] Define a reusable Helm/GitOps contract without IVIG-specific GitOps coupling.
- [x] Document Argo CD as the initial implementation, not a product dependency.
- [x] Add promotion, drift detection, desired-state verification, and rollback guidance.
- [x] Preserve pure Helm as the base deployment mechanism.
- [x] Add repeatable chart render validation for external and demo data-tier modes.
- [x] Install Helm locally for chart rendering and add CI rendering at Helm 3.18+.

## P1 - security

- [ ] Verify TLS 1.3 support for every component and connection. **BLOCKED: runtime/component evidence required.**
- [x] Prefer existing secret abstractions over new AWS- or product-specific mechanisms.
- [x] Document which external secret providers and credential sources are supported.
- [ ] Review pod security, network boundaries, registry credentials, and certificate lifecycles. **Run the read-only EKS validation runbook.**

## P2 - maintainability

- [x] Add focused tests or rendered-manifest assertions for topology and external database configuration.
- [x] Minimize changes beneath `smarterkit/`.
- [x] Record all substantive KEEP/CONFIGURE/EXTEND/REPLACE decisions.
- [x] Update the changelog and lessons log with completed repository and validation work.
