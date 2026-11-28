#!/bin/bash
# Render the Helm chart in demo and external data-tier modes and assert
# expected Kubernetes resource boundaries. Requires Helm 3.18 or newer.
# Example: ./validate-chart.sh lint && ./validate-chart.sh
# We use placeholders only; this script never connects to a cluster.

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

OFFICE365_TEST_SECRET="office365-test-secret"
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
  "--set-string" "OFFICE365_CLIENT_SECRET=${OFFICE365_TEST_SECRET}"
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
OFFICE365_TEST_SECRET_B64="$(printf '%s' "$OFFICE365_TEST_SECRET" | base64 | tr -d '\n')"

assert_office365_secret_handling() {
  local rendered="$1"
  if grep -Fq "$OFFICE365_TEST_SECRET" "$rendered"; then
    echo "ERROR: Office 365 client secret appeared in rendered manifests as plaintext"
    exit 1
  fi
  if ! grep -Fq 'mail.office365.client.secret=' "$rendered"; then
    echo "ERROR: rendered mail properties are missing the empty Office 365 secret placeholder"
    exit 1
  fi
  if ! grep -Fq "EXT_OFFICE365_CLIENT_SECRET: ${OFFICE365_TEST_SECRET_B64}" "$rendered"; then
    echo "ERROR: extcreds does not contain the encoded Office 365 client secret"
    exit 1
  fi
}

assert_database_type() {
  local input="$1"
  local expected_type="$2"
  local expected_driver="$3"
  local expected_url="$4"
  local output="$TMP_DIR/database-${expected_type}-${input}.yaml"
  shift 4

  helm template smoke "${CHART_DIR}" \
    -f "${CHART_DIR}/values.yaml" \
    -f "${CHART_DIR}/values-config.yaml" \
    --set-string "db.dbtype=${input}" \
    "${COMMON_VALUES[@]}" \
    > "$output"

  for expected in \
    "database.db.type=${expected_type}" \
    "database.jdbc.driver=${expected_driver}" \
    "$expected_url" \
    "$@"; do
    if ! grep -Fq "$expected" "$output"; then
      echo "ERROR: db.dbtype=${input} did not render expected property: ${expected}"
      exit 1
    fi
  done
}

# We keep lint separate from rendering so CI can report the chart check clearly.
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
assert_office365_secret_handling "${TMP_DIR}/external.yaml"

# We fail if disabling bundled data services still renders any internal
# database or directory resources.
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
assert_office365_secret_handling "${TMP_DIR}/demo.yaml"

# We also prove the demo defaults still include the optional local services.
if ! grep -q 'name: postgres' "${TMP_DIR}/demo.yaml"; then
  echo "ERROR: demo mode did not render internal PostgreSQL"
  exit 1
fi

if ! grep -q 'name: isvd-replica-1' "${TMP_DIR}/demo.yaml"; then
  echo "ERROR: demo mode did not render the IVD backend"
  exit 1
fi

assert_database_type "DB2" "DB2" "com.ibm.db2.jcc.DB2Driver" \
  "database.jdbc.driverUrl=jdbc:db2://" \
  "sslConnection=true;"
assert_database_type "oRaClE" "ORACLE" "oracle.jdbc.driver.OracleDriver" \
  "database.jdbc.driverUrl=jdbc:oracle:thin:@(DESCRIPTION=(ADDRESS=(PROTOCOL=TCPS)" \
  "database.db.security.protocol=ssl"
assert_database_type "POSTGRES" "POSTGRESQL" "org.postgresql.Driver" \
  "database.jdbc.driverUrl=jdbc:postgresql://postgres:5432/ivig?autosave=always&currentSchema=postgres" \
  "database.db.security.protocol=ssl"
assert_database_type "POSTGRESQL" "POSTGRESQL" "org.postgresql.Driver" \
  "database.jdbc.driverUrl=jdbc:postgresql://"

if helm template smoke "${CHART_DIR}" \
  -f "${CHART_DIR}/values.yaml" \
  -f "${CHART_DIR}/values-config.yaml" \
  --set-string "db.dbtype=unsupported" \
  "${COMMON_VALUES[@]}" \
  > /dev/null 2> "${TMP_DIR}/unsupported-dbtype.err"; then
  echo "ERROR: unsupported db.dbtype unexpectedly rendered successfully"
  exit 1
fi
if ! grep -Fq 'Unsupported db.dbtype' "${TMP_DIR}/unsupported-dbtype.err"; then
  echo "ERROR: unsupported db.dbtype failed without a clear validation message"
  exit 1
fi

echo "Chart validation passed"
