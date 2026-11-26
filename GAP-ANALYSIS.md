# Gap Analysis

## Upstream capabilities

- Helm chart for IVIG 11.0.3.0.
- Optional internal PostgreSQL and IVD deployments for demo/development.
- Optional ISVDI, MQ, ISVART, external registry, certificates, and external secrets.
- Pure Helm and Argo CD deployment documentation.
- Dynamic patching for supported Fixpack and Interim Fix behavior.

## Fork requirements

- Amazon EKS target architecture.
- External Amazon Aurora PostgreSQL in production.
- Environment-configurable IVD/SDS backend topology.
- Operational IVD Proxy with affinity and failure behavior.
- Optional reporting proxy with converse routing.
- Independent AWS infrastructure repository.
- Reusable GitOps contract with Argo CD as the initial implementation.
- Coordinated and independent recovery records.
- TLS 1.3 baseline where each component supports it.

## Current gaps

| Area | Requirement | Current state | Classification | Status |
|---|---|---|---|---|
| PostgreSQL | External production database | Upstream internal PostgreSQL template exists; external JDBC values already exist | CONFIGURE/VERIFY | Documented external-Aurora contract; verify compatibility and initialization |
| IVD backends | Environment-configurable topology | One isvd Deployment in chart | EXTEND/VERIFY | Contract documented; official replication lifecycle is missing |
| IVD Proxy | Operational proxy | Proxy configuration exists in ConfigMap; no proxy workload template or usable proxy certificate found | EXTEND/VERIFY | Blocked on verified container lifecycle |
| Reporting LDAP | Optional converse routing | No separate reporting contract found | EXTEND | Plan only |
| GitOps | Reusable Helm contract | Argo examples are repository-specific | CONFIGURE | Extract boundary |
| Infrastructure | Separate AWS IaC | No IaC repository in this workspace | OUTSIDE/BOUNDARY | Enforce in documentation |
| Recovery | Independent and coordinated restore | Not documented | ADD | Planned |
| TLS | TLS 1.3 baseline | Partial TLS settings and FIPS support | VERIFY | Component-by-component validation |

## Runtime inventory - 2026-11-26

### IVIG / Liberty

- Source values: `smarterkit/values.yaml`, `smarterkit/values-config.yaml`, and secret override files.
- Main render: `templates/300-statefulset-isvgim.yaml`.
- Kubernetes resources: PodDisruptionBudget and StatefulSet `isvgim`, plus dependent Secrets, ConfigMaps, Services, MQ sidecars, and PVC claim templates.
- Runtime configuration: `config/init/*`, `config/util/*`, `data-tpl/*`, and generated ConfigMaps/Secrets.
- Lifecycle: an init container prepares generated properties and keystore data; the main container applies dynamic patches and initializes Liberty; LDAP and database setup remain explicit post-deployment commands in the upstream workflow.
- Status: KEEP for pure Helm and explicit data-tier initialization. VERIFY that any Aurora or IVD recovery automation preserves the IBM scripts and response-file behavior.

### Internal PostgreSQL

- Source values: `deployDb`, `db.*`, `images.postgres`, `services.postgres`, and database credential values.
- Render: `templates/db/*`.
- Kubernetes resources: ConfigMap `isvgimdb`, credentials Secret `pgcreds`, certificate Secret, PVC, Service, and single-replica Recreate Deployment.
- Runtime configuration: `config/db/postgres.conf`, `pg_hba.conf`, and `primary_init_script.sh`.
- Lifecycle: the chart creates a local PostgreSQL 15 demo/development database and a small application user; IBM schema/data initialization is performed separately by `dbConfig.sh`.
- Status: KEEP as demo/development functionality only. REPLACE or disable for production Aurora.

### Internal IVD/SDS

- Source values: `deployLdap`, `ldap.*`, `images.isvd`, `services.isvd`, and IVD credential/certificate values.
- Render: `templates/ldap/*`.
- Kubernetes resources: ServiceAccount, certificate and credential Secrets, ConfigMaps, PVC, a single IVD Service, and one IVD Deployment.
- Runtime configuration: `config/ldap/ldap_config.yaml`, `ldap2_config.yaml`, `seed_config.yaml`, and `proxy_config.yaml`.
- Lifecycle: the chart renders demo/development IVD resources and proxy configuration; schema/data setup is performed explicitly by `ldapConfig.sh`.
- Status: KEEP as demo/development behavior. EXTEND for environment-configurable backend topology and production proxy workloads.

### IVD Proxy

- Source configuration: `config/ldap/proxy_config.yaml` and `services.isvdproxy`.
- Render: the ConfigMap template includes the proxy configuration only.
- Kubernetes resources: no proxy Deployment or Service template was found in the chart.
- Runtime configuration: the file defines two logical suffixes, high consistency, and references `isvd-replica-1` and `isvd-replica-2`.
- Status: VERIFY. The production operational proxy is currently not proven to be a deployed workload by this inventory.

### Directory Integrator

- Source values: `deployIsvdi`, `images.isvdi`, `services.isvdi`, `storage`, and ISVDI certificates.
- Render: `templates/isvdi/*` and `config/adapters/*`.
- Kubernetes resources: ConfigMap, certificate Secret, PVC, Service, and configurable-replicas Deployment.
- Lifecycle: init scripts are mounted into `/home/isvdi/init` and autodiscovered at startup.
- Status: KEEP the modular mount and autodiscovery pattern; VERIFY external directory/database endpoints and FIPS/TLS compatibility.

### Secrets and certificates

- Source values: `general.install.externalSecret`, `general.license`, `db.*`, `ldap.*`, certificate directories, and secret override files.
- Render: chart templates under `templates/*secret*` and `templates/vault/*`.
- Kubernetes resources: Helm-generated Secrets or ExternalSecret resources, plus image-pull and component certificates.
- Lifecycle: the pre-init container consumes external credentials and prepares runtime properties.
- Status: CONFIGURE existing external secret abstractions before introducing AWS-specific alternatives.

### Argo CD

- Source: `docs/examples/argo-app-manifest.yaml`.
- Deployment: repository-relative Helm source with merged values files and parameter overrides.
- Status: CONFIGURE as an implementation example. Extract only generic Helm/GitOps promotion and drift behavior into the reusable contract.

## Engineering preference

KEEP existing upstream behavior where suitable. CONFIGURE chart values and external services before extending templates. EXTEND only where the EKS architecture requires behavior absent upstream. REPLACE only with documented upstream-merge and compatibility justification.

## Evaluation summary - 2026-11-26

Documented and evaluated:

- external Aurora PostgreSQL contract;
- IVD/SDS and proxy topology requirements;
- reusable GitOps contract;
- coordinated and independent recovery;
- repository and upstream safety;
- component-level TLS and secret baselines.

Explicitly blocked on external evidence or tooling:

- IVD/SDS replication and proxy runtime behavior;
- component-level TLS 1.3 validation;
- EKS pod/network/certificate validation;
- Helm render/diff smoke validation while Helm is unavailable.
