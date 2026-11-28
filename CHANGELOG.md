# Changelog

## Unreleased

- Redesign the local Helm values editor around React, Carbon, D3/SVG swimlanes,
  explicit profile proposals, and a shared environment YAML draft.
- Replace unsupported production-readiness claims with explicit verification
  limits; retain the operational proxy as a required topology concern.
- Ignore local Python, Node, and browser-test artifacts.
- Arrange architecture swimlanes as vertical tiers with horizontal scrolling
  when the available canvas is narrow.
- Split Integration and Messaging tiers; show the chart's RMI dispatcher and
  an explicitly unmapped Standalone endpoint in separate Integration partitions.
- Illustrate profile-based directory backend targets and an optional reporting
  proxy, explicitly separate from the chart's unimplemented topology lifecycle.
- Add diagram plus controls for directory targets and verified IVIG/ISVDI
  workload replica values.
- Expose the chart-wired ISVDI dispatcher object port in the guided editor and
  render the adapter ConfigMap safely when its configuration map is null.
- Add isolated browser-to-Helm trace scenarios, HTML results, and a gallery of
  passing browser screenshots. Limit new HA directory illustrations to six;
  previously saved larger targets remain visible and reducible.
