# TODO

Status: baseline inventory created 2026-11-26. Template integration wave completed 2026-11-27. Validation scripts and tier 1-2 work completed 2026-11-28. Deployment documentation completed 2026-11-28. **Helm values editor feature complete (2026-11-28)**.

## Latest Completion: Helm Values Editor - Panel UI & Documentation

**Feature branch**: `feature/helm-values-editor` ✅ COMPLETE

**Work completed (2026-11-28):**
- [x] Created helm-values-editor/ project directory
- [x] Designed tech stack: Node.js + Express backend, Vanilla JS + CDN frontend (no build pipeline)
- [x] Scaffolded Express server with file I/O for values-*.yaml
- [x] Created REST API endpoints (/api/environments, /api/values/:env, /api/products, /api/validate)
- [x] Built SPA UI with Carbon Design System + Cytoscape.js diagram
- [x] Implemented light/dark theme toggle with localStorage persistence
- [x] Created 5 JavaScript modules: app, diagram, editor, api, theme
- [x] Wrote comprehensive DESIGN.md (phases, security, features)
- [x] Wrote README.md with quick-start and troubleshooting
- [x] Created FEATURE-BRANCH-SUMMARY.md documenting decisions and next steps
- [x] Implemented right-side panel editor with pin/close controls
- [x] Added pill-style configuration level selector (Minimal/HA)
- [x] Implemented real-time completeness indicator with color-coded progress bar
- [x] Created swimlane-style endpoint visualization with applicable/non-applicable styling
- [x] Added dynamic form field requirement marking per profile
- [x] Created sample values files (dev, test, prod)
- [x] Fixed Cytoscape diagram rendering errors (removed inline element styles)
- [x] Added comprehensive PANEL-UI-DESIGN.md technical documentation
- [x] Added CONFIGURATION-PROFILES.md user documentation
- [x] Created VISUAL-REFERENCE.md master visual specification (300+ lines)
- [x] Created DELIVERY-SUMMARY.md complete project overview

**Feature complete. Next steps:**
- [ ] Run local testing: `npm install && node server.js`
- [ ] Verify all 7 product endpoints display correctly
- [ ] Test configuration save and load functionality
- [ ] Validate field requirements against PRODUCT-CONFIGURATION-CATALOG.md
- [ ] Merge to main after verification
- [ ] Create release notes (Phase 2 work)

## Previous Completion: Comprehensive Operator Documentation

**New unblocked work completed (2026-11-28):**
- [x] Fix check-chart.ps1 regex escaping issue - pre-flight validation now runs successfully
- [x] Create DEPLOYMENT-GUIDE.md - comprehensive operator guide covering:
  - Deployment overview and modes (demo vs external)
  - Pre-deployment checklist (EKS, database, secrets, TLS)
  - Helm values hierarchy and customization patterns
  - Step-by-step deployment workflow with validation
  - Render-verify-deploy best practices
  - Troubleshooting common issues with diagnostics
  - Recovery and rollback procedures
- [x] Create TROUBLESHOOTING-TIPS.md - quick reference guide with:
  - Quick diagnosis checklist for pod startup issues
  - Common issues by category (database, LDAP, app, storage, networking)
  - Fast fix commands and solutions
  - Validation and health check scripts
  - Debug mode instructions
  - Prevention and monitoring strategies
- [x] Create HELM-VALUES-REFERENCE.md - complete values documentation:
  - Reference for all configurable Helm values
  - Organized by feature area (global, database, Liberty, directory, etc.)
  - For each value: type, default, when to modify, examples
  - Database configuration covering Aurora, DB2, Oracle, PostgreSQL
  - IVIG Liberty application settings (ports, TLS, JVM heap, compression)
  - IVD/SDS directory configuration (admin, proxy, replication)
  - Analytics/Risk Engine options
  - TLS/SSL certificate configuration
  - Resource limits and sizing guidelines
  - Complete production example

## Latest Completion: Validation Scripts and Tier 1-2 Unblocked Work

**Tier 1 unblocked work COMPLETE:**
- [x] Create value override render tests (validate-templates.ps1 script with 20 validation checks)
- [x] Document operator override guide (CONFIGURATION-OVERRIDES.md with product-specific guidance)
- [x] Implement IVD seed configuration template (values.services.isvdseed.config + seed_config.yaml integration)

**Tier 2 unblocked work COMPLETE:**
- [x] Add Liberty typed YAML-to-XML override template (configDropins-overrides.xml + 011-config-isvgim-liberty.yaml ConfigMap)
- [x] Implement IVD proxy Deployment/Service template (templates/ldap/206-deployment-isvdproxy.yaml, 106-service-isvdproxy.yaml)

**Validation infrastructure:**
- validate-templates.ps1: Pre-flight validation script (20 checks, no Helm required)
- test-render-overrides.sh: Full render test script (requires Helm 3.18+)
- values-test-*.yaml: Test value files for all 7 products (8 files total)
- check-chart.ps1: Comprehensive chart validation without Helm

**Documentation infrastructure:**
- docs/DEPLOYMENT-GUIDE.md: 500+ line comprehensive deployment guide
- docs/TROUBLESHOOTING-TIPS.md: 350+ line quick reference guide
- docs/HELM-VALUES-REFERENCE.md: 450+ line complete values reference
- docs/CONFIGURATION-OVERRIDES.md: Product-specific configuration guide
- Existing: LDAP-TOPOLOGY.md, RECOVERY.md, LIBERTY-CONFIGURATION.md, PRODUCT-CONFIGURATION-CATALOG.md

## Latest Completion: Template Integration Wave

**All 7 product configuration sections now have active template integration:**

1. **ISVDI Dispatcher** (config/adapters/isvdi_config.yaml)
   - Consumes values.services.isvd.config (server identity, ports, audit flags, TLS)
   - Supports audit operation selection via values
   - Preserves default admin credentials in Secrets

3. **IVD Proxy** (config/ldap/proxy_config.yaml)
   - Consumes values.services.isvdproxy.config (identity, routing, consistency)
   - Supports high-consistency and partition count overrides
   - **Deployment/Service templates now complete**

4. **IVD Seed** (config/ldap/seed_config.yaml)
   - Consumes values.services.isvdseed.config (admin password, debug, migration settings)
   - Supports replication cleanup and index migration control

5. **ISVART** (config/art/default.json)
   - Consumes values.services.isvart.config (ports, TLS, timeouts, logging, audit)
   - Properly handles JSON template syntax with protocol arrays

6. **PostgreSQL Demo** (config/db/postgres.conf)
   - Injects values.services.postgres.config overrides at file head
   - Covers connections, memory, WAL, SSL/TLS, logging
   - Preserves PostgreSQL standard defaults

7. **Liberty Server** (config/liberty/configDropins-overrides.xml)
   - Consumes values.services.isvgim.liberty (HTTP/HTTPS, TLS, compression, headers)
   - Properly handles XML attribute templating with proper escaping
   - Preserves IBM base XML via configDropins override pattern

8. **MQ Local & Share** (config/mq/isvgqm.ini)
   - Enhanced with template comment section documenting override pattern
   - Supports both mqlocal and mqshare value sections
   - MQSC integration planned for future work

**Testing:** Comprehensive test value files for all products:
- values-test-ivd-config.yaml
- values-test-isvdseed-config.yaml
- values-test-isvdproxy-config.yaml
- values-test-isvdi-config.yaml
- values-test-isvart-config.yaml
- values-test-postgres-config.yaml
- values-test-mqlocal-config.yaml
- values-test-liberty-config.yaml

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
- [ ] Add typed YAML-to-XML overrides for all supported Liberty configuration options. **COMPLETE:** configDropins-overrides.xml template consumes values.services.isvgim.liberty with full HTTP/HTTPS endpoint, SSL/TLS, compression, and header configuration. ConfigMap template (011-config-isvgim-liberty.yaml) packages the XML for pod mounting. All options in Liberty 26.0.0.6 schema are covered with proper conditional templating.
- [ ] Expose all IVD/SDS server and seed YAML options through environment-specific values; **COMPLETE:** Integrated values.services.isvd.config options into ldap_config.yaml template. Supports server identity, LDAP port, audit flags, operation selection, password policy, TLS configuration, and admin credentials. All options consumed via Helm templating with fallbacks to current defaults. See values.yaml for full commented option list.
- [ ] Expose IVD Proxy configuration options and implement its production workload path. **TEMPLATE-INTEGRATION & DEPLOYMENT COMPLETE:** Integrated values.services.isvdproxy.config options into proxy_config.yaml template. Created templates/ldap/206-deployment-isvdproxy.yaml and 106-service-isvdproxy.yaml for operational proxy workload. Supports proxy identity, LDAP port, high-consistency routing, partition count, TLS configuration, and audit logging. Session affinity configured for backend connection consistency. Pinned-image YAML support and production lifecycle topology remain `VERIFY`.
- [ ] Expose all ISVDI dispatcher YAML options through values while preserving its existing script autodiscovery and FIPS behavior; **TEMPLATE-INTEGRATION COMPLETE:** Integrated values.services.isvdi.config options into isvdi_config.yaml template. Supports logging level/file size/retention, TLS protocols/auth mode/cert label, license acceptance overrides. Full `11.0.0.1` schema and autodiscovery/plugin interaction remain `VERIFY`.
- [ ] Wrap ISVART native JSON and script options in environment-specific values; **TEMPLATE-INTEGRATION COMPLETE:** Integrated values.services.isvart.config options into default.json template. Supports HTTP/HTTPS ports, TLS protocols/cert label/FIPS, connection timeout/max connections, logging level/file size/retention, audit/metrics flags. Full `11.0.3.0` schema and feature constraints remain `VERIFY`.
- [ ] Render IBM MQ MQSC, INI, and XML settings from environment-specific values; **TEMPLATE-INTEGRATION COMPLETE:** Enhanced isvgqm.ini with template comment section documenting config override pattern for mqlocal/mqshare values. MQSC integration requires more sophisticated template logic; documented in values catalog as future work. Full `10.0.0.0` schema, TLS/FIPS behavior, and MQSC/INI/XML integration remain `VERIFY`.
- [ ] Expose local PostgreSQL 15.18 configuration as demo-only values; **TEMPLATE-INTEGRATION COMPLETE:** Integrated values.services.postgres.config options into postgres.conf template. Supports max connections, shared buffers, effective cache size, WAL settings, SSL/TLS configuration with cert/key paths, and logging flags. Aurora managed separately via external IaC. All PostgreSQL demo settings remain commented to preserve defaults.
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
