# Lessons

## 2026-11-26 - baseline inventory

- The upstream chart is designed as a standalone/demo-capable Helm deployment. Production EKS requirements must be added without assuming that internal PostgreSQL or a single IVD pod is a valid production topology.
- The chart already contains an IVD proxy configuration file, but the inventory found no corresponding proxy workload template. Verify this deliberately before implementing directory changes.
- Kubernetes replica count and IVD directory replication are separate concepts.
- Smartkit internal PostgreSQL must remain opt-in and non-production.
- AWS infrastructure belongs outside this repository.

- Runtime tracing confirmed that PostgreSQL and IVD resources are separately template-gated demo/development components.
- The chart includes IVD proxy configuration but no proxy Deployment or Service in the current template inventory.
- IVIG database and directory initialization is intentionally post-deployment rather than a fully declarative Helm lifecycle step.
- The upstream chart already has an external JDBC URL seam and credential injection, so Aurora should be CONFIGUREd rather than replaced by a separate database template.
- IVD proxy and replica-2 resources are not sufficiently defined by the current chart. Do not infer a production topology from the demo single-backend Deployment or proxy ConfigMap.
- Git reconciliation must not be treated as data recovery. Database and directory lifecycle operations require separate compatibility gates.
- Recovery points need a four-domain compatibility record: Git/application, Aurora, IVD/SDS, and AWS infrastructure.
- TLS 1.2/1.3 strings in chart configuration are not runtime proof. Each EKS component and connection needs a runtime compatibility check.
- Helm 4.3.2 successfully rendered the chart in external data-tier mode on Windows; Helm 3.18 remains the repository minimum for CI.
- EKS validation must be evidence-based and read-only until IVD proxy/replication and component TLS behavior are verified.
- The chart passes Helm lint and demo/external manifest assertions locally; CI now repeats both lint and render checks.
