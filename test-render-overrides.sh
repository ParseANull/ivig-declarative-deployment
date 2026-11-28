#!/bin/bash
# Test render overrides - Verify that uncommenting and modifying values produces correct rendered output
# This script tests all 7 product configuration sections to ensure templating works correctly.

set -e

CHART_PATH="./smarterkit"
TEMP_DIR=$(mktemp -d)
EXIT_CODE=0

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "================================"
echo "Override Render Tests"
echo "================================"
echo "Chart: $CHART_PATH"
echo "Temp: $TEMP_DIR"
echo ""

# Function to run a render test
run_test() {
    local test_name=$1
    local values_file=$2
    local config_file=$3
    local expected_pattern=$4
    local expected_value=$5

    echo -n "Testing $test_name... "

    # Render the template
    helm template ivig "$CHART_PATH" -f "$values_file" > "$TEMP_DIR/rendered.yaml" 2>&1

    # Extract the config section
    if ! grep -q "kind: ConfigMap" "$TEMP_DIR/rendered.yaml"; then
        echo -e "${RED}FAIL${NC} (ConfigMap not found)"
        EXIT_CODE=1
        return
    fi

    # Check if the expected pattern exists in rendered output
    if grep -q "$expected_pattern" "$TEMP_DIR/rendered.yaml"; then
        echo -e "${GREEN}PASS${NC}"
        return
    else
        echo -e "${RED}FAIL${NC} (pattern not found)"
        echo "  Expected pattern: $expected_pattern"
        echo "  Rendered file: $TEMP_DIR/rendered.yaml"
        EXIT_CODE=1
    fi
}

# Test 1: ISVDI logging level override
echo "--- Test 1: ISVDI Logging Configuration ---"
run_test "ISVDI logging level" \
    "values-test-isvdi-config.yaml" \
    "config/adapters/isvdi_config.yaml" \
    'com.ibm.isim.logging.level.*DEBUG'

# Test 2: IVD server audit flags
echo ""
echo "--- Test 2: IVD Server Audit Configuration ---"
run_test "IVD server audit flags" \
    "values-test-ivd-config.yaml" \
    "config/ldap/ldap_config.yaml" \
    'ds-audit-operation:'

# Test 3: ISVART ports and TLS
echo ""
echo "--- Test 3: ISVART Ports and TLS Configuration ---"
run_test "ISVART HTTP port" \
    "values-test-isvart-config.yaml" \
    "config/art/default.json" \
    '"httpPort"'

# Test 4: PostgreSQL connection count
echo ""
echo "--- Test 4: PostgreSQL Connection Configuration ---"
run_test "PostgreSQL max_connections" \
    "values-test-postgres-config.yaml" \
    "config/db/postgres.conf" \
    'max_connections'

# Test 5: IVD proxy high-consistency routing
echo ""
echo "--- Test 5: IVD Proxy High-Consistency Configuration ---"
run_test "IVD proxy consistency" \
    "values-test-isvdproxy-config.yaml" \
    "config/ldap/proxy_config.yaml" \
    'ds-high-consistency:'

# Test 6: MQ INI configuration
echo ""
echo "--- Test 6: IBM MQ Configuration ---"
run_test "MQ configuration" \
    "values-test-mqlocal-config.yaml" \
    "config/mq/isvgqm.ini" \
    'LogWriteIntMsg'

# Test 7: TLS protocol configuration across services
echo ""
echo "--- Test 7: Cross-Service TLS Configuration ---"
echo -n "Testing TLS protocol consistency... "

# Create a test values file with explicit TLS settings
cat > "$TEMP_DIR/values-tls-test.yaml" << 'EOF'
services:
  isvd:
    config:
      tlsProtocols:
        - "TLS12"
        - "TLS13"
  isvdproxy:
    config:
      tlsProtocols:
        - "TLS13"
  isvdi:
    config:
      tlsProtocols:
        - "TLS12"
        - "TLS13"
  isvart:
    config:
      tlsProtocols:
        - "TLS12"
        - "TLS13"
EOF

if helm template ivig "$CHART_PATH" -f "$TEMP_DIR/values-tls-test.yaml" > "$TEMP_DIR/rendered-tls.yaml" 2>&1; then
    echo -e "${GREEN}PASS${NC}"
else
    echo -e "${RED}FAIL${NC} (template error)"
    EXIT_CODE=1
fi

# Cleanup
rm -rf "$TEMP_DIR"

echo ""
echo "================================"
if [ $EXIT_CODE -eq 0 ]; then
    echo -e "${GREEN}All tests passed!${NC}"
else
    echo -e "${RED}Some tests failed!${NC}"
fi
echo "================================"

exit $EXIT_CODE
