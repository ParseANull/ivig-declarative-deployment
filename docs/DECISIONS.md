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
