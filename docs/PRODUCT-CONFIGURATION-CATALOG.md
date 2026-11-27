# Product Configuration Catalog

This catalog maps each product's native configuration to the current Helm
deployment and records where a YAML values interface is missing. It is an
inventory baseline, not a claim that unconnected examples are active.

## Contract

- The catalog covers the product-native configuration interfaces used by this
  deployment, including documented options that the chart does not yet expose.
- We keep product-native formats as the output contract: YAML for IVD and
  ISVDI, XML for Liberty, JSON for ISVART, MQSC/INI/XML for MQ, and PostgreSQL
  configuration files for the local demo database.
- Environment-specific Helm values are the input contract. Editing a
  packaged file in the chart is not considered environment pass-through.
- A future adapter must render or merge YAML values into the native format,
  validate the result against the version-matched product schema, and preserve
  current defaults unless the user overrides them.
- For Liberty, the selected design keeps the XML supplied by the IBM image as
  the base and renders typed YAML values into an additive
  `configDropins/overrides` XML file. The typed YAML model must cover all
  documented configuration elements and attributes for the supported
  Liberty version; the base XML must not be replaced.
- We document the pinned release separately from newer product options.
  Settings that cannot be matched to the pinned release are marked `VERIFY`;
  a newer-version option is not evidence that the pinned image supports it.
- We use concise, original descriptions and authoritative links rather than
  copying vendor documentation wholesale.
- For each parameter, we record purpose, type, documented default (or mark it
  unknown), accepted values/constraints, versioned source, chart wiring status,
  and a usage example where helpful. We do not mistake examples for defaults.
- `EXPOSED` means an environment values file reaches a product configuration
  input. `FILE-ONLY` means the chart packages a native file but has no
  environment-level value for its options. `NOT-RENDERED` means the files are
  not currently rendered or mounted by the chart. `VERIFY` means the format,
  version, or runtime behavior has not been established.

## Product and version inventory

| Product | Pinned version or image | Native configuration surface | Current deployment path |
|---|---|---|---|
| IVIG installer | `icr.io/isvg/identity-manager:11.0.3_FP0000_HF01` | Product `config.yaml`, generated property files, Secrets | `server` and optional `oidc` values are rendered into the installer ConfigMap; database and LDAP property templates consume selected values |
| WebSphere Liberty | `26.0.0.6`, identified from the registry metadata of the pinned IVIG image tag; observed Linux/amd64 manifest digest is recorded below | `server.xml`, `configDropins`, environment and JVM options | A limited set of `services.isvgim.config.liberty*` values becomes container environment variables; no Liberty XML file or typed full-option YAML model is maintained here |
| IVD/SDS server | `icr.io/isvd/verify-directory-server:11.0.0.1` | IVD container YAML | `config/ldap/*.yaml` is templated into a ConfigMap when `deployLdap` is enabled; only selected fields are connected to Helm values |
| IVD Proxy | `icr.io/isvd/verify-directory-proxy:11.0.0.1` | Proxy container YAML | Proxy YAML is packaged in the directory ConfigMap, but the chart has no proxy Deployment or Service |
| IVD seed | `icr.io/isvd/verify-directory-seed:11.0.0.1` | Seed container YAML | Seed YAML is packaged with directory configuration; a production seed lifecycle is not implemented |
| ISVDI / SDI | `icr.io/isvdi/verify-directory-integrator-dispatcher:11.0.0.1` | Dispatcher YAML plus initialization scripts | `isvdi_config.yaml` and scripts are mounted through `YAML_CONFIG_FILE`; selected chart values are interpolated, while other entries remain file-only |
| ISVART | `icr.io/isvg/adapter-runtime:11.0.3.0` | JSON adapter configuration and scripts | `config/art/*.json` is templated into a ConfigMap; the current JSON payload consumes only selected Helm values |
| IBM MQ | `icr.io/isvg/mq:10.0.0.0` | MQSC, INI, and XML | `config/mq/*` is packaged in a ConfigMap and mounted; only selected settings, including the FIPS switch, are templated |
| Internal PostgreSQL (demo only) | `postgres:15.18-bookworm` | `postgres.conf`, `pg_hba.conf`, initialization script | Native files are packaged into a ConfigMap; chart values control deployment resources but do not expose the PostgreSQL settings as per-environment values |
| Analytics / Risk Engine | `icr.io/isvg/ivig-ae:11.0.3.0`; Spark runtime version not identified | Spark properties, pod-template YAML, JSON/Avro schemas, scripts | Configuration files exist under `config/analytics/store`, but the Helm templates do not currently render an analytics workload or its ConfigMap |
| Amazon Aurora PostgreSQL | External engine version is environment-selected | AWS parameter groups and PostgreSQL/JDBC settings | The chart renders IVIG-side connection properties only. Aurora resources and server-side settings stay in the separate AWS infrastructure repository |

## Current pass-through evidence

### IVIG installer and Liberty

The chart's `templates/020-config-isvgimconfig.yaml` copies `.Values.server`
into the installer `config.yaml`, sets `server.flags.enableFIPS` from the
chart-level FIPS switch, and conditionally renders `.Values.oidc`.
This is an installer configuration path; it is not a Liberty `server.xml`
override.

The IVIG StatefulSet maps selected `services.isvgim.config` values to
environment variables, including LTPA timeout, Liberty log size/count,
console log level, hostname verification, local-host trust, and transaction
timeout. This is the current Liberty value surface. A typed, full-option
`.Values.liberty` model and XML overlay renderer do not exist yet.
`smarterkit/values.yaml` includes one commented, reference-only example of the
intended typed shape; it is deliberately not active or consumed by Helm.

The [Open Liberty 26.0.0.6 configuration overview](https://openliberty.io/docs/26.0.0.6/reference/config/server-configuration-overview.html) describes `server.xml` and the
configuration processing model. Its documented XML configuration includes
`configDropins/overrides`, which is the intended output location for the
future YAML-to-XML adapter.

### IVIG values and generated properties

The active values in [`values-config.yaml`](../smarterkit/values-config.yaml)
are a chart interface, not the complete IVIG `config.yaml` schema. The chart
generates product `config.yaml` version `24.12` in
[`020-config-isvgimconfig.yaml`](../smarterkit/templates/020-config-isvgimconfig.yaml):
it includes `server`, `general.install.createTablespace`, license acceptance
and selected license keys, plus optional `oidc`. Database, LDAP, mail, and
external-registry values instead flow through the templated
[`enRole*.properties`](../smarterkit/data-tpl/) files. Current values below are
the repository's example inputs, not IBM defaults; blank YAML values are
placeholders, and constraints not established by the templates are `VERIFY`.
For keys such as `mail.smtp.port` and `ldap.ldapserver.ip`, the dotted suffix
is a literal YAML key under its parent map (the templates access it with
Helm's `index`), not a nested sequence of YAML objects.

#### Deployment switches and license inputs

| Values path | Type; current example | Consumer and effect | Notes |
|---|---|---|---|
| `general.install.createTablespace` | Boolean; `true` | Installer `config.yaml` and `database.db.tablespaceFlag` | Product initialization input; does not configure Aurora server-side tablespaces. Verify before using with external databases. |
| `general.install.deployDb` | Boolean; `true` | Gates the local PostgreSQL demo resources | Keep false when using production Aurora. |
| `general.install.deployLdap` | Boolean; `true` | Gates the local IVD server resources | Does not deploy the configured proxy or a multi-backend topology. |
| `general.install.deployIsvdi` | Boolean; `true` | Gates the ISVDI resources | Optional product deployment switch. |
| `general.install.deployIsvart` | Boolean; `false` | Gates the ISVART resources | Optional product deployment switch. |
| `general.install.useExternalRegistry` | Boolean; `false` | Enables the external-registry property block when the registry map is present | Both the switch and registry configuration are required. |
| `general.install.certDir` | String path; commented out | Selects the certificate directory used by the chart helper | Commented reference; otherwise the helper uses `config/certs`. |
| `general.license.activationKey` | String; blank | Installer `config.yaml` | License material is rendered into a ConfigMap; do not commit a real key. |
| `general.license.accepted` | Boolean; `false` | Installer config and IVD/ISVDI license templates | `true` is required to accept applicable license terms; exact product-specific behavior remains version-dependent. |
| `general.license.ldapKey` | String; blank | IVD server YAML | License material; do not include its value in documentation. |
| `general.license.isvdiKey` | String; blank | ISVDI dispatcher YAML | License material; do not include its value in documentation. |
| `general.license.isvartKey` | String; blank | ISVART container environment | License material; do not include its value in documentation. |
| `general.license.riskKey` | String; blank | Installer `config.yaml` | Analytics/Risk Engine workload wiring is not implemented, so this does not establish a deployed consumer. |

All `general.install.externalSecret.*` inputs below are Booleans and currently
`false`. When a flag is true, the chart suppresses its corresponding generated
Secret. The Vault template creates an `ExternalSecret` with that same name only
when the Vault values are also configured; setting a flag alone does not
provision a Secret.

| Values path suffix | Secret name / consumer |
|---|---|
| `extcreds` | `extcreds`; IVIG database, LDAP, application-server, SMTP, Office 365, and external-registry credentials |
| `isvartcerts` | `isvartcerts`; ISVART certificates |
| `isvdcerts` | `isvdcerts`; IVD server certificates |
| `isvdcred` | `isvdcred`; IVD administrator credential |
| `isvdicerts` | `isvdicerts`; ISVDI certificates |
| `isvgimcerts` | `isvgimcerts`; IVIG certificates |
| `metricscreds` | `metricscreds`; Liberty metrics credentials |
| `mqcerts` | `mqcerts`; MQ certificates |
| `mqcreds` | `mqcreds`; MQ administrator/application credentials |
| `oidccreds` | `oidccreds`; OIDC credentials |
| `pgcerts` | `pgcerts`; local demo PostgreSQL certificates |
| `pgcreds` | `pgcreds`; local demo PostgreSQL credentials |
| `regcred` | `regcred`; image-pull credentials |

#### IVIG database client inputs

[`enRoleDatabase.properties`](../smarterkit/data-tpl/enRoleDatabase.properties)
builds the JDBC properties consumed by IVIG and its `dbConfig.sh` lifecycle.
This is the IVIG client-side Aurora connection surface; it is separate from the
local PostgreSQL files and AWS infrastructure settings.

| Values path | Type; current example | Rendered property / behavior | Constraint or verification status |
|---|---|---|---|
| `db.dbtype` | String; blank | Selects database type and JDBC driver | Accepts `DB2`, `ORACLE`, `POSTGRES`/`POSTGRESQL` (synonym), or blank (defaults to `POSTGRESQL`) case-insensitively; unsupported non-empty values fail template rendering. Render tests cover mixed-case DB2/Oracle and PostgreSQL spellings. |
| `db.user` | String; `postgres` | `database.db.owner`, `database.db.user`, and PostgreSQL JDBC `currentSchema` | Current demo-oriented sample; production Aurora role/schema requirements are `VERIFY`. |
| `db.ip` | String; blank | Host in generated JDBC URL | PostgreSQL falls back to `postgres`; external Aurora must provide its selected endpoint unless using `forcedJdbcUrl`. |
| `db.port` | Integer/string; blank | Port in generated JDBC URL | PostgreSQL falls back to `5432`; database-specific constraints are `VERIFY`. |
| `db.name` | String; `ivig` | Database name in generated JDBC URL | PostgreSQL falls back to `ivig`. |
| `db.forcedJdbcUrl` | String; commented out | Replaces the generated URL when set | Optional documented extension point; exact driver/product compatibility must be verified. |
| `db.admin` | String; `postgres` | `database.db.admin` and demo PostgreSQL secret username | The product administrator role must match the database setup; current value is demo-oriented. |
| `db.isOracleServiceName` | Boolean; `true` | Chooses Oracle service-name versus SID URL format | Only relevant to Oracle; verify against the selected Oracle service. |
| `db.security.protocol` | String; `ssl` | `database.db.security.protocol`; also selects DB2/Oracle TLS URL forms | The generated PostgreSQL URL has no explicit `sslmode`; this value alone does not prove TLS or certificate verification. |
| `db.tablespace.location.data` | String path; `/var/lib/postgresql/data/isvgimdata` | PostgreSQL `database.tablespace.location.data` | Rendered only for PostgreSQL; sample path is for the local demo and may not apply to Aurora. |
| `db.tablespace.location.indexes` | String path; `/var/lib/postgresql/data/isvgimindexes` | PostgreSQL `database.tablespace.location.indexes` | Rendered only for PostgreSQL; sample path is for the local demo and may not apply to Aurora. |
| `db.password`, `db.adminPwd` | Sensitive strings; commented out | Not read from these values; property placeholders are populated by the init script | Use the existing credential Secret inputs, not plaintext chart values. The `extcreds` Secret values are encrypted into the generated properties at initialization. |

The template also fixes the JDBC pool's initial/max capacity at `5`/`50`;
these are not currently exposed as Helm values. Database-type mapping is
case-insensitive, and unsupported non-empty inputs fail rather than silently
selecting PostgreSQL. Render tests prove the generated property mapping, not
driver compatibility or a successful database connection. The `postgres` key
in the template map is an alias for `postgresql` to accept both spellings after
lowercasing the input.

#### LDAP connection inputs

[`enRoleLDAPConnection.properties`](../smarterkit/data-tpl/enRoleLDAPConnection.properties)
and [`enRole.properties`](../smarterkit/data-tpl/enRole.properties) consume
these settings. The credential itself is injected by
[`pre-init.sh`](../smarterkit/config/init/pre-init.sh), not rendered from the
LDAP values map.

| Values path | Type; current example | Rendered property / behavior | Constraint or verification status |
|---|---|---|---|
| `ldap.security.principal` | String; `cn=root` | `java.naming.security.principal`; also IVD administrator Secret DN | Current local-directory example. |
| `ldap.security.credentials` | Sensitive string; commented out | Not read from this map; `java.naming.security.credentials` is injected from `extcreds` | Do not put a plaintext password here. |
| `ldap.ldapserver.ip` | String; blank | Host in `java.naming.provider.url` | Falls back to `isvd-replica-1`; production operational-proxy endpoint and topology remain `VERIFY`. |
| `ldap.ldapserver.port` | Integer/string; blank | Port in `java.naming.provider.url` | Falls back to `9636`. |
| `ldap.security.protocol` | String; `ssl` | `java.naming.security.protocol` | Provider URL is rendered with `ldap://`; verify the pinned runtime's TLS behavior and certificate validation. |
| `ldap.defaulttenant.id` | String; `demo` | `enrole.defaulttenant.id` | Falls back to `org`. |
| `ldap.organization.name` | String; `Demo` | `enrole.organization.name` | Falls back to `Organization`. |
| `ldap.ldapserver.root` | String; `dc=ivig` | `enrole.ldapserver.root` | Falls back to `DC=IM`; verify the suffix against the deployed directory. |

#### Mail and Office 365 inputs

[`enRoleMail.properties`](../smarterkit/data-tpl/enRoleMail.properties)
renders SMTP and email-approval values.

| Values path | Type; current example | Rendered property / behavior | Constraint or verification status |
|---|---|---|---|
| `mail.authentication.type` | String; `basic` | `mail.authentication.type` | Falls back to `basic`; accepted values are `VERIFY`. |
| `mail.baseurl` | String; `https://foo.com/` | `mail.baseurl` | Product-generated links; set to the externally correct IVIG URL. |
| `mail.from` | String; `ivig@foo.com` | `mail.from` | Mail-server policy and address constraints are `VERIFY`. |
| `mail.host` | String; `mailservice.mailpit.svc.cluster.local` | `mail.host` | Current demo mail service endpoint. |
| `mail.smtp.port` | Integer; `1025` | `mail.smtp.port` | Current demo SMTP port. |
| `mail.smtp.starttls.enable` | Boolean; `false` | `mail.smtp.starttls.enable` | Template fallback is `false`; verify the production mail transport requirement. |
| `mail.smtp.auth` | Boolean; `true` | `mail.smtp.auth` | Template fallback is `false`. |
| `mail.smtp.auth.user` | String; `ivig` | `mail.smtp.auth.user` | No vendor-side constraints established here. |
| `mail.smtp.auth.password` | Sensitive string; commented out | Not read from the mail map; injected from `extcreds` | Use the Secret input; do not store the password in values. |
| `office365.monitoring.enabled` | Boolean; `false` | `mail.office365.monitoring.enabled` | Template fallback is `false`; feature is inactive in the current example. |
| `office365.scan.interval.minutes` | Integer; blank | `mail.office365.scan.interval.minutes` | Template fallback is `30`; valid bounds are `VERIFY`. |
| `office365.user.id` | String; blank | `mail.office365.user` | Microsoft 365 mailbox identity; required when the feature is enabled. |
| `office365.client.id` | String; blank | `mail.office365.client.id` | Application registration identifier. |
| `office365.tenant.id` | String; blank | `mail.office365.tenant.id` | Microsoft Entra tenant identifier. |
| `office365.graph.token.endpoint` | URL template; blank | `mail.office365.graph.token.endpoint.template` | Falls back to Microsoft's v2 token endpoint template. |
| `office365.graph.messages.endpoint` | URL template; blank | `mail.office365.graph.messages.endpoint` | Falls back to the Microsoft Graph inbox messages endpoint template. |
| `office365.graph.user.agent` | String; blank | `mail.office365.graph.user.agent` | Template fallback is `IVIG-EmailApproval/1.0`. |
| `OFFICE365_CLIENT_SECRET` | Sensitive string; supplied through `secrets.yaml` rather than `values-config.yaml` | Stored as `EXT_OFFICE365_CLIENT_SECRET` in `extcreds`; `pre-init.sh` encrypts it into runtime `enRoleMail.properties` | Not rendered into the `isvgimdata2` ConfigMap. When `extcreds` is externally managed, provision the same key through the external secret provider. |

#### External registry inputs

When enabled, [`enRoleAuthentication.properties`](../smarterkit/data-tpl/enRoleAuthentication.properties)
renders the external-registry fields and
[`enRole.properties`](../smarterkit/data-tpl/enRole.properties) uses its realm.
These fields pass through with no chart-side schema validation; exact accepted
values and attribute-mapping constraints are `VERIFY`.

| Values path | Type; current example | Rendered property / behavior | Constraint or verification status |
|---|---|---|---|
| `externalRegistry.type` | String; blank | `enrole.authentication.registry.type` | Required when enabled; accepted values `VERIFY`. |
| `externalRegistry.realm` | String; blank | Registry realm and `enrole.appServer.realm` | Used only when external registry is enabled. |
| `externalRegistry.registryHost` | String; blank | `enrole.authentication.registry.host` | Registry endpoint hostname. |
| `externalRegistry.registryPort` | Integer/string; blank | `enrole.authentication.registry.port` | Registry endpoint port. |
| `externalRegistry.useSSL` | Boolean/string; blank | `enrole.authentication.registry.useSSL` | No type or TLS negotiation validation in the chart; `VERIFY`. |
| `externalRegistry.baseDN` | String; blank | `enrole.authentication.registry.baseDN` | Directory base DN. |
| `externalRegistry.bindDN` | String; blank | `enrole.authentication.registry.bindDN` | Bind identity; password uses the separate `extcreds` Secret. |
| `externalRegistry.ignoreCase` | Boolean/string; blank | `enrole.authentication.registry.ignoreCase` | Product constraint `VERIFY`. |
| `externalRegistry.filterProperties.groupFilter` | String; blank | `enrole.authentication.registry.filterProperties.groupFilter` | Filter syntax and escaping `VERIFY`. |
| `externalRegistry.filterProperties.groupIdMap` | String; blank | `enrole.authentication.registry.filterProperties.groupIdMap` | Mapping syntax `VERIFY`. |
| `externalRegistry.filterProperties.groupMemberIdMap` | String; blank | `enrole.authentication.registry.filterProperties.groupMemberIdMap` | Mapping syntax `VERIFY`. |
| `externalRegistry.filterProperties.userFilter` | String; blank | `enrole.authentication.registry.filterProperties.userFilter` | Filter syntax and escaping `VERIFY`. |
| `externalRegistry.filterProperties.userIdMap` | String; blank | `enrole.authentication.registry.filterProperties.userIdMap` | Mapping syntax `VERIFY`. |
| `externalRegistry.attributeConfiguration.attributes[]` | List of objects; commented example | Emits each object's `defaultValue`, `entityType`, `id`, `name`, `propertyName`, and `syntax` | Current example is inactive; object schema and supported entity/property values are `VERIFY`. |
| `externalRegistry.bindPassword`, `externalRegistry.isimsystemPassword` | Sensitive strings; commented out | Not read from this map; bind and system credentials use the separate `extcreds` injection path | Do not uncomment as plaintext values. |

#### Installer `server` options and secret boundaries

The whole `server` object is copied into installer `config.yaml`, with
`server.flags.enableFIPS` overwritten from chart-level `.Values.fips`.
Therefore, setting the commented `server.flags.enableFIPS` value in
`values-config.yaml` has no effect. The currently active values are:

| Values path | Type; current example | Consumer / notes |
|---|---|---|
| `server.options[]` | List; one `libertyMetrics` option, disabled | Passed to installer; metrics username is also read by `metricscreds`. |
| `server.options[].name` | String; `libertyMetrics` | Identifies the optional metrics option. |
| `server.options[].enabled` | Boolean; `false` | Enables/disables the metrics option; installer constraints `VERIFY`. |
| `server.options[].data[].name` | String; `userName`, `password` | Names the option data. |
| `server.options[].data[].value` | String/null; both null | Username may populate `LIBERTYMETRICS_USERNAME`; password is supplied through `LIBERTYMETRICS_PASSWORD`, not this field. |
| `server.flags.disableTLSv12` | Boolean; `false` | Passed to the installer; product/runtime impact `VERIFY`. |
| `server.flags.secureSessionCookies` | Boolean; `true` | Passed to the installer; behavior is described in the fork changelog, but image-version compatibility still needs validation. |
| `server.flags.globalHSTS` | Boolean; `true` | Passed to the installer; behavior is described in the fork changelog, but runtime coverage needs validation. |
| `server.flags.hideServerVersion` | Boolean; `false` | Passed to the installer; exact product behavior is version-specific. |
| `server.flags.enableFIPS` | Boolean; commented out | Overwritten from `.Values.fips`; this values-config entry is not authoritative. |
| `server.hostname` | String/null; null | Passed to installer; accepted format and runtime effect `VERIFY`. |
| `server.truststore[]` | List of strings; `@isvgimRootCA.crt` | Passed to installer; certificate lifecycle and supported syntax `VERIFY`. |
| `server.keystore` | String/null; null | Passed to installer; supported format and secret handling `VERIFY`. |

The chart uses the existing Secret/init-container flow for database, LDAP,
application-server, SMTP, and external-registry credentials, but currently
renders the Office 365 client secret directly into a ConfigMap if populated.
The `oidc` block is another optional installer input but is not active in this
values file; its fields are not inventoried here. These mappings document the
current chart surface only and do not complete the version-matched IVIG vendor
schema.

### Liberty image version evidence

The tag `icr.io/isvg/identity-manager:11.0.3_FP0000_HF01` resolves in IBM
Container Registry to a Linux/amd64 manifest with digest
`sha256:c9a8691f577cfeece9b2b477b25cfef2cddc6fefd7f031a4a8b96b9f89c446ec`.
Its image configuration identifies the product as WebSphere Application Server
Liberty. The `ProductVersion` and `liberty.version` labels both report
`26.0.0.6`. The build history also declares `LIBERTY_VERSION=26.0.0.6` and
copies the runtime under `/opt/ibm/wlp`. This identifies Liberty `26.0.0.6` in
the observed image without downloading layers or starting a container.
Because the chart references a tag, verify the deployed image digest before
assuming a running environment uses this exact image.

### IVD/SDS, proxy, and seed

The chart packages `config/ldap/*.yaml` through
`templates/ldap/025-config-isvgimldap.yaml`. The server and proxy configurations
use `tpl`, so the current chart interpolates selected directory ports,
license, root suffix, audit, and FIPS values. This does not provide an
environment-level override for every native YAML option.

IBM's Verify Directory 11.0.0 [YAML Specification](https://www.ibm.com/docs/en/verify-directory/11.0.0?topic=configuration-yaml-specification)
links to the full server, proxy, and seed YAML specification packages:
[server](https://www.ibm.com/docs/en/SSBOI7Q_11.0.0/non-source/verify-directory-server.zip),
[proxy](https://www.ibm.com/docs/en/SSBOI7Q_11.0.0/non-source/verify-directory-proxy.zip),
and [seed](https://www.ibm.com/docs/en/SSBOI7Q_11.0.0/non-source/verify-directory-seed.zip).
The same specification index lists Web Administration Tool and Virtual
Directory packages, but neither component has configuration or workload files
in this chart, so they are not current deployment components.
The chart pins `11.0.0.1`; compatibility with the `11.0.0` specification must
be verified before treating every field as supported.

#### Extracted IBM 11.0.0 schema references

The extracted HTML pages are now available locally. Counts below include
object and array nodes as well as scalar fields; they describe schema
definitions, not just leaf settings.

| IBM schema | Top-level groups | Schema definitions | Local reference | Current chart status |
|---|---|---:|---|---|
| Verify Directory Server | `advanced`, `debug`, `general`, `keyfile`, `server` | 124 | [server schema](../ibm_references/verify-directory-server/verify-directory-server.html) | `ldap_config.yaml` is consumed by the server workload; `ldap2_config.yaml` is packaged for seed workflows but does not create another workload |
| Verify Directory Proxy | `advanced`, `debug`, `general`, `keyfile`, `proxy` | 118 | [proxy schema](../ibm_references/verify-directory-proxy/verify-directory-proxy.html) | Configuration is packaged; no proxy Deployment or Service consumes it |
| Verify Directory Seed | `debug`, `general`, `seed` | 52 | [seed schema](../ibm_references/verify-directory-seed/verify-directory-seed.html) | Configuration is packaged; no seed lifecycle operation is implemented |
| Verify Directory Virtual Directory | `advanced`, `debug`, `general`, `keyfile`, `virtual-dir` | 110 | [Virtual Directory schema](../ibm_references/verify-directory-virtualdir/verify-directory-virtualdir.html) | Not configured or deployed by this chart |
| Verify Directory Web Administration Tool | `debug`, `general`, `keyfile`, `webadmin` | 33 | [Web Administration Tool schema](../ibm_references/verify-directory-webadmin/verify-directory-webadmin.html) | Not configured or deployed by this chart |

For the complete server, proxy, and seed option horizon in native YAML shape,
see the [comment-only IVD schema reference](examples/ivd-yaml-schema-reference.yaml).
It maps all 294 schema definitions across those three products, including
types, requiredness, documented defaults, and enum values. Every non-empty
line is commented and the file is outside the chart; it parses as YAML `null`
and is not loaded at runtime. Placeholder values and IBM defaults are reference
material, not project recommendations or a deployable configuration. Use the
linked IBM schema pages for full descriptions. Compatibility with the pinned
`11.0.0.1` images remains `VERIFY`.

Each schema page documents values supplied directly, base64-encoded with
`B64:`, read from an environment variable using `$`, loaded from a local file
using `@`, or referenced from a Kubernetes Secret or ConfigMap. It also
documents setting any YAML key through a normalized environment-variable name.
These are product capabilities; this chart does not currently expose every
schema field through Helm values or use all of these input methods.

Cross-checking the templated current server (`ldap_config.yaml` and
`ldap2_config.yaml`), proxy, and seed files found that every configured path
exists in its corresponding IBM 11.0.0 schema. This confirms path coverage,
not compatibility with the pinned `11.0.0.1` images or semantic validity of
current values.

The extracted schemas also clarify several current-value differences and
validation risks:

| Schema area | IBM 11.0.0 contract | Current chart value / implication |
|---|---|---|
| Directory license | `general.license` is required; `key` is a required string and `accept` is a required enum: `limited`, `standard`, or `enterprise` | The server template emits an empty `accept` when license acceptance is false; the values file leaves the key blank, so validate its rendered scalar. The packaged second-server, proxy, and seed files currently have an empty `license` mapping. Reconcile these with the product schema before relying on the configurations. |
| Server audit defaults | `failure-only` and `pta-bind-info` default to `true`; most operation flags default to `false` (bind and unbind default to `true`) | The current file explicitly sets `failure-only` and `pta-bind-info` to `false` and enables every operation flag. These are intentional current values, not IBM defaults. |
| Password policy | `general.pwd-policy.enabled` defaults to `true` | The current server files explicitly set it to `false`. |
| TLS schema values | Server/proxy protocols are case-sensitive and include `SSLV3`, `TLS10`, `TLS11`, `TLS12`, and `TLS13`; server authentication defaults to `ServerAuth` and also permits `ServerClientAuth` | Current server/proxy files use `TLS12` and `TLS13`; the schema accepts these spellings. Schema acceptance does not prove runtime TLS support or make legacy protocols appropriate. |
| Proxy routing fields | Backend `role` defaults to `primarywrite` and permits `any`; `bind-method` defaults to `Simple` and permits `Digest` or `Kerberos`; partition count and index are numeric and default to `1` | Current proxy values use the documented `primarywrite` and `Simple` values and set partition/index values to `1`. |
| Seed cleanup | `seed.replica.clean` defaults to `false` | The packaged seed file sets it to `true`; do not infer safety or invoke a seed operation from this configuration alone. |
| Listener ports | LDAP defaults to `0` and LDAPS to `9636`; `0` disables that listener, and ports below `1024` require container permissions | The server and proxy files set LDAP to `0` and receive LDAPS ports from chart values. |

The following inventory accounts for the native option groups present in the
chart's current IVD files. The linked local pages are the full IBM 11.0.0
schema references; pinned-image compatibility and deployment behavior remain
separate verification questions:

| File/component | Native options currently represented | Helm pass-through and remaining gaps |
|---|---|---|
| `ldap_config.yaml` / server | `general`: identity, LDAP/LDAPS ports, license, admin credentials, audit settings and operation toggles, password policy, TLS protocols/auth/certificate label, key stash; `server`: replication admin and suffix DN/object classes/attributes; `keyfile`: private key and trusted certificates | Values template the LDAPS port, license acceptance/key, audit enablement, FIPS flag, and root suffix. Audit detail, password policy, TLS protocol list/auth/certificate label, replication options, suffix details, key stash, and key/trust paths are file-defined or Secret references rather than environment-level options. |
| `ldap2_config.yaml` / seed-workflow input | Server identity, ports, license/admin/audit/TLS settings, replication admin, suffixes, key and trust material | Packaged in the same ConfigMap; this seed-workflow input does not create a second server workload. A distinct second-backend lifecycle and per-backend values remain unimplemented. |
| `proxy_config.yaml` / proxy | `general`: identity, ports, license/admin, TLS, audit and key stash; `proxy`: suffix partitions/bases, high-consistency mode, backend roles/indexes, server groups, target URLs and bind credentials; `keyfile`: proxy key and trust material | Values template the proxy LDAPS port, audit enablement, FIPS flag, operational suffix base, and IVD backend port. Backend topology, consistency/routing choices, names, credentials, certificate paths, and other settings are file-defined. The chart renders only the ConfigMap; no proxy Deployment or Service consumes it. |
| `seed_config.yaml` / seed | License placeholder, key stash, and `seed.replica.clean` | Packaged as a native file without an environment-specific option interface or production seed lifecycle. |

#### IVD server keys present in the chart

The table below enumerates the keys currently present in
[`ldap_config.yaml`](../smarterkit/config/ldap/ldap_config.yaml); it does not
represent every option in IBM's server YAML package. “Current value” means
the value or template in this fork, not an IBM product default. YAML types are
derived from the file shape, with documented constraints added from the local
[IBM 11.0.0 server schema](../ibm_references/verify-directory-server/verify-directory-server.html).
Every path in the current server files matches a schema entry. Compatibility
with the chart's pinned `11.0.0.1` image remains `VERIFY`.

| Native path | Type | Current value or source | Helm wiring | Purpose / vendor constraints |
|---|---|---|---|---|
| `general.id` | String | `isvd-replica-1` | Fixed in file | Server configuration identifier; uniqueness/format `VERIFY` |
| `general.ports.ldap` | Integer | `0` | Fixed in file | IBM 11.0.0 default is `0`, which disables the LDAP listener; ports below `1024` require container permissions |
| `general.ports.ldaps` | Integer | `.Values.services.isvd.ports.ldaps` | Environment value | IBM 11.0.0 default is `9636`; `0` disables the LDAPS listener, and ports below `1024` require container permissions |
| `general.license.accept` | Enum of string | `"limited"` when `.Values.general.license.accepted` is true, otherwise empty | Environment value | Required enum: `limited`, `standard`, or `enterprise`; empty when acceptance is false does not match the documented enum |
| `general.license.key` | String | `.Values.general.license.ldapKey` | Environment value from `values-config.yaml` | Required by the schema; license material, never reproduce the value in documentation |
| `general.admin.dn` | String | `secret:isvdcred/admindn` | Existing Secret reference | Schema default is `cn=root`; this reference overrides it |
| `general.admin.pwd` | String | `secret:isvdcred/adminpwd` | Existing Secret reference | Directory administrator password |
| `general.audit.enabled` | Boolean | `.Values.services.isvd.auditlog` | Environment value | Enables audit logging; schema default is `false` |
| `general.audit.log-to-file` | Boolean | `false` | Fixed in file | Selects file audit output |
| `general.audit.json-format` | Boolean | `true` | Fixed in file | Selects JSON audit format |
| `general.audit.group-eval` | Boolean | `false` | Fixed in file | Group-evaluation audit option; semantics `VERIFY` |
| `general.audit.failure-only` | Boolean | `false` | Fixed in file | Schema default is `true`; current value disables failure-only filtering |
| `general.audit.groups-control` | Boolean | `false` | Fixed in file | Groups-control audit option; semantics `VERIFY` |
| `general.audit.performance` | Boolean | `false` | Fixed in file | Performance audit option; semantics `VERIFY` |
| `general.audit.pta-bind-info` | Boolean | `false` | Fixed in file | Schema default is `true`; current value disables PTA bind-information logging |
| `general.audit.operation.add` | Boolean | `true` | Fixed in file | Schema default is `false`; current value enables add-operation logging |
| `general.audit.operation.bind` | Boolean | `true` | Fixed in file | Schema default is `true`; enables bind-operation logging |
| `general.audit.operation.compare` | Boolean | `true` | Fixed in file | Schema default is `false`; current value enables compare-operation logging |
| `general.audit.operation.delete` | Boolean | `true` | Fixed in file | Schema default is `false`; current value enables delete-operation logging |
| `general.audit.operation.extended-op` | Boolean | `true` | Fixed in file | Schema default is `false`; current value enables extended-operation logging |
| `general.audit.operation.extended-op-event` | Boolean | `true` | Fixed in file | Schema default is `false`; current value enables extended-operation-event logging |
| `general.audit.operation.modify` | Boolean | `true` | Fixed in file | Schema default is `false`; current value enables modify-operation logging |
| `general.audit.operation.modify-dn` | Boolean | `true` | Fixed in file | Schema default is `false`; current value enables modify-DN-operation logging |
| `general.audit.operation.search` | Boolean | `true` | Fixed in file | Schema default is `false`; current value enables search-operation logging |
| `general.audit.operation.unbind` | Boolean | `true` | Fixed in file | Schema default is `true`; enables unbind-operation logging |
| `general.pwd-policy.enabled` | Boolean | `false` | Fixed in file | Schema default is `true`; current value disables the IBM administrative password policy |
| `general.ssl.fips` | Boolean | `.Values.fips` | Environment value | Enables the product FIPS mode |
| `general.ssl.protocols` | Sequence of enum strings | `TLS12`, `TLS13` | Fixed in file | Schema enum is case-sensitive and also lists `SSLV3`, `TLS10`, and `TLS11`; pinned-image support and negotiation remain `VERIFY` |
| `general.ssl.auth` | Enum of string | `ServerAuth` | Fixed in file | Schema default is `ServerAuth`; also permits `ServerClientAuth` |
| `general.ssl.cert-label` | String | `isvgim` | Fixed in file | Certificate label selected from configured key material |
| `general.key-stash` | String | Present as a file literal; value omitted here | Fixed in file | Schema supports base64-encoded values with the `B64:` prefix; never disclose the key material |
| `server.replication.admin.pwd` | String | `secret:isvdcred/adminpwd` | Existing Secret reference | Required replication administrator password |
| `server.suffixes[*].dn` | String | `.Values.services.isvd.rootSuffix` | Environment value | Required suffix distinguished name |
| `server.suffixes[*].object-classes` | Sequence of strings | `domain` | Fixed in file | Schema type is an array of strings |
| `server.suffixes[*].attributes` | Sequence of strings | `.Values.services.isvd.rootSuffix` | Environment value | Schema type is an array of strings |
| `keyfile.keys[*].key` | String | `@/var/isvd/config/isvd.pem` | Fixed in file | Required PEM-encoded private key and public certificate; `@` loads a local file |
| `keyfile.keys[*].label` | String | `isvgim` | Fixed in file | Required private-key label matched by `general.ssl.cert-label` |
| `keyfile.trusted-certificates` | Sequence of strings | `@/var/isvd/config/isvgimRootCA.crt` | Fixed in file | Optional array of trusted PEM certificates; `@` loads local files |

#### IVD proxy and seed keys present in the chart

These inventories enumerate only keys present in the packaged proxy and seed
files. They do not define the complete Verify Directory product schemas.
Current literals are chart-file settings, not vendor defaults. The IBM 11.0.0
schema pages now establish documented types, defaults, required fields, and
enumerated values; compatibility with the pinned image and actual runtime
behavior remain `VERIFY`. The proxy file is currently only packaged in a
ConfigMap; no proxy workload consumes it.

#### Proxy keys

| Native path | Type | Current value or source | Helm wiring | Purpose / vendor constraints |
|---|---|---|---|---|
| `general.id` | String | `isvd-proxy` | Fixed in file | Proxy configuration identifier; uniqueness/format `VERIFY` |
| `general.ports.ldap` | Integer | `0` | Fixed in file | IBM 11.0.0 default is `0`, which disables the LDAP listener; ports below `1024` require container permissions |
| `general.ports.ldaps` | Integer | `.Values.services.isvdproxy.ports.ldapsproxy` | Environment value | IBM 11.0.0 default is `9636`; `0` disables the LDAPS listener, and ports below `1024` require container permissions |
| `general.license` | Object | Empty | No value supplied | Required by schema; `key` and `accept` are also required, with `accept` restricted to `limited`, `standard`, or `enterprise` |
| `general.admin.dn` | String | `secret:isvdcred/admindn` | Existing Secret reference | Schema default is `cn=root`; this reference overrides it |
| `general.admin.pwd` | String | `secret:isvdcred/adminpwd` | Existing Secret reference | Proxy administrator password |
| `general.ssl.fips` | Boolean | `.Values.fips` | Environment value | Enables proxy FIPS mode |
| `general.ssl.protocols` | Sequence of enum strings | `TLS12`, `TLS13` | Fixed in file | Schema accepts case-sensitive `SSLV3`, `TLS10`, `TLS11`, `TLS12`, and `TLS13`; pinned-image support/negotiation remains `VERIFY` |
| `general.ssl.cert-label` | String | `isvgim` | Fixed in file | Certificate label selected from configured key material |
| `general.audit.enabled` | Boolean | `.Values.services.isvdproxy.auditlog` | Environment value | Enables proxy audit logging |
| `general.key-stash` | String | Present as a file literal; value omitted here | Fixed in file | Schema supports base64-encoded values with the `B64:` prefix; never disclose the key material |
| `proxy.suffixes[*].name` | String | `isvgim`, `ibmpolicies` | Fixed in file | Identifies a routed suffix configuration |
| `proxy.suffixes[*].num-partitions` | Number | `1` | Fixed in file | Schema default is `1`; container topology and supported partitioning remain `VERIFY` |
| `proxy.suffixes[*].base` | String | `services.isvd.rootSuffix` for `isvgim`; `cn=ibmpolicies` otherwise | Partly environment-valued | Suffix base DN; schema constraints `VERIFY` |
| `proxy.suffixes[*].high-consistency` | Boolean | `true` | Fixed in file | Selects high-consistency routing behavior |
| `proxy.suffixes[*].servers[*].name` | String | `isvd-replica-1`, `isvd-replica-2` | Fixed in file | Names directory backends participating in each suffix |
| `proxy.suffixes[*].servers[*].role` | Enum of string | `primarywrite` | Fixed in file | Schema default is `primarywrite`; also permits `any` |
| `proxy.suffixes[*].servers[*].index` | Number | `1` | Fixed in file | Schema default is `1`; ordering and uniqueness across a real topology still require validation |
| `proxy.server-groups[*].name` | String | `group_a` | Fixed in file | Names the proxy's backend connection group |
| `proxy.server-groups[*].servers[*].name` | String | `isvd-replica-1`, `isvd-replica-2` | Fixed in file | Associates a backend with the group |
| `proxy.server-groups[*].servers[*].id` | String | Backend name | Fixed in file | Backend connection identifier; uniqueness rules `VERIFY` |
| `proxy.server-groups[*].servers[*].target` | String | `ldaps://<backend>:<services.isvd.ports.ldaps>` | Environment-valued port; fixed host names | Backend LDAPS target URL |
| `proxy.server-groups[*].servers[*].bind-method` | Enum of string | `Simple` | Fixed in file | Schema default is `Simple`; also permits `Digest` and `Kerberos` |
| `proxy.server-groups[*].servers[*].user.dn` | String | `secret:isvdcred/admindn` | Existing Secret reference | Backend bind DN |
| `proxy.server-groups[*].servers[*].user.password` | String | `secret:isvdcred/adminpwd` | Existing Secret reference | Backend bind password |
| `keyfile.keys[*].key` | String | `@/var/isvd/config/proxy.pem` | Fixed in file | Required PEM-encoded private key and public certificate; `@` loads a local file |
| `keyfile.keys[*].label` | String | `isvgim` | Fixed in file | Required private-key label matched by the TLS certificate label |
| `keyfile.trusted-certificates` | Sequence of strings | `@/var/isvd/config/isvgimRootCA.crt` | Fixed in file | Optional array of trusted PEM certificates; `@` loads local files |

#### Seed keys

The seed file is also only packaged; this inventory does not authorize or
perform a seed operation.

| Native path | Type | Current value or source | Helm wiring | Purpose / vendor constraints |
|---|---|---|---|---|
| `general.license` | Object | Empty | No value supplied | Required by schema; `key` and `accept` are also required, with `accept` restricted to `limited`, `standard`, or `enterprise` |
| `general.key-stash` | String | Present as a file literal; value omitted here | Fixed in file | Schema supports base64-encoded values with the `B64:` prefix; never disclose the key material |
| `seed.replica.clean` | Boolean | `true` | Fixed in file | Schema default is `false`; this file opts into cleanup, so validate the lifecycle before any seed operation |

### ISVDI / SDI

The chart packages `config/adapters/{*.yaml,*.sh}` and sets
`YAML_CONFIG_FILE` to `/home/isvdi/init/isvdi_config.yaml`. Current templating
connects the FIPS switch, license acceptance, and license key. The TLS protocol
list is currently fixed in the native file; Kubernetes service ports and
replica count are chart values but are not native ISVDI options. The complete
version-matched dispatcher configuration schema and its compatibility with
image `11.0.0.1` remain `VERIFY`.

| Native option group | Options currently represented | Helm pass-through and remaining gaps |
|---|---|---|
| `general` | Root logging level, JSON logging flag, FIPS flag, TLS protocol list, license acceptance/key | FIPS and license fields are templated; logging and TLS protocol values are fixed in the file. |
| `advanced` | Local/remote API switches, remote SSL, dispatcher SSL, client/server TLS protocol properties | All are fixed literals; no environment-specific values control them. |
| `server` | Assembly-line filename | Fixed to `ITIM_RMI.xml`. |
| `init` | Auxiliary initialization programs, including conditional FIPS patch and adapter-script discovery | FIPS controls patch selection; script sequence is fixed and supports the existing autodiscovery behavior. |
| `keyfile` | Private-key path/label and trusted certificate path | Paths and label are fixed in the file; certificate material is provisioned separately. |

The following inventory enumerates the keys currently present in
[`isvdi_config.yaml`](../smarterkit/config/adapters/isvdi_config.yaml). Current
file values are not product defaults. The complete version-matched dispatcher
schema and option constraints remain `VERIFY`.

| Native path | Type | Current value or source | Helm wiring | Purpose / vendor constraints |
|---|---|---|---|---|
| `general.logging.root-level` | String | `info` | Fixed in file | Root log level; accepted levels `VERIFY` |
| `general.logging.json-logging` | Boolean | `false` | Fixed in file | Enables JSON-formatted logs |
| `general.ssl.fips` | Boolean | `.Values.fips` | Environment value | Enables dispatcher FIPS mode |
| `general.ssl.protocols` | Sequence of strings | `TLS12`, `TLS13` | Fixed in file | TLS protocol list; pinned-image support/negotiation `VERIFY` |
| `general.license.accept` | Boolean | `.Values.general.license.accepted` | Environment value | Accepts product license |
| `general.license.key` | String | `.Values.general.license.isvdiKey` | Environment value from `values-config.yaml` | License material; never reproduce its value in documentation |
| `advanced[*].attr` | String | `api.on`, `api.remote.on`, `api.remote.ssl.on`, `com.ibm.di.dispatcher.ssl`, `com.ibm.di.SSLProtocols`, `com.ibm.di.SSLServerProtocols` | Fixed in file | Names of advanced dispatcher properties; option names/support `VERIFY` |
| `advanced[*].value` | String | `true` for API/SSL switches; `TLSv1.2,TLSv1.3` for client/server protocol properties | Fixed in file | Values paired with the `advanced[*].attr` entries; accepted values `VERIFY` |
| `server.assembly-line-file` | String | `ITIM_RMI.xml` | Fixed in file | Dispatcher assembly-line filename |
| `init.aux-config-programs[*].command` | String | FIPS patch script when FIPS is enabled, followed by `initAdapterContainer.sh`, `call-adapter-init-scripts.sh`, and `setHostname.sh` | FIPS condition is environment-valued; remaining commands fixed | Initialization order and supported command behavior `VERIFY`; preserve script autodiscovery |
| `keyfile.keys[*].key` | String | `@/tmp/isvgimsdi/isvdi.pem` | Fixed in file | Mounted private-key path |
| `keyfile.keys[*].label` | String | `ivig` | Fixed in file | Private-key label |
| `keyfile.trusted-certificates` | Sequence of strings | `@/tmp/isvgimsdi/isvgimRootCA.crt` | Fixed in file | Mounted trusted-certificate paths |

### ISVART

The chart templates `config/art/{*.json,*.sh}`. The current default JSON
references the HTTP/HTTPS ports, `handle409`, and fixed certificate paths.
JSON remains in its strict native format; its option catalog and YAML wrapper
must be documented alongside it rather than by adding comments to the JSON.
The complete adapter-runtime schema for image `11.0.3.0` remains `VERIFY`.

**ISVART configuration options reference.** The table below documents common
configuration options not currently passed through Helm values. When adding
support for new ISVART settings, create a Helm values section (e.g.,
`.Values.services.isvart.config.*`) and render them into the templated JSON,
preserving strict JSON format without comments:

| Option | Type | Purpose / example | Product semantics |
|---|---|---|---|
| `service.httpPort` | Integer | HTTP listener port; `0` to disable | Range and fallback behavior `VERIFY` |
| `service.httpsPort` | Integer | HTTPS listener port; `0` to disable | Range and fallback behavior `VERIFY` |
| `service.HANDLE_409` | Boolean | Whether to convert 404 to 409 (conflict) for certain requests | Exact conditions `VERIFY` |
| `service.sslConfig.enabled` | Boolean | Enables HTTPS listener and certificate validation | Affects both ports simultaneously |
| `service.sslConfig.key` | String | Private-key path (relative or absolute) | Format and permissions `VERIFY` |
| `service.sslConfig.cert` | String | Certificate path (relative or absolute) | Format and chain handling `VERIFY` |
| `service.responseTimeout` | Integer | HTTP response timeout in milliseconds | Default and limits `VERIFY` |
| `service.maxConnections` | Integer | Maximum concurrent connections | Default and performance tuning `VERIFY` |
| `logging.level` | String | Root logger level (`DEBUG`, `INFO`, `WARN`, `ERROR`) | Default and runtime changes `VERIFY` |

| Native option group | Options currently represented | Helm pass-through and remaining gaps |
|---|---|---|
| `service` | HTTP/HTTPS ports, `HANDLE_409`, SSL enablement, key path, certificate path | Ports and `handle409` are templated from `services.isvart`; SSL enablement and certificate paths are fixed in the JSON. No broader adapter-runtime option model is exposed. |

The table below enumerates every property in the current
[`default.json`](../smarterkit/config/art/default.json). These are current
chart settings, not the complete ISVART product schema or vendor defaults.

| Native path | Type | Current value or source | Helm wiring | Purpose / vendor constraints |
|---|---|---|---|---|
| `service.httpsPort` | Integer | `.Values.services.isvart.ports.https` | Environment value | HTTPS listener port; range `VERIFY` |
| `service.httpPort` | Integer | `.Values.services.isvart.ports.http` | Environment value | HTTP listener port; range `VERIFY` |
| `service.HANDLE_409` | Boolean | `.Values.services.isvart.handle409` | Environment value | Controls HTTP 409 handling; product semantics `VERIFY` |
| `service.sslConfig.enabled` | Boolean | `true` | Fixed in JSON | Enables SSL configuration |
| `service.sslConfig.key` | String | `../config/isvart.key` | Fixed in JSON | Relative private-key path |
| `service.sslConfig.cert` | String | `../config/isvart.crt` | Fixed in JSON | Relative certificate path |

### IBM MQ

The chart packages `config/mq/*` and mounts MQSC, `isvgqm.ini`, and
`mqwebuser.xml`. The MQSC currently derives `SSLFIPS` from the chart-level
FIPS value; most queue, channel, authentication, and authorization settings
are fixed in the packaged files. Future YAML values must render these native
files and be checked against the pinned MQ 10.0.0 documentation.

| Native surface | Options currently represented | Helm pass-through and remaining gaps |
|---|---|---|
| MQSC | Local/shared queue definitions, dead-letter queue, client/admin channels, connection authentication, channel authentication rules, application authorization records, FIPS setting; custom listener definitions are commented out | `SSLFIPS` is templated from `.Values.fips`. Queue/channel/security choices and the TLS cipher specification are file-defined. |
| `isvgqm.ini` | FASTPATH binding, log and buffer tuning, secure communications with TLS 1.3 | Packaged without an environment values interface. Comment syntax remains unverified, so the file is intentionally unannotated. |
| `mqwebuser.xml` | MQ web-user/security configuration | Packaged in native XML without environment-specific values. |

#### MQSC fields present in the chart

The following inventory covers the active object-definition options in the
local and shared MQSC scripts. It records file values, not MQ defaults; the
pinned-image interpretation must be verified against IBM MQ 10.0.0.

| Native option/path | Current value or objects | Helm wiring | Purpose / constraint status |
|---|---|---|---|
| `STOP LISTENER` / `IGNSTATE` | Stops `SYSTEM.DEFAULT.LISTENER.TCP`; `YES` | Fixed in both MQSC files | Stops the image default listener before project definitions |
| `DEFINE QLOCAL` / `DEFPSIST` | `YES` for most queues; `NO` for `itim_policy_simulation`, `isvg_risk_input`, `isvg_risk_output`, and `isvg_risk_violations` | Fixed in MQSC | Message persistence setting |
| `DEFINE QLOCAL` / `MAXDEPTH` | `999999999` | Fixed in MQSC | Maximum queue depth |
| `DEFINE QLOCAL` / `MAXMSGL` | `104857600` | Fixed in MQSC | Maximum message size |
| `DEFINE QLOCAL` / `MSGDLVSQ` | `PRIORITY` on local-manager queues | Fixed in local MQSC | Queue delivery sequence |
| `DEFINE QLOCAL` / `REPLACE` | `REPLACE` | Fixed in both MQSC files | Replaces the named queue definition |
| Local `QLOCAL` names | `itim_ms`, `itim_rs`, `itim_wf`, `ivig_events`, `itim_adhocSync`, `itim_rs_pending`, `itim_ps`, `itim_import_export`, `DEV.DEAD.LETTER.QUEUE`, `itim_certmgr` | Fixed in local MQSC | Queue objects for the local manager |
| Shared `QLOCAL` names | `itim_wf_shared`, `itim_certmgr_shared`, `itim_certmgrremediation_shared`, `itim_policy`, `itim_policy_simulation`, `isvg_risk_input`, `isvg_risk_output`, `isvg_risk_violations`, `DEV.DEAD.LETTER.QUEUE` | Fixed in shared MQSC | Queue objects for the shared manager |
| `ALTER QMGR` / `DEADQ` | `DEV.DEAD.LETTER.QUEUE` | Fixed in both MQSC files | Selects the dead-letter queue |
| `DEFINE AUTHINFO` / `AUTHTYPE` | `IDPWOS` | Fixed in both MQSC files | Connection-authentication mechanism |
| `DEFINE AUTHINFO` / `CHCKCLNT` | `REQDADM` | Fixed in both MQSC files | Client-authentication check policy |
| `DEFINE AUTHINFO` / `CHCKLOCL` | `OPTIONAL` | Fixed in both MQSC files | Local-connection authentication policy |
| `DEFINE AUTHINFO` / `ADOPTCTX` | `YES` | Fixed in both MQSC files | Adopts authenticated identity as context |
| `DEFINE AUTHINFO` / `REPLACE` | `REPLACE` | Fixed in both MQSC files | Replaces the authentication information object |
| `ALTER QMGR` / `CONNAUTH` | `DEV.AUTHINFO` | Fixed in both MQSC files | Associates the connection-authentication object |
| `REFRESH SECURITY` | `TYPE(CONNAUTH)` | Fixed in both MQSC files | Refreshes connection-authentication security state |
| `DEFINE CHANNEL` / `CHLTYPE` | `SVRCONN` | Fixed in both MQSC files | Defines server-connection channels |
| Application channel / `MCAUSER` | `app` | Fixed in both MQSC files | Application channel execution identity |
| Application channel / `SSLCIPH` | `ANY_TLS12_OR_HIGHER` | Fixed in both MQSC files | TLS cipher specification; support with MQ `10.0.0.0` `VERIFY` |
| Application channel / `SSLCAUTH` | `OPTIONAL` | Fixed in both MQSC files | Client-certificate requirement mode |
| `ALTER QMGR` / `SSLFIPS` | `YES` or `NO` from `.Values.fips` | Environment value | Enables/disables MQ FIPS mode |
| `SET CHLAUTH` / `TYPE`, `ADDRESS`, `USERSRC` | Back-stop address map blocks unknown clients; application channel uses `USERSRC(CHANNEL)` | Fixed in both MQSC files | Channel authentication mapping; order and semantics `VERIFY` |
| `SET CHLAUTH` / `CHCKCLNT` | `ASQMGR` for application-channel address mapping | Fixed in both MQSC files | Per-channel client-authentication policy |
| `SET CHLAUTH` / `USERLIST` | `nobody` on the admin-channel block-user rule | Fixed in both MQSC files | Blocks the listed user |
| `SET CHLAUTH` / `CLNTUSER`, `USERSRC`, `MCAUSER` | Maps client `admin` to channel user `mqm` | Fixed in both MQSC files | Admin identity mapping; role and security behavior `VERIFY` |
| `SET CHLAUTH` / `DESCR`, `ACTION` | Human-readable descriptions; `ACTION(REPLACE)` | Fixed in both MQSC files | Documents and replaces channel-authentication rules |
| `SET AUTHREC` / `PRINCIPAL`, `OBJTYPE`, `AUTHADD` | Principal `app`; manager `CONNECT,INQ`; queues `BROWSE,GET,INQ,PUT`; topics `PUB,SUB` | Fixed in both MQSC files | Grants application permissions on each listed object |
| Custom `DEFINE/START LISTENER` | Commented out; port `1414` if enabled | Not active | Optional listener example; not a current runtime setting |

#### MQ initialization and web-console settings

| Native path | Type | Current value | Helm wiring | Purpose / constraint status |
|---|---|---|---|---|
| `isvgqm.ini.Channels.MQIBindType` | String | `FASTPATH` | Fixed in file | MQ binding mode |
| `isvgqm.ini.Log.LogPrimaryFiles` | Integer | `64` | Fixed in file | Primary log file count |
| `isvgqm.ini.Log.LogBufferPages` | Integer | `4096` | Fixed in file | Log buffer pages |
| `isvgqm.ini.TuningParameters.DefaultPQBufferSize` | Integer | `100485760` | Fixed in file | Default persistent-queue buffer size |
| `isvgqm.ini.TuningParameters.DefaultQBufferSize` | Integer | `100485760` | Fixed in file | Default queue buffer size |
| `isvgqm.ini.TCP.SecureCommsOnly` | String/Boolean-like | `YES` | Fixed in file | Restricts TCP communications to secure channels |
| `isvgqm.ini.SSL.AllowTLSV13` | String/Boolean-like | `YES` | Fixed in file | Enables TLS 1.3; runtime negotiation `VERIFY` |
| `mqwebuser.xml.featureManager.feature` | Repeated string | `appSecurity-2.0`, `basicAuthenticationMQ-1.0` | Fixed in XML | Enables console authentication/security features |
| `mqwebuser.xml.enterpriseApplication.application-bnd.security-role` | XML role bindings | Console and REST roles mapped to `MQWebUI` / `MQWebMessaging` | Fixed in XML | Grants MQ web roles to configured groups |
| `mqwebuser.xml.basicRegistry.user` | XML users | `admin`, `app`; passwords reference `MQ_ADMIN_PASSWORD` / `MQ_APP_PASSWORD` | Environment variables | Credentials for console authentication; the file comments warn that the app account has an implicit default if its variable is absent |
| `mqwebuser.xml.basicRegistry.group` | XML groups | `MQWebUI` contains `admin`; `MQWebMessaging` contains `app` | Fixed in XML | Associates users with MQ console groups |
| `mqwebuser.xml.variable.httpHost` | String | `*` | Fixed in XML | HTTP host binding |
| `mqwebuser.xml.variable.managementMode` | String | `externallyprovisioned` | Fixed in XML | Console management mode |
| `mqwebuser.xml.variable.mqConsoleRemoteSupportEnabled` | Boolean-like string | `false` | Fixed in XML | Remote support toggle |
| `mqwebuser.xml.variable.mqConsoleEnableUnsafeInline` | Boolean-like string | `true` | Fixed in XML | Enables unsafe inline console behavior; necessity `VERIFY` |
| `mqwebuser.xml.jndiEntry` | Environment-backed values | Default CCDT hostname and port from `MQ_CONSOLE_DEFAULT_CCDT_HOSTNAME` / `MQ_CONSOLE_DEFAULT_CCDT_PORT` | Environment variables | Console default CCDT connection settings |
| `mqwebuser.xml.include` | XML path | `tls.xml` | Fixed in XML | Includes TLS configuration |
| `mqwebuser.xml.variable.httpsPort` | Integer-like string | `.Values.services.mqlocal.ports.console` | Environment value | Console HTTPS port |

### PostgreSQL and Aurora

The internal PostgreSQL configuration is demo-only. Its packaged
`postgres.conf` and `pg_hba.conf` are native files and are not an Aurora
configuration interface. A future wrapper must keep its values under the
demo-only component and must not imply that changing chart values configures
production Aurora.

| Native surface | Options currently represented | Helm pass-through |
|---|---|---|
| `postgres.conf` | Listener address and connection limit; TLS enablement and certificate/key paths; shared buffers, prepared transactions, shared-memory type; WAL sizing, archiving, sender count and hot standby; log/time zone, date style, locale and text-search defaults | File-only; chart values do not expose these PostgreSQL settings. |
| `pg_hba.conf` | Local/loopback and replication access rules, plus a TLS host rule using SCRAM-SHA-256 | File-only; rules apply only to the local demo database. |

The following tables enumerate active configuration entries in the current
demo files. They are not a complete PostgreSQL parameter schema, and none of
these settings configures external Aurora.

| `postgres.conf` parameter | Type | Current value | Helm wiring | Purpose / constraints |
|---|---|---|---|---|
| `listen_addresses` | String/list | `*` | File-only | Listens on all interfaces; restart required |
| `max_connections` | Integer | `100` | File-only | Connection limit; restart required |
| `ssl` | Boolean | `on` | File-only | Enables TLS for PostgreSQL connections |
| `ssl_cert_file` | Path | `/tmp/isvgimdb/pgsql.crt` | File-only | Server certificate |
| `ssl_key_file` | Path | `/tmp/isvgimdb/pgsql.key` | File-only | Server private key |
| `shared_buffers` | Memory size | `128MB` | File-only | Shared buffer allocation; restart required |
| `max_prepared_transactions` | Integer | `100` | File-only | Prepared transaction capacity; restart required |
| `dynamic_shared_memory_type` | Enum/string | `posix` | File-only | Dynamic shared memory implementation; restart required |
| `max_wal_size` | Memory size | `1GB` | File-only | WAL size checkpoint threshold |
| `min_wal_size` | Memory size | `80MB` | File-only | Minimum WAL disk target |
| `archive_mode` | Enum | `off` | File-only | WAL archiving mode |
| `max_wal_senders` | Integer | `5` | File-only | Maximum WAL sender processes |
| `hot_standby` | Boolean | `on` | File-only | Allows queries during recovery |
| `log_timezone` | String | `:America/Los_Angeles` | File-only | Log timestamp zone; preserve the literal pending validation |
| `datestyle` | String | `iso, mdy` | File-only | Date input/output style |
| `timezone` | String | `:America/Los_Angeles` | File-only | Server time zone; preserve the literal pending validation |
| `lc_messages` | Locale | `en_US.utf8` | File-only | System-message locale |
| `lc_monetary` | Locale | `en_US.utf8` | File-only | Monetary formatting locale |
| `lc_numeric` | Locale | `en_US.utf8` | File-only | Numeric formatting locale |
| `lc_time` | Locale | `en_US.utf8` | File-only | Date/time formatting locale |
| `default_text_search_config` | Configuration name | `pg_catalog.english` | File-only | Default text-search configuration |

| `pg_hba.conf` rule | Current access | Helm wiring | Scope / caution |
|---|---|---|---|
| `local all all trust` | Local socket access without password | File-only | Demo-only; do not reuse as a production policy |
| `host all all 127.0.0.1/32 trust` | IPv4 loopback access without password | File-only | Demo-only |
| `host all all ::1/128 trust` | IPv6 loopback access without password | File-only | Demo-only |
| `local replication all trust` | Local-socket replication without password | File-only | Demo-only |
| `host replication all all trust` | Network replication from any address without password | File-only | Broad rule; demo-only and must not be copied to production |
| `host replication all ::1/128 trust` | IPv6 loopback replication without password | File-only | Demo-only |
| `hostssl all all all scram-sha-256` | TLS-only host connections authenticated with SCRAM-SHA-256 | File-only | Applies only to this local demo database |

For Aurora, environment values continue to configure the IVIG-side database
connection. Database engine settings, parameter groups, networking, and
certificates remain in the separate AWS infrastructure repository. The exact
Aurora engine and JDBC/product compatibility are environment-specific and
remain `VERIFY`.

### Analytics / Risk Engine

The README previously marked analytics configuration out of scope. The
project scope now includes it, but current analytics files are not wired into
Helm resources. `mainJob.properties` references the infrastructure,
application, and relationship property files for Spark driver/executor pods;
the chart has no current pass-through path for those properties or the
`ivigrisk` ConfigMap. The deployed job lifecycle and version-matched option
specification remain `VERIFY`.

The existing property files contain 188 active property entries, so the
inventory is grouped by source and category rather than duplicating every
sample value. The files remain the source of truth; these are current
file-defined settings, not product defaults or an authoritative Risk Engine
schema.

| Property source | Entries | Categories and representative settings | Helm wiring / status |
|---|---:|---|---|
| `infrastructureConfig.properties` | 46 | 16 index mappings; 12 table names; 11 MQ endpoint/queue settings; 6 database settings; 1 state-clean setting. Examples include `policy.index.name`, `db.sslEnabled`, `mq.hostname`, and `mq.dataSourceQueueName`. | File-only; sample DB settings include `db.sslEnabled=false`; deployed job and overrides `VERIFY` |
| `applicationConfig.properties` | 92 | Streaming query groups: `policyquery` 11, `eventsdbsyncquery` 5, `entitysyncquery` 8, `dataquery` 12, `aggregationquery` 8, and `tenantquery` 6 entries; 42 additional shared engine, indexing, state-store, archival, and batch-job settings. | File-only; query behavior and supported property values `VERIFY` |
| `mainJob.properties` | 50 | Spark settings for driver/executor resources, environment and Secret references, pod templates, PVC mounts, metrics, network cryptography, and SQL task behavior. | File-only; credentials are referenced through `riskcreds`; lifecycle `VERIFY` |
| `relationshipMetadata.properties` | 0 | Empty placeholder for relationship metadata | No active properties |

These counts are derived from active `key=value` lines in the current files.
The schema and Avro/JSON data files under `config/analytics/store/schema`
remain separate data-contract artifacts, not runtime property settings.

## Source references and open verification

| Product | Versioned source | Remaining evidence |
|---|---|---|
| IVD/SDS | [Verify Directory 11.0.0 YAML specification](https://www.ibm.com/docs/en/verify-directory/11.0.0?topic=configuration-yaml-specification); extracted [server](../ibm_references/verify-directory-server/verify-directory-server.html), [proxy](../ibm_references/verify-directory-proxy/verify-directory-proxy.html), [seed](../ibm_references/verify-directory-seed/verify-directory-seed.html), [Virtual Directory](../ibm_references/verify-directory-virtualdir/verify-directory-virtualdir.html), and [Web Administration Tool](../ibm_references/verify-directory-webadmin/verify-directory-webadmin.html) references | Verify 11.0.0 schema compatibility with pinned `11.0.0.1` images and validate the required license values in packaged configurations |
| Liberty | [Open Liberty 26.0.0.6 server configuration overview](https://openliberty.io/docs/26.0.0.6/reference/config/server-configuration-overview.html); [IBM SSL configuration](https://www.ibm.com/docs/en/was-liberty/base?topic=configuration-ssl) | Match the full IBM feature-specific XML schema to Liberty `26.0.0.6` and verify the deployed image digest |
| IBM MQ | [IBM MQ 10.0 documentation](https://www.ibm.com/docs/en/ibm-mq/10.0.x) | Link exact MQSC, INI, and web-user option references and validate against image `10.0.0.0` |
| Internal PostgreSQL | [PostgreSQL 15 server configuration](https://www.postgresql.org/docs/15/runtime-config.html) | Verify option coverage and behavior against image `15.18-bookworm` |
| Aurora PostgreSQL | [Aurora PostgreSQL security and TLS](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/AuroraPostgreSQL.Security.html) | Select and verify a product-compatible engine version in the infrastructure repository |
| IVIG installer, ISVDI, ISVART, analytics | Current files are linked in the product inventory above | Obtain authoritative version-matched schemas/specifications; mark unknown option semantics `VERIFY` |

This catalog must be expanded to an option-by-option inventory before a
product's wrapper is marked complete. Unwired documented options must have
matching entries in [TODO.md](../TODO.md), and no reference-only YAML example
may be mistaken for active configuration.

The Liberty guide now provides exhaustive, versioned parameter inventories
for every `httpEndpoint` and `httpOptions` attribute, the endpoint child
elements, TCP options, HTTP access logging, and the documented SSL/TLS
configuration elements in the Liberty 26.0.0.6 references. These inventories
include types, defaults/constraints, purpose, source, and current wiring
status. Other Liberty elements and the other products' schemas remain open.
