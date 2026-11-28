# Diagram and YAML bindings

The React editor uses a shared in-memory YAML draft. Selecting a diagram node
shows its chart-backed fields; editing a field or an enabled diagram control
updates the draft. The YAML outline links mapped override values back to their
components. Review and save are explicit and never deploy the chart.

Minimal and High Availability present a proposed IVIG pod count, not a
verified deployment topology. The operational proxy remains required, and
directory replication, failover, Aurora, and TLS require independent validation.
See [README.md](./README.md) for the current workflow and limitations.
