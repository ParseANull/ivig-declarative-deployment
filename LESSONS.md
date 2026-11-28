# Lessons

## UI-to-Helm evidence

- Helm's `--show-only` still evaluates other templates, so isolated render
  tests must document any synthetic values needed to bypass unrelated chart
  defaults. A successful render with those values is not proof that the
  defaults or a live deployment work.
- Directory topology illustrations must be tested separately from rendered
  Kubernetes replica counts and IBM replication lifecycle behavior.

## 2026-11-27 - configuration options exposure through Helm values

- Helm values sections can expose native product configuration options in a discoverable, commented form without changing deployment behavior. All options are commented to preserve defaults; users uncomment and modify to override product-native settings.
- Each product section should include brief comments explaining the option's purpose, accepted values/format, and use case, then reference the central configuration catalog for full schema documentation and version-scoped constraints.
- Configuration options should be grouped by functional area (ports, TLS, logging, audit, licensing) to make it easy for users to find related settings.
- All commented options should link back to the product configuration catalog with version/schema reference, so users can distinguish chart-exposed options from the full product schema.
- Seed/proxy/replica configuration can follow the same commented-values pattern as primary servers, even when the chart does not yet have a Deployment/Service template; this allows planning and experimentation without requiring a complete implementation.
- TLS/SSL and FIPS options appear in every product section but have different modes, protocol versions, certificate label sources, and pinned-image support; keep these distinct and version-scoped rather than assuming a one-size-fits-all TLS model.
- Licensing and authentication credentials are typically Secret-backed (injected at runtime) rather than templated values; comment the reference paths to show how they're wired without exposing sensitive material.

## 2026-11-27 - product configuration catalog with commented examples

- Product native configuration schemas can be fully documented in existing config files without changing deployment behavior: keep every non-empty example line commented out, link the YAML file to a central catalog, and separately trace which settings are currently Helm-wired versus ship-only.
- Configuration inventory establishes the distinction between EXPOSED (Helm values → configuration input), FILE-ONLY (chart packages native files but no env values), NOT-RENDERED (files not currently deployed), and VERIFY (format/version/runtime behavior unestablished).
- YAML comments preserve documentation inline; JSON files cannot have comments per standard. Document JSON-based option sets (e.g., ISVART, Analytics) in a Markdown reference table in the central catalog rather than trying to work around JSON's limitation.
- Commented configuration examples are most valuable when they show every currently documented option alongside brief inline explanations of purpose, accepted values, and use case — not just a few representative examples.
- A centralized PRODUCT-CONFIGURATION-CATALOG.md that traces every setting from chart values through installer YAML, properties templates, Secrets, to native output formats becomes the single source of truth for configuration wiring status and unresolved verifications.
- Database type normalization requires both input keys in the dict (e.g., both `postgres` and `postgresql` after lowercasing) even when they map to the same canonical output; the user-facing input accepts both spellings, but the lookup must have both keys to succeed.
- Chart validation should include database type mapping tests with multiple spellings (lowercase, uppercase, mixed-case) to verify the normalization pipeline works correctly end-to-end.

## 2026-11-26 - baseline inventory

- Product native configuration schemas can be fully documented in existing config files without changing deployment behavior: keep every non-empty example line commented out, link the YAML file to a central catalog, and separately trace which settings are currently Helm-wired versus ship-only.
- Configuration inventory establishes the distinction between EXPOSED (Helm values → configuration input), FILE-ONLY (chart packages native files but no env values), NOT-RENDERED (files not currently deployed), and VERIFY (format/version/runtime behavior unestablished).
- YAML comments preserve documentation inline; JSON files cannot have comments per standard. Document JSON-based option sets (e.g., ISVART, Analytics) in a Markdown reference table in the central catalog rather than trying to work around JSON's limitation.
- Commented configuration examples are most valuable when they show every currently documented option alongside brief inline explanations of purpose, accepted values, and use case — not just a few representative examples.
- A centralized PRODUCT-CONFIGURATION-CATALOG.md that traces every setting from chart values through installer YAML, properties templates, Secrets, to native output formats becomes the single source of truth for configuration wiring status and unresolved verifications.
- Database type normalization requires both input keys in the dict (e.g., both `postgres` and `postgresql` after lowercasing) even when they map to the same canonical output; the user-facing input accepts both spellings, but the lookup must have both keys to succeed.
- Chart validation should include database type mapping tests with multiple spellings (lowercase, uppercase, mixed-case) to verify the normalization pipeline works correctly end-to-end.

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
