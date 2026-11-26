# GitOps Contract

## Scope

This contract separates reusable Helm deployment behavior from a specific GitOps implementation. Argo CD is the initial implementation but is not a product dependency.

## Desired-state contract

- Helm is the chart and release interface.
- Values are split between reusable defaults and environment-specific configuration.
- Secrets are excluded or externally resolved.
- Git history provides application configuration provenance.
- Synchronization is deterministic and repeatable.
- Drift can be detected and reconciled.
- Git rollback rolls back configuration only, never application data.

## Environment contract

Environment-specific values must be able to select:

- deployed components;
- namespace;
- database endpoint and credentials;
- IVD backend topology;
- operational and reporting proxy behavior;
- storage class and storage mode;
- image registry;
- certificates and trust;
- ingress or service exposure;
- replica counts that do not imply directory replication.

## Promotion contract

Promote reviewed configuration changes between environments. Data compatibility and directory/database recovery points must be assessed independently of Git promotion.

## Reconciliation contract

- Desired state is rendered by Helm and applied to Kubernetes.
- Argo CD may detect drift and reconcile the rendered resources.
- Unmanaged live changes are not the desired state and must be resolved through
  Git or an intentional approved reconciliation procedure.
- Pruning must be disabled or reviewed when resources contain persisted data.
- Initialization and upgrades remain explicit product lifecycle operations unless
  the chart gains a separately validated lifecycle controller.

## Data and Git separation

Git records application configuration and chart revisions. It does not record
the state of Aurora, IVD/SDS, or persisted Kubernetes volumes.

Before promotion or rollback, compare:

- chart revision;
- application/Fixpack/Interim Fix version;
- database schema and compatibility;
- directory topology and data compatibility;
- infrastructure and endpoint state.

## Pure Helm compatibility

The base contract must remain executable without Argo CD:

1. merge values files;
2. render with Helm;
3. diff or apply the rendered Kubernetes resources;
4. perform validated product initialization or upgrade;
5. verify application readiness and smoke behavior.

Argo CD-specific features such as applications, projects, sync waves, and
repository credentials must not become Helm runtime dependencies.

## Environment sources

Environment configuration may come from repository value files, inline values,
Helm parameters, or an external secret provider. Sensitive values must not be
copied into the reusable GitOps manifest solely to satisfy chart rendering.
