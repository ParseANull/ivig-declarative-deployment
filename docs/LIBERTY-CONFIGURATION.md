# WebSphere Liberty Configuration with Helm Values

This guide explains the chart's current Liberty settings and the planned
typed-YAML-to-XML approach. The proposed `liberty` values are reference-only;
the chart does not currently render them.

## What the chart configures today

The chart has two different configuration paths that must not be confused:

- `.Values.server` and `.Values.oidc` are rendered into the IVIG installer
  `config.yaml` by `smarterkit/templates/020-config-isvgimconfig.yaml`.
  `.Values.server` is not Liberty's `server.xml`.
- Selected `services.isvgim.config` and port values become environment
  variables in `smarterkit/templates/300-statefulset-isvgim.yaml`. Current
  Liberty-related variables include LTPA timeout, log size/count, console log
  level, HTTPS port, hostname verification, conditional local-host trust, and
  transaction timeout.

The image supplies the base Liberty server configuration. The chart currently
has no typed `.Values.liberty` model, generated XML ConfigMap, or Liberty
`configDropins/overrides` mount.

## Intended typed YAML interface

We keep the base XML supplied by IBM and add environment-specific settings as
a separate XML override. The example below illustrates the intended shape; it
is not an active Helm value and is not consumed by the chart:

```yaml
liberty:
  server:
    httpEndpoint:
      id: defaultHttpEndpoint # We use a readable example identifier.
      httpsPort: 9443         # We illustrate the current chart's HTTPS port.
```

The planned renderer wraps the nested elements in Liberty's required `server`
root and maps `httpEndpoint` fields to XML attributes:

```xml
<server>
  <httpEndpoint id="defaultHttpEndpoint" httpsPort="9443" />
</server>
```

For every documented parameter, we record its purpose, data type, documented
default (or state that none is established), accepted values or constraints,
applicable Liberty version and source, current Helm wiring status, and an
example where it helps explain usage. We do not infer product defaults from
example values.

The following inventory covers every attribute of the `httpEndpoint` element
listed in the [Open Liberty 26.0.0.6 HTTP Endpoint reference](https://openliberty.io/docs/26.0.0.6/reference/config/httpEndpoint.html).
Defaults and constraints below come from that versioned reference; IBM-specific
extensions still require separate verification.

| Parameter | Type and purpose | Documented default | Accepted values / constraints | Current Helm wiring |
|---|---|---|---|---|
| `httpEndpoint.accessLoggingRef` | String reference selecting an `httpAccessLogging` configuration | Not listed | Must reference a configured HTTP access-logging element | Not exposed; `.Values.liberty` is not consumed |
| `httpEndpoint.compressionRef` | String reference selecting compression settings | `defaultCompression` | Must reference a `compression` child within `httpEndpoint` | Not exposed |
| `httpEndpoint.enabled` | Boolean that activates or disables the endpoint | `true` | `true` or `false` | Not exposed |
| `httpEndpoint.headersRef` | String reference selecting endpoint header settings | `defaultHeaders` | Must reference a `headers` child within `httpEndpoint` | Not exposed |
| `httpEndpoint.host` | String identifying the bind host/address | `localhost` | Hostname, DNS name, IP address, or `*` for all interfaces | Not exposed |
| `httpEndpoint.httpOptionsRef` | String reference selecting HTTP protocol options | `defaultHttpOptions` | Must reference a top-level `httpOptions` element | Not exposed |
| `httpEndpoint.httpPort` | Integer HTTP listener port | Not listed | `-1` through `65535`; `-1` disables the HTTP port | Not exposed |
| `httpEndpoint.httpsPort` | Integer HTTPS listener port | Not listed | `-1` through `65535`; `-1` disables the HTTPS port | Not rendered as XML. The separate `services.isvgim.ports.https` value is passed as `LIBERTY_HTTPS_PORT` |
| `httpEndpoint.id` | String uniquely identifying this configuration element | Not listed | Must be unique in the Liberty configuration | Not exposed |
| `httpEndpoint.onError` | Action when endpoint startup encounters a configuration failure | `WARN` | `FAIL`, `IGNORE`, or `WARN` | Not exposed |
| `httpEndpoint.protocolVersion` | String selecting HTTP protocol handling for endpoint ports | Not listed | With Servlet 4.0, `http/1.1` disables HTTP/2; with Servlet 3.1, `http/2` enables HTTP/2 | Not exposed; feature compatibility is unverified |
| `httpEndpoint.remoteIpRef` | String reference selecting remote-IP handling | `defaultRemoteIp` | Must reference a `remoteIp` child within `httpEndpoint` | Not exposed |
| `httpEndpoint.samesiteRef` | String reference selecting SameSite cookie settings | `defaultSameSite` | Must reference a `samesite` child within `httpEndpoint` | Not exposed |
| `httpEndpoint.sslOptionsRef` | String reference selecting SSL protocol settings | Not listed | Must reference a top-level `sslOptions` element | Not exposed |
| `httpEndpoint.tcpOptionsRef` | String reference selecting TCP protocol settings | `defaultTCPOptions` | Must reference a top-level `tcpOptions` element | Not exposed |

## HTTP protocol options

The [Open Liberty 26.0.0.6 HTTP Options reference](https://openliberty.io/docs/26.0.0.6/reference/config/httpOptions.html)
lists the following `httpOptions` attributes. This is the complete attribute
set on that reference page; the chart does not currently render this element.

| Parameter | Type and purpose | Documented default | Accepted values / constraints | Current Helm wiring |
|---|---|---|---|---|
| `httpOptions.AutoDecompression` | Boolean controlling decompression of incoming request bodies | `true` | `true` or `false` | Not exposed |
| `httpOptions.DoNotAllowDuplicateSetCookies` | String controlling duplicate same-name `Set-Cookie` headers | `false` | No further value constraint listed | Not exposed |
| `httpOptions.MessageSizeLimit` | Long limit for an incoming message size | `-1` | No further range listed | Not exposed |
| `httpOptions.NoCacheCookiesControl` | Boolean controlling cache headers when a response sets cookies | `true` | `true` or `false` | Not exposed |
| `httpOptions.ThrowIOEForInboundConnections` | Boolean controlling I/O exceptions for closed in-use connections | Servlet-feature-dependent | Defaults to `false` before Servlet 4.0 and `true` with Servlet 4.0 | Not exposed; effective default depends on the enabled feature |
| `httpOptions.connectionWindowSize` | Integer HTTP/2 connection flow-control window in octets | `65535` | `65535` through `2147483647` | Not exposed |
| `httpOptions.decompressionRatioLimit` | Integer maximum decompressed-to-compressed body ratio | `200` | Minimum `1` | Not exposed |
| `httpOptions.decompressionTolerance` | Integer number of above-limit decompression cycles tolerated | `3` | Minimum `0` | Not exposed |
| `httpOptions.http2ConnectionIdleTimeout` | Duration between HTTP/2 socket I/O operations | `0` (no timeout) | `0` or a positive duration with second precision | Not exposed |
| `httpOptions.id` | String uniquely identifying the options element | Not listed | Must be unique in the Liberty configuration | Not exposed |
| `httpOptions.ignoreWriteAfterCommit` | Boolean ignoring writes after a message is committed | `false` | `true` or `false` | Not exposed |
| `httpOptions.incomingBodyBufferSize` | Integer size of each incoming-body read buffer | `32768` | `1024` through `1048576` | Not exposed |
| `httpOptions.keepAliveEnabled` | Boolean enabling persistent HTTP connections | `true` | `true` or `false` | Not exposed |
| `httpOptions.limitFieldSize` | Integer maximum size for HTTP fields such as URLs and headers | `32768` | `50` through `2147483647` | Not exposed |
| `httpOptions.limitNumHeaders` | Integer maximum number of incoming headers | `500` | `50` through `500` | Not exposed |
| `httpOptions.limitWindowUpdateFrames` | Boolean controlling HTTP/2 window-update frame timing | `false` | `true` or `false` | Not exposed |
| `httpOptions.maxConcurrentStreams` | Integer maximum concurrently active HTTP/2 streams per connection | `100` | No additional range listed | Not exposed |
| `httpOptions.maxFrameSize` | Integer maximum HTTP/2 frame payload size in bytes | `57344` | `16384` through `16777215` | Not exposed |
| `httpOptions.maxHeaderBlockSize` | Long maximum HTTP/2 stream header-block size in bytes | `512000` | Minimum `0`; `0` disables the check | Not exposed |
| `httpOptions.maxKeepAliveRequests` | Integer maximum persistent requests per connection | `-1` | Minimum `-1`; `-1` means unlimited | Not exposed |
| `httpOptions.maxResetFrames` | Integer maximum reset frames allowed per connection window | `100` | Minimum `0`; `0` disables the check | Not exposed |
| `httpOptions.maxStreamsRefused` | Integer maximum refused streams before closing a connection | `100` | Minimum `0`; `0` disables the check | Not exposed |
| `httpOptions.persistTimeout` | Duration a persistent connection may remain idle between requests | `30s` | Duration with second precision | Not exposed |
| `httpOptions.readTimeout` | Duration allowed for a socket read after the first read | `60s` | Duration with second precision | Not exposed |
| `httpOptions.removeServerHeader` | Boolean removing server implementation details from response headers | `false` | `true` or `false` | Not exposed |
| `httpOptions.resetFramesWindow` | Duration window for counting reset frames on a connection | `30s` | Duration with millisecond precision; `0` gives an unlimited window | Not exposed |
| `httpOptions.settingsInitialWindowSize` | Integer HTTP/2 stream flow-control window in octets | `65535` | `1` through `2147483647` | Not exposed |
| `httpOptions.writeTimeout` | Duration allowed to transmit each response-data portion | `60s` | Duration with second precision | Not exposed |

## Endpoint child elements and related options

The version-matched references describe several settings as children of
`httpEndpoint`, not as sibling server-level elements. The endpoint table above
uses the native field names below; preserve this parent/child relationship in
any future typed YAML model and XML renderer.

### Compression

The [compression reference](https://openliberty.io/docs/26.0.0.6/reference/config/compression.html)
defines this element within `httpEndpoint`.

| Parameter | Type and purpose | Documented default | Accepted values / constraints | Current Helm wiring |
|---|---|---|---|---|
| `httpEndpoint.compression.id` | String uniquely identifying this child configuration | Not listed | Must be unique in the Liberty configuration | Not exposed |
| `httpEndpoint.compression.serverPreferredAlgorithm` | String selecting the server compression algorithm | `none` | `deflate`, `gzip`, `x-gzip`, `zlib`, or `identity` | Not exposed |
| `httpEndpoint.compression.types` | Repeated child value selecting compressible content types | `text/*` | Maximum 5000 occurrences; prefix `+` to add or `-` to exclude; wildcard is supported only as a subtype | Not exposed |

### Response headers

The [headers reference](https://openliberty.io/docs/26.0.0.6/reference/config/headers.html)
defines response-header behavior within `httpEndpoint`. Header names cannot be
empty, and the same header cannot be assigned conflicting operations.

| Parameter | Type and purpose | Documented default | Accepted values / constraints | Current Helm wiring |
|---|---|---|---|---|
| `httpEndpoint.headers.id` | String uniquely identifying this child configuration | Not listed | Must be unique in the Liberty configuration | Not exposed |
| `httpEndpoint.headers.add` | String adding a header name and optional colon-delimited value | Not listed | Header cannot also appear in `remove`, `set`, or `setIfMissing` | Not exposed |
| `httpEndpoint.headers.remove` | String removing a response header | Not listed | Header cannot also appear in `add`, `set`, or `setIfMissing`; no value expected | Not exposed |
| `httpEndpoint.headers.set` | String setting a header and optional colon-delimited value | Not listed | A header cannot be empty, repeated, or configured by another operation | Not exposed |
| `httpEndpoint.headers.setIfMissing` | String setting a header only when absent | Not listed | A header cannot be empty, repeated, or configured by `add`, `remove`, or `set` | Not exposed |

### Remote client address handling

The [remote IP reference](https://openliberty.io/docs/26.0.0.6/reference/config/remoteIp.html)
defines this child element for processing `Forwarded` and
`X-Forwarded-*` request headers. Forwarded values must only be trusted from
proxies that the deployment controls.

| Parameter | Type and purpose | Documented default | Accepted values / constraints | Current Helm wiring |
|---|---|---|---|---|
| `httpEndpoint.remoteIp.id` | String uniquely identifying this child configuration | Not listed | Must be unique in the Liberty configuration | Not exposed |
| `httpEndpoint.remoteIp.proxies` | String regular expression identifying trusted proxies | <code>10\.\d{1,3}\.\d{1,3}\.\d{1,3}&#124;192\.168\.\d{1,3}\.\d{1,3}&#124;169\.254\.\d{1,3}\.\d{1,3}&#124;127\.\d{1,3}\.\d{1,3}\.\d{1,3}&#124;172\.1[6-9]{1}\.\d{1,3}\.\d{1,3}&#124;172\.2[0-9]{1}\.\d{1,3}\.\d{1,3}&#124;172\.3[0-1]{1}\.\d{1,3}\.\d{1,3}&#124;0:0:0:0:0:0:0:1&#124;::1</code> | Regular expression; defaults cover private/link-local/loopback IPv4 ranges and loopback IPv6 | Not exposed |
| `httpEndpoint.remoteIp.useRemoteIpInAccessLog` | Boolean logging verified forwarded client information | `false` | `true` or `false`; forwarded data is used only after HTTP Channel verification | Not exposed |

### SameSite cookie settings

The [SameSite reference](https://openliberty.io/docs/26.0.0.6/reference/config/samesite.html)
defines this child element within `httpEndpoint`. Cookie names and wildcard
patterns must not overlap between the `lax`, `none`, and `strict` lists.

| Parameter | Type and purpose | Documented default | Accepted values / constraints | Current Helm wiring |
|---|---|---|---|---|
| `httpEndpoint.samesite.id` | String uniquely identifying this child configuration | Not listed | Must be unique in the Liberty configuration | Not exposed |
| `httpEndpoint.samesite.lax` | String listing cookies assigned SameSite `Lax` when unset | Not listed | Cookie names/prefix patterns; standalone `*` is supported; must not overlap `none` or `strict` | Not exposed |
| `httpEndpoint.samesite.none` | String listing cookies assigned SameSite `None` when unset | Not listed | Cookie names/prefix patterns; standalone `*` is supported; must not overlap `lax` or `strict`; affected cookies are also marked `Secure` | Not exposed |
| `httpEndpoint.samesite.partitioned` | Boolean partitioning SameSite=None cookies | `false` | `true` or `false` | Not exposed |
| `httpEndpoint.samesite.strict` | String listing cookies assigned SameSite `Strict` when unset | Not listed | Cookie names/prefix patterns; standalone `*` is supported; must not overlap `lax` or `none` | Not exposed |

### TCP options

The [TCP Options reference](https://openliberty.io/docs/26.0.0.6/reference/config/tcpOptions.html)
documents the referenced `tcpOptions` configuration. The
`soLinger` reference table gives a maximum of `65535`, while its description
mentions a delay up to `65536`; treat that upper-bound discrepancy as `VERIFY`.

| Parameter | Type and purpose | Documented default | Accepted values / constraints | Current Helm wiring |
|---|---|---|---|---|
| `tcpOptions.acceptThread` | Boolean giving listening ports a dedicated accept thread | `false` | `true` or `false` | Not exposed |
| `tcpOptions.addressExcludeList` | String denying inbound IPv4/IPv6 addresses | Not listed | Comma-separated addresses or numeric/wildcard address patterns | Not exposed |
| `tcpOptions.addressIncludeList` | String allowing inbound IPv4/IPv6 addresses | Not listed | Comma-separated addresses or numeric/wildcard address patterns | Not exposed |
| `tcpOptions.hostNameExcludeList` | String denying inbound hostnames | Not listed | Comma-separated, case-insensitive names; wildcard may only prefix a hostname | Not exposed |
| `tcpOptions.hostNameIncludeList` | String allowing inbound hostnames | Not listed | Comma-separated, case-insensitive names; wildcard may only prefix a hostname | Not exposed |
| `tcpOptions.id` | String uniquely identifying the options element | Not listed | Must be unique in the Liberty configuration | Not exposed |
| `tcpOptions.inactivityTimeout` | Duration before an inactive socket operation times out | `60s` | Duration with millisecond precision; protocol-specific timeouts override it | Not exposed |
| `tcpOptions.maxOpenConnections` | Integer maximum open connections on this endpoint | `128000` | No additional range listed | Not exposed |
| `tcpOptions.portOpenRetries` | Integer retries to open a TCP port at startup | `0` | `0` through `100000`; one-second delay between retries | Not exposed |
| `tcpOptions.soLinger` | Integer socket-close delay while data is transmitting | `-1` | Table range `-1` through `65535`; `-1` disables the setting; maximum discrepancy noted above | Not exposed |
| `tcpOptions.soReuseAddr` | Boolean enabling immediate port rebind without an active listener | `true` | `true` or `false` | Not exposed |
| `tcpOptions.waitToAccept` | Boolean delaying inbound accepts until server startup completes | `false` | `true` also enables `acceptThread` | Not exposed |

### HTTP access logging

The [HTTP Access Logging reference](https://openliberty.io/docs/26.0.0.6/reference/config/httpAccessLogging.html)
documents `httpAccessLogging`. Access logging only takes effect when the
associated access-logging configuration is defined and referenced.

| Parameter | Type and purpose | Documented default | Accepted values / constraints | Current Helm wiring |
|---|---|---|---|---|
| `httpAccessLogging.enabled` | Boolean enabling access logging | `true` | Requires an access-logging configuration element | Not exposed |
| `httpAccessLogging.filePath` | Path to the HTTP access log | `${server.output.dir}/logs/http_access.log` | Standard Liberty variable substitutions are supported | Not exposed |
| `httpAccessLogging.id` | String uniquely identifying the configuration | Not listed | Must be unique in the Liberty configuration | Not exposed |
| `httpAccessLogging.logFormat` | String defining the access-log record format | `%h %u %{t}W "%r" %s %b` | Format string; fields depend on Liberty access-log tokens | Not exposed |
| `httpAccessLogging.maxFileSize` | Integer size limit in MiB before rollover | `20` | Minimum `0`; `0` means no size limit | Not exposed |
| `httpAccessLogging.maxFiles` | Integer maximum retained log files | `2` | Minimum `0`; `0` means no file-count limit | Not exposed |
| `httpAccessLogging.rolloverInterval` | Duration between time-based rollovers | `-1`; if `rolloverStartTime` is set, default is `1d` | Positive duration; documented units include days, hours, and minutes; if neither rollover field is set, time-based rollover is disabled | Not exposed |
| `httpAccessLogging.rolloverStartTime` | String time of day when time-based rollover begins | Not listed; `00:00` when an interval is specified | 24-hour `HH:MM`; zero padding required | Not exposed |

## SSL and TLS configuration elements

The versioned [SSL reference](https://openliberty.io/docs/26.0.0.6/reference/config/ssl.html)
and [SSL Options reference](https://openliberty.io/docs/26.0.0.6/reference/config/sslOptions.html)
document the standard SSL repertoire, transport options, keystores, truststores,
key entries, and outbound-connection mappings. The following tables paraphrase
those references; none of these XML elements is currently rendered by Helm.
Secret-bearing values must use an approved secret mechanism rather than literal
Helm values.

| Parameter | Type and purpose | Documented default | Accepted values / constraints | Current Helm wiring |
|---|---|---|---|---|
| `ssl.clientAuthentication` | Boolean requiring a client certificate | `false` | `true` or `false` | Not exposed as XML |
| `ssl.clientAuthenticationSupported` | Boolean allowing optional client certificates | `false` | `true` or `false` | Not exposed as XML |
| `ssl.clientKeyAlias` | String selecting the client certificate key alias | Not listed | Relevant when the keystore contains multiple key entries | Not exposed as XML |
| `ssl.enabledCiphers` | String selecting cipher suites | Not listed | Either a space-separated list or `+`/`-` filter rules; supported suites depend on the JRE | Not exposed as XML |
| `ssl.enforceCipherOrder` | Boolean enforcing server cipher ordering | `false` | `true` or `false` | Not exposed as XML |
| `ssl.id` | String uniquely identifying the SSL repertoire | Not listed | Must be unique in the Liberty configuration | Not exposed as XML |
| `ssl.keyStoreRef` | String reference selecting the keystore with key entries | Required; no default listed | Must reference a top-level `keyStore` element | Not exposed as XML |
| `ssl.serverKeyAlias` | String selecting the server certificate key alias | Not listed | Relevant when the keystore contains multiple key entries | Not exposed as XML |
| `ssl.skipHostnameVerificationForHosts` | String identifying hosts exempted from hostname verification | Not listed | Hostnames apply to outbound connections using this SSL configuration; security-sensitive | Not exposed as XML |
| `ssl.sslProtocol` | String selecting JSSE handshake protocols | Runtime/JRE-dependent; the reference lists `SSL_TLSv2` for IBM JRE and `SSL` for Oracle JRE | A JSSE-supported protocol, or a comma-separated list; the reference lists `TLSv1`, `TLSv1.1`, `TLSv1.2`, and `TLSv1.3` | Not exposed as XML; the image's JSSE provider and TLS 1.3 negotiation remain VERIFY |
| `ssl.trustDefaultCerts` | Boolean adding default certificates to trust decisions | `false` | `true` or `false` | Not exposed as XML |
| `ssl.trustStoreRef` | String reference selecting trusted certificates | Not listed; if omitted, the key store also supplies trusted certificates | Optional reference to a top-level `keyStore` element | Not exposed as XML |
| `ssl.verifyHostname` | Boolean enabling hostname verification for outbound SSL connections | `true` | `true` or `false` | Not exposed as XML; current chart environment mappings are separate |

| Parameter | Type and purpose | Documented default | Accepted values / constraints | Current Helm wiring |
|---|---|---|---|---|
| `sslOptions.id` | String uniquely identifying the transport options | Not listed | Must be unique in the Liberty configuration | Not exposed as XML |
| `sslOptions.sessionTimeout` | Duration for socket read/write timeout behavior | `1d` | Time value with second precision | Not exposed as XML |
| `sslOptions.sslRef` | String reference selecting the SSL repertoire | `defaultSSLConfig` is stated in the description; the default column is blank | Reference to a top-level `ssl` element | Not exposed as XML |
| `sslOptions.sslSessionCacheSize` | Integer maximum number of cached SSL sessions | `100` | Integer; no additional range listed | Not exposed as XML |
| `sslOptions.sslSessionTimeout` | Duration limiting an SSL session | `86400s` | Time value with millisecond precision | Not exposed as XML |
| `sslOptions.suppressHandshakeErrors` | Boolean suppressing SSL handshake-error logs | `false` | `true` or `false`; suppressed errors may still be recorded in SSL trace | Not exposed as XML |

The `keyStore` and `trustStore` references document the same attributes.
Their documented defaults are the same unless noted below:

| Parameter | Type and purpose | Documented default | Accepted values / constraints | Current Helm wiring |
|---|---|---|---|---|
| `keyStore.fileBased` / `trustStore.fileBased` | Boolean identifying a file, SAF keyring, or hardware keystore | `true` | `true` for file-based; `false` for SAF or hardware types | Not exposed as XML |
| `keyStore.id` / `trustStore.id` | String configuration identifier | `defaultKeyStore` | Must be unique where applicable | Not exposed as XML |
| `keyStore.location` / `trustStore.location` | String file path, directory, URL, keyring name, or device configuration | `${server.output.dir}/resources/security/key.p12` | Relative file paths resolve beneath the server output security directory | Not exposed as XML |
| `keyStore.password` / `trustStore.password` | Clear-text or reversibly encoded keystore password | Not listed | Secret; never place an actual value in chart defaults or checked-in overrides | Not exposed as XML |
| `keyStore.pollingRate` / `trustStore.pollingRate` | Duration between checks for keystore-file changes | `500ms` | Time value with millisecond precision | Not exposed as XML |
| `keyStore.readOnly` / `trustStore.readOnly` | Boolean controlling whether the server may write to the keystore | `false` | `true` for read-only; `false` when server writes are required | Not exposed as XML |
| `keyStore.type` / `trustStore.type` | String identifying the keystore type | `PKCS12` | Must be supported by the target SDK | Not exposed as XML |
| `keyStore.updateTrigger` / `trustStore.updateTrigger` | String selecting file-change handling | `mbean` | `disabled`, `mbean`, or `polled`; polling does not apply to non-file keystores | Not exposed as XML |

Nested `keyEntry` settings are documented for both keystore types:

| Parameter | Type and purpose | Documented default | Accepted values / constraints | Current Helm wiring |
|---|---|---|---|---|
| `keyStore.keyEntry.id` / `trustStore.keyEntry.id` | String configuration identifier | Not listed | Must be unique where applicable | Not exposed as XML |
| `keyStore.keyEntry.keyPassword` / `trustStore.keyEntry.keyPassword` | Clear-text or reversibly encoded private-key password | Required; no default listed | Secret; never place an actual value in chart defaults or checked-in overrides | Not exposed as XML |
| `keyStore.keyEntry.name` / `trustStore.keyEntry.name` | String naming a private-key entry | Required; no default listed | Must identify an entry in the keystore | Not exposed as XML |

The same reference also documents top-level `outboundConnection` mappings:

| Parameter | Type and purpose | Documented default | Accepted values / constraints | Current Helm wiring |
|---|---|---|---|---|
| `outboundConnection.clientCertificate` | String selecting the client certificate alias | Not listed | Used when the remote server supports or requires client authentication | Not exposed as XML |
| `outboundConnection.host` | String matching the remote host | Required; no default listed | Required hostname | Not exposed as XML |
| `outboundConnection.id` | String configuration identifier | Not listed | Must be unique where applicable | Not exposed as XML |
| `outboundConnection.port` | Integer matching the remote port | Not listed | Integer; no further range listed | Not exposed as XML |

The SSL protocol list above describes vendor-documented syntax, not a
recommendation to enable obsolete protocols. The project baseline remains TLS
1.3 where each component and connection supports it; confirm the image's JRE,
feature support, certificate material, and negotiated protocol before wiring
these settings.

The implementation must preserve element order where Liberty requires it,
represent repeated elements predictably, escape XML values, and validate
supported fields rather than silently dropping misspelled or unsupported
settings. The model must cover the documented configuration elements and
attributes for Liberty `26.0.0.6` and the features actually available in the
IVIG image; it must not replace the IBM base `server.xml`.

## Version evidence

The chart currently references
`icr.io/isvg/identity-manager:11.0.3_FP0000_HF01`. IBM Container Registry
metadata for that tag identified WebSphere Application Server Liberty
`26.0.0.6` at Linux/amd64 manifest digest
`sha256:c9a8691f577cfeece9b2b477b25cfef2cddc6fefd7f031a4a8b96b9f89c446ec`.
The image configuration labels and build history agreed on the Liberty
version. We inspected registry metadata without downloading layers or starting
a container; verify the deployed digest before treating this as runtime
evidence.

## Version-matched references and open work

- [Open Liberty 26.0.0.6 server configuration overview](https://openliberty.io/docs/26.0.0.6/reference/config/server-configuration-overview.html)
  documents the standard server XML structure, configuration processing,
  variable substitution, and merging behavior for this version.
- [IBM Liberty SSL configuration](https://www.ibm.com/docs/en/was-liberty/base?topic=configuration-ssl)
  documents Liberty SSL settings; validate applicable IBM-specific behavior
  against the pinned image.
- The complete schema source for all configuration elements and attributes
  available in the IVIG image has not yet been located or validated. The
  versioned Open Liberty overview is a reference, not proof that the full IBM
  feature-specific schema has been captured.

The remaining implementation work is tracked in the
[product configuration catalog](./PRODUCT-CONFIGURATION-CATALOG.md) and
[TODO](../TODO.md): verify the deployed image digest and full schema, define
the typed values model, render an additive XML override, and validate both
rendered configuration and runtime behavior.
