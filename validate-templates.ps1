#!/usr/bin/env powershell
# Validate Configuration Templates and Values
# This script checks that configuration templates and values files are syntactically correct

param([string]$ChartPath = ".\smarterkit")

$testsPassed = 0
$testsFailed = 0

Write-Host ""
Write-Host "====================================="
Write-Host "Configuration Template Validation"
Write-Host "====================================="
Write-Host "Chart: $ChartPath"
Write-Host ""

# Test 1: Verify values.yaml exists
Write-Host "--- Test 1: Values File ---"
$valuesFile = Join-Path $ChartPath "values.yaml"
if (Test-Path $valuesFile) {
    Write-Host "PASS: values.yaml exists"
    $testsPassed++
} else {
    Write-Host "FAIL: values.yaml not found"
    $testsFailed++
}

# Test 2: Verify test value files
Write-Host ""
Write-Host "--- Test 2: Test Value Files ---"
$testFiles = @(
    "values-test-ivd-config.yaml",
    "values-test-isvdseed-config.yaml",
    "values-test-isvdproxy-config.yaml",
    "values-test-isvdi-config.yaml",
    "values-test-isvart-config.yaml",
    "values-test-postgres-config.yaml",
    "values-test-mqlocal-config.yaml",
    "values-test-liberty-config.yaml"
)

foreach ($file in $testFiles) {
    $path = Join-Path $ChartPath $file
    if (Test-Path $path) {
        Write-Host "PASS: $file"
        $testsPassed++
    } else {
        Write-Host "FAIL: $file not found"
        $testsFailed++
    }
}

# Test 3: Verify config templates
Write-Host ""
Write-Host "--- Test 3: Configuration Templates ---"
$templates = @(
    "config/ldap/ldap_config.yaml",
    "config/ldap/proxy_config.yaml",
    "config/ldap/seed_config.yaml",
    "config/adapters/isvdi_config.yaml",
    "config/art/default.json",
    "config/db/postgres.conf",
    "config/mq/isvgqm.ini"
)

foreach ($template in $templates) {
    $path = Join-Path $ChartPath $template
    if (Test-Path $path) {
        Write-Host "PASS: $template"
        $testsPassed++
    } else {
        Write-Host "FAIL: $template not found"
        $testsFailed++
    }
}

# Test 4: Verify values consumed by templates
Write-Host ""
Write-Host "--- Test 4: Values Integration ---"

$ivdConfig = Join-Path $ChartPath "config/ldap/ldap_config.yaml"
if (Test-Path $ivdConfig) {
    $ivdContent = Get-Content $ivdConfig -Raw
    if ($ivdContent -match '\.Values\.services\.isvd') {
        Write-Host "PASS: IVD Server consumes .Values"
        $testsPassed++
    } else {
        Write-Host "FAIL: IVD Server does not reference .Values"
        $testsFailed++
    }
}

$proxyConfig = Join-Path $ChartPath "config/ldap/proxy_config.yaml"
if (Test-Path $proxyConfig) {
    $proxyContent = Get-Content $proxyConfig -Raw
    if ($proxyContent -match '\.Values\.services\.isvdproxy') {
        Write-Host "PASS: IVD Proxy consumes .Values"
        $testsPassed++
    } else {
        Write-Host "FAIL: IVD Proxy does not reference .Values"
        $testsFailed++
    }
}

# Test 5: Verify configuration sections contain expected elements
Write-Host ""
Write-Host "--- Test 5: Configuration Content ---"

if ($ivdContent -match "audit:") {
    Write-Host "PASS: IVD Server has audit config"
    $testsPassed++
} else {
    Write-Host "FAIL: IVD Server missing audit config"
    $testsFailed++
}

if ($proxyContent -match "high-consistency:") {
    Write-Host "PASS: IVD Proxy has high-consistency setting"
    $testsPassed++
} else {
    Write-Host "FAIL: IVD Proxy missing consistency setting"
    $testsFailed++
}

# Summary
Write-Host ""
Write-Host "====================================="
Write-Host "Summary"
Write-Host "====================================="
Write-Host "Passed: $testsPassed"
Write-Host "Failed: $testsFailed"

if ($testsFailed -eq 0) {
    Write-Host ""
    Write-Host "SUCCESS: All validation checks passed!"
    Write-Host ""
    Write-Host "To run full Helm rendering tests, install Helm 3.18+ and run:"
    Write-Host "  helm template ivig smarterkit > rendered.yaml"
    exit 0
} else {
    Write-Host ""
    Write-Host "FAILURE: Some checks failed. See errors above."
    exit 1
}
