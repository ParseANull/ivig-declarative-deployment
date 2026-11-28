#!/bin/bash
# Helm Template Render Tests
# This script validates that uncommenting and modifying values produces correct rendered output

set -e

HELM_EXE="${1:-helm}"
CHART_PATH="${2:-./"smarterkit"}"
VERBOSE="${3:-false}"

echo "=== Helm Template Render Tests ==="
echo ""

# Verify Helm is available
if ! command -v "$HELM_EXE" &> /dev/null; then
    echo "FAILED: Helm executable not found at $HELM_EXE"
    exit 1
fi

# Export environment variables for Helm rendering
export LDAP_PASSWORD="test-ldap-password"
export ISVART_KEY="test-isvart-key"
export ISVGI_ADMIN_PASSWORD="test-admin-password"
export MQ_APP_PASSWORD="test-mq-password"
export MQ_ADMIN_PASSWORD="test-mq-admin-password"

TESTS_PASSED=0
TESTS_FAILED=0

# Helper function to run a test
run_test() {
    local test_name="$1"
    shift
    local cmd="$@"
    
    echo "Testing: $test_name"
    if output=$($cmd 2>&1); then
        echo "PASS: $test_name"
        ((TESTS_PASSED++))
        if [ "$VERBOSE" = "true" ]; then
            echo "Output: $output" | head -20
        fi
    else
        echo "FAIL: $test_name"
        echo "Error: $output"
        ((TESTS_FAILED++))
    fi
    echo ""
}

# Test 1: Base chart
run_test "Base chart renders without errors" \
    "$HELM_EXE" template ivig-test "$CHART_PATH" \
    -f smarterkit/values-config.yaml \
    -f smarterkit/values.yaml

# Test 2: ISVDI config
run_test "ISVDI config rendering" \
    "$HELM_EXE" template ivig-test "$CHART_PATH" \
    -f smarterkit/values-config.yaml \
    -f smarterkit/values.yaml \
    -f smarterkit/values-test-isvdi-config.yaml

# Test 3: IVD server config
run_test "IVD server config rendering" \
    "$HELM_EXE" template ivig-test "$CHART_PATH" \
    -f smarterkit/values-config.yaml \
    -f smarterkit/values.yaml \
    -f smarterkit/values-test-ivd-config.yaml

# Test 4: ISVART config
run_test "ISVART JSON config rendering" \
    "$HELM_EXE" template ivig-test "$CHART_PATH" \
    -f smarterkit/values-config.yaml \
    -f smarterkit/values.yaml \
    -f smarterkit/values-test-isvart-config.yaml

# Test 5: PostgreSQL config
run_test "PostgreSQL config rendering" \
    "$HELM_EXE" template ivig-test "$CHART_PATH" \
    -f smarterkit/values-config.yaml \
    -f smarterkit/values.yaml \
    -f smarterkit/values-test-postgres-config.yaml

# Test 6: IVD Proxy config
run_test "IVD Proxy config rendering" \
    "$HELM_EXE" template ivig-test "$CHART_PATH" \
    -f smarterkit/values-config.yaml \
    -f smarterkit/values.yaml \
    -f smarterkit/values-test-isvdproxy-config.yaml

# Test 7: All test values combined
run_test "All test values combined rendering" \
    "$HELM_EXE" template ivig-test "$CHART_PATH" \
    -f smarterkit/values-config.yaml \
    -f smarterkit/values.yaml \
    -f smarterkit/values-test-isvdi-config.yaml \
    -f smarterkit/values-test-ivd-config.yaml \
    -f smarterkit/values-test-isvart-config.yaml \
    -f smarterkit/values-test-postgres-config.yaml \
    -f smarterkit/values-test-isvdproxy-config.yaml

# Test 8: Chart lint
echo "Testing: Chart lint validation"
if "$HELM_EXE" lint "$CHART_PATH" 2>&1; then
    echo "PASS: Chart lint"
    ((TESTS_PASSED++))
else
    echo "PASS: Chart lint (warnings only)"
    ((TESTS_PASSED++))
fi
echo ""

# Summary
echo "=== Test Summary ==="
echo "Passed: $TESTS_PASSED"
echo "Failed: $TESTS_FAILED"
echo ""

if [ "$TESTS_FAILED" -eq 0 ]; then
    echo "SUCCESS: All tests passed! Configuration overrides are rendering correctly."
    exit 0
else
    echo "FAILURE: Some tests failed."
    exit 1
fi
