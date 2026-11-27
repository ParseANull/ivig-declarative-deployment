#!/bin/bash

# Test script to verify value override renders
# This script validates that uncommenting and modifying values produces correct rendered output
# Requires: Helm 3.18+ (for render support)

set -e

CHART_DIR="smarterkit"
TEST_RESULTS=0
FAILED_TESTS=0

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "================================"
echo "Testing Value Override Renders"
echo "================================"
echo

# Check if Helm is available
if ! command -v helm &> /dev/null; then
    echo -e "${RED}ERROR: Helm is not installed. Install Helm 3.18+ and try again.${NC}"
    exit 1
fi

HELM_VERSION=$(helm version --short | grep -oE 'v[0-9]+\.[0-9]+')
echo "Using Helm version: $HELM_VERSION"
echo

# Function to test a render
test_render() {
    local test_name="$1"
    local values_file="$2"
    local check_pattern="$3"
    local check_description="$4"
    
    echo -e "${YELLOW}Testing: $test_name${NC}"
    echo "  Values file: $values_file"
    echo "  Validating: $check_description"
    
    # Render the chart with the test values
    if output=$(helm template ivig "$CHART_DIR" -f "$values_file" 2>&1); then
        # Check for the expected pattern in the rendered output
        if echo "$output" | grep -q "$check_pattern"; then
            echo -e "  ${GREEN}✓ PASS${NC}: Pattern found in rendered output"
            echo
            ((TEST_RESULTS++))
            return 0
        else
            echo -e "  ${RED}✗ FAIL${NC}: Expected pattern not found in rendered output"
            echo "  Expected pattern: $check_pattern"
            echo
            ((FAILED_TESTS++))
            return 1
        fi
    else
        echo -e "  ${RED}✗ FAIL${NC}: Render failed"
        echo "  Error: $output"
        echo
        ((FAILED_TESTS++))
        return 1
    fi
}

# Test 1: IVD server configuration overrides
echo "--- Test 1: IVD Server Configuration ---"
test_render \
    "IVD Server Identity Override" \
    "smarterkit/values-test-ivd-config.yaml" \
    "id: isvd-primary-test" \
    "serverId is applied to config"

test_render \
    "IVD Audit Configuration" \
    "smarterkit/values-test-ivd-config.yaml" \
    "enabled: true" \
    "audit enabled flag is applied"

test_render \
    "IVD Audit Operations Override" \
    "smarterkit/values-test-ivd-config.yaml" \
    "compare: false" \
    "individual audit operations are overridden"

# Test 2: ISVDI logging configuration
echo "--- Test 2: ISVDI Dispatcher Configuration ---"
test_render \
    "ISVDI Logging Level Override" \
    "smarterkit/values-test-isvdi-config.yaml" \
    "level: DEBUG" \
    "logging level is applied to config"

test_render \
    "ISVDI TLS Configuration" \
    "smarterkit/values-test-isvdi-config.yaml" \
    "TLS13" \
    "TLS protocols are injected into config"

# Test 3: ISVART JSON configuration
echo "--- Test 3: ISVART Configuration ---"
test_render \
    "ISVART Port Configuration" \
    "smarterkit/values-test-isvart-config.yaml" \
    '"port": 8443' \
    "HTTPS port is injected into JSON"

test_render \
    "ISVART TLS Configuration" \
    "smarterkit/values-test-isvart-config.yaml" \
    '"protocols": \["TLS13"\]' \
    "TLS protocols array is injected into JSON"

# Test 4: PostgreSQL configuration
echo "--- Test 4: PostgreSQL Configuration ---"
test_render \
    "PostgreSQL Connection Count" \
    "smarterkit/values-test-postgres-config.yaml" \
    "max_connections = 200" \
    "connection count is applied to postgres.conf"

test_render \
    "PostgreSQL SSL Configuration" \
    "smarterkit/values-test-postgres-config.yaml" \
    "ssl = on" \
    "SSL configuration is applied"

# Test 5: IVD Proxy configuration
echo "--- Test 5: IVD Proxy Configuration ---"
test_render \
    "IVD Proxy Identity Override" \
    "smarterkit/values-test-isvdproxy-config.yaml" \
    "id: proxy-test" \
    "proxy identity is applied"

test_render \
    "IVD Proxy High-Consistency Routing" \
    "smarterkit/values-test-isvdproxy-config.yaml" \
    "consistency: high" \
    "high-consistency routing is enabled"

# Summary
echo "================================"
echo "Test Summary"
echo "================================"
echo -e "Tests Passed: ${GREEN}$TEST_RESULTS${NC}"
echo -e "Tests Failed: ${RED}$FAILED_TESTS${NC}"
echo

if [ $FAILED_TESTS -eq 0 ]; then
    echo -e "${GREEN}✓ All tests passed!${NC}"
    exit 0
else
    echo -e "${RED}✗ Some tests failed. Review the patterns above.${NC}"
    exit 1
fi
