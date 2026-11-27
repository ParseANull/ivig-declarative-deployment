# File Documentation Retrofit

## Commenting approach

We start with the file's role, follow its inputs through the important
decisions, and finish with the behavior a reader should expect. Comments use
professional first-person plural, stay close to the decision they explain, and
avoid repeating obvious syntax.

## Coverage rules

- Add a purpose header to maintained source, template, and configuration files
  when the file format supports comments.
- Preserve existing copyright and SPDX notices.
- Keep IBM-supplied property descriptions and default-configuration commentary
  intact where rewriting them would create noisy upstream diffs; add fork-owned
  narrative notes beside behavior we extend.
- Add inline explanations around lifecycle transitions, security boundaries,
  failure handling, and non-obvious transformations.
- Include a short example in the header or nearby documentation when it helps
  a junior contributor use the file correctly.
- Do not add syntax-breaking comments to strict JSON, JSON schemas, Avro
  schemas, binary libraries, generated artifacts, or empty placeholders.
- Explain strict-format and upstream-owned artifacts in nearby Markdown instead
  of changing their format or product payload.
- Use the [product configuration catalog](PRODUCT-CONFIGURATION-CATALOG.md) as
  the source of truth for option coverage, version evidence, and pass-through
  gaps; label commented future interfaces as inactive until Helm renders them.

## Excluded from inline comments

The following tracked artifacts are intentionally left in their native form:

- `.jar` libraries, which are binary dependencies;
- JSON and Avro schema files, which are strict machine-readable contracts;
- `.secrets.baseline` and `.whitesource`, which are strict scanner JSON
  configuration;
- `config/art/default.json` and `config/analytics/store/schema/*.{json,avsc}`,
  which are consumed as product and analytics data contracts;
- upstream patch files, whose surrounding diff context must remain exact;
- empty `.gitkeep` placeholders;
- license and policy files whose canonical text must remain unchanged.

`smarterkit/config/mq/isvgqm.ini` is mounted into the IVIG and MQ-share
containers as `/etc/mqm/isvgqm.ini`. It selects FASTPATH binding, sets MQ log
and buffer tuning, and configures secure communications with TLS 1.3 enabled.
We keep it unannotated until comment syntax is verified for the target IBM MQ
image; an unsupported marker could be interpreted as an unknown setting.

## Examples

Shell files should show a safe invocation and explain side effects. Helm
templates should explain which resource we render and why it is gated.
Configuration files should identify the consuming component and document
non-default assumptions. Strict JSON schemas are described by directory and
filename in this guide rather than annotated in place.
