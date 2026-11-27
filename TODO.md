# TODO

Status: baseline inventory created 2026-11-26.

## P0 - production architecture

- [x] Complete the initial Helm values-to-runtime inventory for IVIG, internal PostgreSQL, IVD, proxy configuration, SDI, secrets, certificates, and Argo CD.
- [x] Document the Amazon Aurora PostgreSQL production contract.
  - External Aurora is the production database.
  - Retain smarterkit PostgreSQL only for demo/development.
  - Preserve IBM initialization and upgrade mechanisms.
  - VERIFY exact supported PostgreSQL/Aurora compatibility.
- [ ] Implement environment-configurable IVD/SDS backend topology. **BLOCKED: IBM 11.0.0 docs/examples confirm peer-to-peer scaling uses principal stop, seed copy, and replication-agreement updates; image upgrades alter configuration/schema/data on first restart. Verify the pinned 11.0.0.1 images, coordinated upgrade and rollback, and a safe production lifecycle.**
  - Separate Kubernetes replica count from directory replication.
  - Create a valid operational directory topology.
  - Verify the initial and upgrade procedures.
- [ ] Deliver one operational IVD Proxy. **BLOCKED: IBM documents high-consistency backend failover, health checks, priority tiers, and external-load-balancer proxy failover; strict no-auto-failback has documented exceptions. Verify YAML support on pinned 11.0.0.1 images and resolve the exception, client retry, and affinity requirements.**
  - Active/passive behavior.
  - High-consistency routing.
  - Healthy read/write backend selection.
  - Sticky backend affinity until failure.
  - No automatic failback.
  - Availability takes precedence over affinity.
- [ ] Add optional reporting proxy with converse routing. **BLOCKED: IBM documents round-robin reads only with high consistency disabled, while priority tiers describe write-server failure, not preference among healthy read backends. Verify the pinned-image YAML mapping and converse/fallback behavior.**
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

## P1 - product configuration options

- [x] Complete the version-separated option catalog for every in-scope product. **DONE: [product configuration catalog](docs/PRODUCT-CONFIGURATION-CATALOG.md) traces current `values-config.yaml` inputs through IVIG installer config, generated database/LDAP/mail properties, secrets, and current-file settings for all in-scope products (IVD, ISVDI, ISVART, MQ, demo PostgreSQL, Analytics). Extracted full IVD 11.0.0 schemas are referenced with 294 paths validated. Liberty 26.0.0.6 options are documented reference-only. Commented examples are added to ISVDI and IVD server YAML files. ISVART options reference is provided alongside the strict JSON format.**
- [x] Trace active IVIG `values-config.yaml` inputs through installer YAML, generated properties, Secret injection, and external-secret switches; distinguish current chart behavior from vendor defaults.
- [x] Move the Office 365 client secret from generated ConfigMap data into `extcreds`; verify the rendered ConfigMap contains no client secret and document the external-secret key.
- [x] Normalize `db.dbtype` input case-insensitively and test DB2/Oracle/PostgreSQL mapping; reject unsupported non-empty values instead of silently selecting PostgreSQL.
- [ ] Verify PostgreSQL JDBC TLS and certificate-validation behavior for the pinned IVIG/JDBC combination. **PARTIAL:** render tests confirm `database.db.security.protocol=ssl`, but the generated PostgreSQL URL has no explicit `sslmode`; runtime/product evidence is still required before completing the Aurora client wrapper.
- [x] Import the extracted IBM Verify Directory 11.0.0 server, proxy, seed, Virtual Directory, and Web Administration Tool schema references; cross-check current server/proxy/seed paths and document schema defaults, required fields, enums, and current-value divergences.
- [x] Add a reference-only commented native YAML skeleton covering all IBM 11.0.0 IVD server, proxy, and seed schema definitions; keep it outside the chart and verify that no active YAML settings are present.
- [x] Enumerate every key currently present in the IVD server YAML and record its current value source, type, Helm wiring, and unresolved vendor constraints in the product catalog.
- [x] Enumerate every key currently present in the IVD proxy and seed YAML; preserve the distinction between packaged configuration and a deployed/initialized workload.
- [x] Enumerate every key currently present in the ISVDI dispatcher YAML and record fixed versus chart-templated settings.
- [x] Enumerate current ISVART JSON, MQSC/INI/XML, and demo PostgreSQL settings without treating them as complete vendor schemas or Aurora settings.
- [ ] Add typed YAML-to-XML overrides for all supported Liberty configuration options. Preserve the IBM image's base XML and render additions under `configDropins/overrides`; Liberty `26.0.0.6` is identified from registry metadata and HTTP endpoint/options, endpoint children, TCP, access-log, and SSL/TLS parameters are documented, but the deployed digest and remaining feature-specific schema still need verification.
- [ ] Expose all IVD/SDS server and seed YAML options through environment-specific values; **IN-PROGRESS:** created values-based configuration section with 20+ commented IVD server options (identity, ports, licensing, authentication, audit, TLS) covering core functionality from IBM 11.0.0 schema. Seed configuration follows same pattern. Full values wrapper and schema constraints remain `VERIFY`.
- [ ] Expose IVD Proxy configuration options and implement its production workload path. **IN-PROGRESS:** created values-based configuration section with 15+ commented proxy options (identity, ports, routing, consistency, failover, TLS) covering core functionality. Proxy Deployment/Service template remains unimplemented; pinned-image YAML and production lifecycle remain `VERIFY`.
- [ ] Expose all ISVDI dispatcher YAML options through values while preserving its existing script autodiscovery and FIPS behavior; **IN-PROGRESS:** created values-based configuration section with 15+ commented dispatcher options (logging, TLS, API ports, audit, license) covering core functionality. Full `11.0.0.1` schema and autodiscovery/plugin interaction remain `VERIFY`.
- [ ] Wrap ISVART native JSON and script options in environment-specific values; **IN-PROGRESS:** created values-based configuration section with 20+ commented ISVART options (HTTP/HTTPS, TLS, timeouts, connections, logging, audit, license) in YAML form with note that native JSON is strict (no comments). Full `11.0.3.0` schema and feature constraints remain `VERIFY`.
- [ ] Render IBM MQ MQSC, INI, and XML settings from environment-specific values; **IN-PROGRESS:** created values-based configuration section for both mqlocal and mqshare with 20+ commented options (QM settings, ports, TLS, logging, security, console) covering core functionality. Full `10.0.0.0` schema, TLS/FIPS behavior, and MQSC/INI/XML integration remain `VERIFY`.
- [ ] Expose local PostgreSQL 15.18 configuration as demo-only values; **IN-PROGRESS:** created values-based configuration section with 20+ commented options (connections, memory, WAL, replication, logging, SSL/TLS) covering core demo functionality. All PostgreSQL demo settings remain commented to preserve defaults; Aurora is managed separately.
- [ ] Bring Analytics/Risk Engine into the declared product scope and implement its deployment/configuration path. **PARTIAL:** the 188 current property entries are inventoried by source/category; existing Spark properties/templates are not rendered by the chart. **BLOCKED:** verify the product lifecycle, job submitter, schemas, and secrets before adding resources.
- [ ] Complete the IVIG-to-Aurora client settings wrapper and verify the generated JDBC properties, TLS enforcement, certificate validation, and IBM/Aurora version compatibility. Keep Aurora server-side configuration in the separate AWS IaC repository.

## P1 - security

- [ ] Verify TLS 1.3 support for every component and connection. **PARTIAL: IBM Verify Directory 11.0.0 documentation lists server/client TLS 1.3 support and the chart requests TLS 1.3 for IVD/proxy and ISVDI; verify pinned-image support, MQ behavior, the selected Aurora version's TLS 1.3 and IBM compatibility, whether `database.db.security.protocol=ssl` enforces JDBC TLS/certificate verification when the generated URL has no `sslmode`, whether the analytics job is deployed with overrides for its sample `db.sslEnabled=false` setting, and negotiated protocols at runtime.**
- [ ] Verify the MQ web console does not start with its documented implicit application-user password when `MQ_APP_PASSWORD` is absent, and confirm whether `mqConsoleEnableUnsafeInline=true` is required.
- [x] Prefer existing secret abstractions over new AWS- or product-specific mechanisms.
- [x] Document which external secret providers and credential sources are supported.
- [ ] Review pod security, network boundaries, registry credentials, and certificate lifecycles. **PARTIAL: local chart preflight documented; BLOCKED: no Kubernetes context is configured. Run the read-only EKS validation runbook against an approved cluster before closing.**

## P2 - maintainability

- [x] Complete the narrative comment/header retrofit for maintained text files; document strict-format artifacts nearby.
- [x] Add focused tests or rendered-manifest assertions for topology and external database configuration.
- [x] Minimize changes beneath `smarterkit/`.
- [x] Record all substantive KEEP/CONFIGURE/EXTEND/REPLACE decisions.
- [x] Update the changelog and lessons log with completed repository and validation work.
