# Helm values editor

A local React and Carbon interface for editing IVIG Helm environment overrides.
The architecture uses vertical D3 and SVG swimlanes; Integration and Messaging
are separate tiers, with RMI and Standalone partitions under Integration.
Selected components are linked to verified chart values in the right-hand YAML
panel. The chart exposes an RMI dispatcher service; the Standalone endpoint is
unmapped and shown as unverified, not as a deployment toggle. Scroll the
diagram horizontally when the available width cannot display all tiers.

## Run

```powershell
cd helm-values-editor
npm install
npm run build
npm start
```

Open <http://localhost:3000>. The server defaults to localhost and reads the
chart in `../smarterkit`; `HOST`, `PORT` and `HELM_CHART_PATH` can be set for
local testing. Rebuild the frontend after changing its source.

## Workflow

1. Select an environment and inspect the diagram. Gray indicates that a
   component is not deployed by the chart or has not been mapped; an external
   component may still be required.
2. Select Minimal or High Availability to review a proposed application pod
   count and directory topology target. Apply it only to the draft, or cancel.
   Minimal illustrates one directory backend; HA starts with two. Select the
   directory to adjust the HA target (2–6) and enable an optional reporting
   proxy target. The plus on the last directory node also adds an HA target;
   plus controls on IVIG and enabled Directory Integrator nodes update their
   verified workload replica values in the unsaved YAML draft. Reporting
   illustrates preference for non-operational healthy
   backends and fallback to the operational backend; actual roles may change.
   These targets are stored separately per environment in browser local storage,
   not in Helm YAML, and are not deployed. The profile resets to Minimal on
   reload; the saved HA count and reporting preference remain. This is not an HA
   guarantee: replication, proxy behavior, database availability, and TLS need
   independent verification. Previously saved targets above six remain visible
   and can be reduced, but cannot be increased.
3. Select a component to edit its verified fields. Diagram on/off controls also
   update the draft. The panel shows whether each field comes from chart defaults,
   product configuration, or the environment override. Raw YAML is available
   separately; unmapped values remain in the override. The Directory Integrator
   object-port field affects its pod declaration and the chart's startup script;
   endpoint connectivity remains unverified. The chart accepts a null ISVDI
   configuration map when rendering the adapter ConfigMap.
4. Review the current and proposed override before saving. Saving writes only
   the selected environment file and does not deploy anything. External file
   changes are rejected; reload before retrying. Do not put credentials in YAML;
   use existing Kubernetes Secret or external-secret mechanisms.

The operational IVD proxy is required even if it is not deployed by this
chart. The repository has proxy templates, but enabling them with the current
chart defaults fails rendering because proxy settings are absent. The editor
therefore does not offer a proxy toggle; production routing, replication,
and failover behavior still require verification. Production database
infrastructure remains external to this chart and repository.
The chart currently renders one fixed directory backend when local LDAP is
enabled; it does not implement the illustrated multi-backend lifecycle or the
reporting proxy.

## Test

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m playwright install chromium
npm run build
$env:PYTHONDONTWRITEBYTECODE = '1'
.\.venv\Scripts\python.exe -m pytest tests ..\scripts\tests\test_isvdi_render.py --html=test-reports\results.html --self-contained-html --screenshots-dir=test-reports\screenshots
```

Open `test-reports/results.html` for test results and
`test-reports/screenshots/index.html` for screenshots of passing browser tests.
Screenshot capture is limited to the isolated editor fixtures, which contain
synthetic values; do not use this evidence mechanism with real secrets.
The tests copy the real chart without environment values into a temporary
directory, save synthetic overrides there, and run Helm locally. Directory
rendering tests supply synthetic missing maps and audit values; they do not
prove that the default LDAP configuration renders. They check a documented
subset of IBM IVD 11.0.0 configuration constraints, not full schema conformance
or pinned-image/runtime compatibility. No cluster is deployed.
The diagram-gallery tests also use the isolated editor fixture.

## Limitations

The editor exposes only a small, verified subset of values. Other fields are
preserved but are not claimed to be wired into Helm. Existing prototype keys
such as `ivig.replicas` may not correspond to chart consumers. This is a local,
single-user tool, not a production deployment or secret-management service.
