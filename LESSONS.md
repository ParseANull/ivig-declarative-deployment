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
- We can identify an embedded product runtime from OCI image labels and build history without downloading layers; we record the image digest so the version evidence is tied to a specific registry artifact.
- Versioned Open Liberty configuration references document standard element syntax, but they do not prove which features or JSSE defaults the pinned IBM image supports. Keep schema claims version-scoped, verify TLS negotiation on the target image, and keep keystore material out of chart defaults.
- Liberty references distinguish endpoint child elements from server-level elements; preserve that hierarchy in both typed YAML and generated XML instead of treating every referenced option as a top-level node.
- A field-by-field inventory of a chart's native YAML is not the product's full schema. Record current values and wiring separately from vendor defaults, accepted values, and pinned-image compatibility.
- `values-config.yaml` can feed both installer YAML and separately templated runtime property files; trace the templates and init-container injection before describing a setting as pass-through or Secret-backed.
- Audit each credential path independently: the existing Secret flow protects IVIG database, LDAP, SMTP, and external-registry credentials, while the current Office 365 client secret is rendered directly into ConfigMap data.
- An extracted vendor schema can establish field paths, types, defaults, enums, and requiredness for its documented release, but it does not prove compatibility with a later pinned image or that the chart supplies valid required values.
- Product-supported environment/file/Secret value prefixes are not automatically Helm pass-through. Keep the product schema contract distinct from the deployment chart's actual interpolation and Secret workflows.
- Full option horizons can stay visible in native syntax without changing runtime behavior by keeping every non-empty example line commented and outside chart packaging; label vendor defaults as references rather than project recommendations.
- Treat OAuth client secrets like other IVIG credentials: keep them out of templated ConfigMaps, inject them from `extcreds`, and use the existing initialization encryption path before writing runtime properties.
- For database wrappers, normalize documented type names and reject unknown non-empty values instead of producing a valid-looking configuration for the wrong engine; a rendered `ssl` property is not evidence of negotiated TLS or certificate validation.
