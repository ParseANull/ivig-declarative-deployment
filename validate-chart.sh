#!/bin/bash
# Render the Helm chart in demo and external data-tier modes and assert
# expected Kubernetes resource boundaries. Requires Helm 3.18 or newer.

set -e

CHART_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/smarterkit" && pwd)"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

if ! command -v helm >/dev/null 2>&1; then
  echo "ERROR: helm 3.18 or newer is required"
  exit 1
fi

HELM_VERSION="$(helm version --template '{{ .Version }}')"
echo "Using Helm ${HELM_VERSION}"

COMMON_VALUES=(
  "--set-string" "MQLOCAL_PASSWORD=test"
  "--set-string" "MQSHARE_PASSWORD=test"
  "--set-string" "MQADMIN_PASSWORD=test"
  "--set-string" "LDAP_PASSWORD=test"
  "--set-string" "DB_PASSWORD=test"
  "--set-string" "DBADMIN_PASSWORD=test"
  "--set-string" "APPSERVER_PASSWORD=test"
  "--set-string" "ISIMSYSTEM_PASSWORD=test"
  "--set-string" "MAIL_PASSWORD=test"
  "--set-string" "EURBIND_PASSWORD=test"
  "--set-string" "ITIMCIPHER_KEY=test"
  "--set-string" "OIDC_ISC_SECRET=test"
  "--set-string" "OIDC_REST_SECRET=test"
  "--set-string" "OIDC_ADMINCONSOLE_SECRET=test"
  "--set-string" "LIBERTYMETRICS_PASSWORD=test"
  "--set-string" "KEYSTORE_PASSWORD=test"
  "--set-string" "IMAGE_REGISTRY_PASSWORD=test"
  "--set-string" "REGCRED.auths.test.username=test"
  "--set-string" "REGCRED.auths.test.password=test"
)

if [[ "${1:-}" == "lint" ]]; then
  helm lint "${CHART_DIR}" \
    -f "${CHART_DIR}/values.yaml" \
    -f "${CHART_DIR}/values-config.yaml" \
    "${COMMON_VALUES[@]}"
  echo "Chart lint passed"
  exit 0
fi

helm template smoke "${CHART_DIR}" \
  -f "${CHART_DIR}/values.yaml" \
  -f "${CHART_DIR}/values-config.yaml" \
  --set general.install.deployDb=false \
  --set general.install.deployLdap=false \
  --set general.install.deployIsvdi=false \
  --set general.install.deployIsvart=false \
  "${COMMON_VALUES[@]}" \
  > "${TMP_DIR}/external.yaml"

if grep -Eq '(^|[[:space:]])name: (postgres|pgcreds|pgcerts|isvgimdb|isvd-replica-1)$' \
  "${TMP_DIR}/external.yaml"; then
  echo "ERROR: external data-tier mode rendered an internal data-tier resource"
  exit 1
fi

if ! grep -q 'name: isvgim' "${TMP_DIR}/external.yaml"; then
  echo "ERROR: external data-tier mode did not render IVIG"
  exit 1
fi

helm template smoke "${CHART_DIR}" \
  -f "${CHART_DIR}/values.yaml" \
  -f "${CHART_DIR}/values-config.yaml" \
  "${COMMON_VALUES[@]}" \
  > "${TMP_DIR}/demo.yaml"

if ! grep -q 'name: postgres' "${TMP_DIR}/demo.yaml"; then
  echo "ERROR: demo mode did not render internal PostgreSQL"
  exit 1
fi

if ! grep -q 'name: isvd-replica-1' "${TMP_DIR}/demo.yaml"; then
  echo "ERROR: demo mode did not render the IVD backend"
  exit 1
fi

echo "Chart validation passed"
