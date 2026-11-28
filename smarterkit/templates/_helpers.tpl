{{/*
Copyright IBM Corp. 2026
SPDX-License-Identifier: MIT
*/}}

{{/*
We centralize certificate selection and optional metadata rendering so
resource templates share consistent behavior.
*/}}

{{/*
We collect matching certificate files from the configured directory and render
them as Secret data entries. Context: chart root (`.`).
Usage: include "certs" (list . "{mq.key,mq.crt,isvgimRootCA.crt}")
*/}}
{{- define "certs" }}
  {{- $ := index . 0 }}
  {{- $glob := index . 1 }}
  {{- ($.Files.Glob (print (default "config/certs" $.Values.general.install.certDir) "/" $glob) ).AsConfig | indent 2 }}
{{- end }}

{{/*
We resolve a dot-separated path under .Values.extra and render either a
template string or a YAML structure. An optional final argument overrides the
default indentation of 8; missing paths produce no output. Context: chart root
(`.`).

Example: use this helper to add annotations or labels to a Pod or Service.
Usage: include "extra" (list . "annotations.pod.isvdi" 4)
*/}}
{{- define "extra" }}
  {{- $ := index . 0 }}
  {{- $n := lt 2 (len .) | ternary (last . ) 8 }}
  {{- $r := $.Values.extra }}
  {{- range index . 1 | split "." }}
    {{- $r = and (kindIs "map" $r) (hasKey $r .) | ternary (get $r .) nil }}
  {{- end }}
  {{- if kindIs "string" $r }}
    {{- tpl $r $ | nindent $n}}
  {{- else if $r }}
    {{- toYaml $r | nindent $n }}
  {{- end }}
{{- end }}
