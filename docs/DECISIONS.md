# Architectural Decisions

## ADR-001 - Production database

Status: accepted for repository design; implementation compatibility remains
VERIFY against IBM and AWS documentation.

Decision: use external Amazon Aurora PostgreSQL for production. Keep the chart's internal PostgreSQL deployment as demo/development functionality.

Validation required:

- exact Aurora/PostgreSQL compatibility;
- IBM schema initialization;
- IBM upgrade procedure;
- JDBC/TLS configuration;
- credentials and secret integration.

## ADR-002 - Native product configuration behind YAML values

Status: accepted as the configuration direction; product-specific wrappers
remain unimplemented until version-matched schemas and rendering behavior are
validated.

Decision: retain each product's native configuration format and use
environment-specific Helm YAML as the declarative input interface. Render
typed YAML values into native configuration, validate the output against the
matching product version, and preserve current defaults unless an environment
overrides them.

For Liberty, keep the XML supplied by the IBM IVIG image as the base and
generate an additive XML override under Liberty's `configDropins/overrides`
from a typed YAML model covering the documented configuration surface. Do not
replace the IBM base `server.xml`. The Liberty runtime version in the pinned
IVIG image is identified from registry metadata as `26.0.0.6`; verify the
deployed image digest and match the full option model to that Liberty schema.

The product configuration catalog covers IVIG/Liberty, IVD/SDS and Proxy,
ISVDI, ISVART, MQ, demo PostgreSQL, Analytics/Risk Engine, and IVIG's external
Aurora connection. Aurora infrastructure settings remain in the separate AWS
IaC repository. Analytics is newly in scope, but no analytics Helm workload or
configuration pass-through is claimed to exist.

We will not copy vendor manuals verbatim. The catalog will list options,
versions, pass-through status, concise original descriptions, and authoritative
source links. Unwired options remain explicit TODOs; unknown compatibility is
marked `VERIFY`.
