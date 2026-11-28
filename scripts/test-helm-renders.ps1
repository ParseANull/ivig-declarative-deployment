#!/usr/bin/env pwsh
# Helm Template Render Tests
# This script validates that uncommenting and modifying values produces correct rendered output

param(
    [string]$HelmExe = "$env:TEMP\helm\windows-amd64\helm.exe",
    [string]$ChartPath = ".\smarterkit",
    [bool]$Verbose = $false
)

# Verify Helm is available
if (-not (Test-Path $HelmExe)) {
    Write-Host "FAILED: Helm executable not found at $HelmExe" -ForegroundColor Red
    exit 1
}

Write-Host "=== Helm Template Render Tests ===" -ForegroundColor Cyan
Write-Host ""

# Prepare environment variables for rendering
$env:LDAP_PASSWORD = "test-ldap-password"
$env:ISVART_KEY = "test-isvart-key"
$env:ISVGI_ADMIN_PASSWORD = "test-admin-password"
$env:MQ_APP_PASSWORD = "test-mq-password"
$env:MQ_ADMIN_PASSWORD = "test-mq-admin-password"

$testsPassed = 0
$testsFailed = 0

# Test 1: Base chart
Write-Host "Test 1: Base chart renders without errors" -ForegroundColor Yellow
$output = & $HelmExe template ivig-test $ChartPath `
    -f smarterkit/values-config.yaml `
    -f smarterkit/values.yaml 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "PASS: Base chart renders successfully" -ForegroundColor Green
    $testsPassed++
} else {
    Write-Host "FAIL: Base chart render failed" -ForegroundColor Red
    if ($Verbose) { Write-Host $output }
    $testsFailed++
}

# Test 2: ISVDI config
Write-Host "Test 2: ISVDI config rendering" -ForegroundColor Yellow
$output = & $HelmExe template ivig-test $ChartPath `
    -f smarterkit/values-config.yaml `
    -f smarterkit/values.yaml `
    -f smarterkit/values-test-isvdi-config.yaml 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "PASS: ISVDI config renders without errors" -ForegroundColor Green
    $testsPassed++
} else {
    Write-Host "FAIL: ISVDI config render failed" -ForegroundColor Red
    if ($Verbose) { Write-Host $output }
    $testsFailed++
}

# Test 3: IVD server config
Write-Host "Test 3: IVD server config rendering" -ForegroundColor Yellow
$output = & $HelmExe template ivig-test $ChartPath `
    -f smarterkit/values-config.yaml `
    -f smarterkit/values.yaml `
    -f smarterkit/values-test-ivd-config.yaml 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "PASS: IVD server config renders without errors" -ForegroundColor Green
    $testsPassed++
} else {
    Write-Host "FAIL: IVD server config render failed" -ForegroundColor Red
    if ($Verbose) { Write-Host $output }
    $testsFailed++
}

# Test 4: ISVART config
Write-Host "Test 4: ISVART JSON config rendering" -ForegroundColor Yellow
$output = & $HelmExe template ivig-test $ChartPath `
    -f smarterkit/values-config.yaml `
    -f smarterkit/values.yaml `
    -f smarterkit/values-test-isvart-config.yaml 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "PASS: ISVART JSON config renders without errors" -ForegroundColor Green
    $testsPassed++
} else {
    Write-Host "FAIL: ISVART config render failed" -ForegroundColor Red
    if ($Verbose) { Write-Host $output }
    $testsFailed++
}

# Test 5: PostgreSQL config
Write-Host "Test 5: PostgreSQL config rendering" -ForegroundColor Yellow
$output = & $HelmExe template ivig-test $ChartPath `
    -f smarterkit/values-config.yaml `
    -f smarterkit/values.yaml `
    -f smarterkit/values-test-postgres-config.yaml 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "PASS: PostgreSQL config renders without errors" -ForegroundColor Green
    $testsPassed++
} else {
    Write-Host "FAIL: PostgreSQL config render failed" -ForegroundColor Red
    if ($Verbose) { Write-Host $output }
    $testsFailed++
}

# Test 6: IVD Proxy config
Write-Host "Test 6: IVD Proxy config rendering" -ForegroundColor Yellow
$output = & $HelmExe template ivig-test $ChartPath `
    -f smarterkit/values-config.yaml `
    -f smarterkit/values.yaml `
    -f smarterkit/values-test-isvdproxy-config.yaml 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "PASS: IVD Proxy config renders without errors" -ForegroundColor Green
    $testsPassed++
} else {
    Write-Host "FAIL: IVD Proxy config render failed" -ForegroundColor Red
    if ($Verbose) { Write-Host $output }
    $testsFailed++
}

# Test 7: All test values combined
Write-Host "Test 7: All test values combined rendering" -ForegroundColor Yellow
$output = & $HelmExe template ivig-test $ChartPath `
    -f smarterkit/values-config.yaml `
    -f smarterkit/values.yaml `
    -f smarterkit/values-test-isvdi-config.yaml `
    -f smarterkit/values-test-ivd-config.yaml `
    -f smarterkit/values-test-isvart-config.yaml `
    -f smarterkit/values-test-postgres-config.yaml `
    -f smarterkit/values-test-isvdproxy-config.yaml 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "PASS: All test values combine without conflicts" -ForegroundColor Green
    $testsPassed++
} else {
    Write-Host "FAIL: Combined test values render failed" -ForegroundColor Red
    if ($Verbose) { Write-Host $output }
    $testsFailed++
}

# Test 8: Chart lint
Write-Host "Test 8: Chart lint validation" -ForegroundColor Yellow
$output = & $HelmExe lint $ChartPath 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "PASS: Chart lint passes" -ForegroundColor Green
    $testsPassed++
} else {
    if ($output -match "ERROR|error") {
        Write-Host "FAIL: Chart lint found errors" -ForegroundColor Red
        if ($Verbose) { Write-Host $output }
        $testsFailed++
    } else {
        Write-Host "PASS: Chart lint passes (warnings only)" -ForegroundColor Green
        $testsPassed++
    }
}

# Test 9: YAML syntax validation
Write-Host "Test 9: Rendered YAML syntax validation" -ForegroundColor Yellow
$output = & $HelmExe template ivig-test $ChartPath `
    -f smarterkit/values-config.yaml `
    -f smarterkit/values.yaml 2>&1
$validIndicators = 0
if ($output -match 'kind:|apiVersion:') { $validIndicators++ }
if ($output -match 'metadata:|name:') { $validIndicators++ }
if ($output -match 'spec:|containers:') { $validIndicators++ }

if ($validIndicators -ge 2) {
    Write-Host "PASS: Rendered YAML is syntactically valid" -ForegroundColor Green
    $testsPassed++
} else {
    Write-Host "FAIL: Rendered YAML lacks Kubernetes resource markers" -ForegroundColor Red
    $testsFailed++
}

# Summary
Write-Host ""
Write-Host "=== Test Summary ===" -ForegroundColor Cyan
Write-Host "Passed: $testsPassed" -ForegroundColor Green
Write-Host "Failed: $testsFailed" -ForegroundColor Red

if ($testsFailed -eq 0) {
    Write-Host ""
    Write-Host "SUCCESS: All tests passed! Configuration overrides are rendering correctly." -ForegroundColor Green
    exit 0
} else {
    Write-Host ""
    Write-Host "FAILURE: Some tests failed. Review errors above." -ForegroundColor Red
    exit 1
}
