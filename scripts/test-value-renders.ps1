# Test script to verify value override renders
# This script validates that uncommenting and modifying values produces correct rendered output
# Requires: Helm 3.18+ (for render support)
# Windows PowerShell 5.1+ compatible

param(
    [string]$ChartDir = "smarterkit",
    [switch]$Verbose
)

$ErrorActionPreference = "Stop"
$TestResults = 0
$FailedTests = 0

# Color output helper
function Write-Pass {
    param([string]$Message)
    Write-Host "  ✓ PASS: $Message" -ForegroundColor Green
}

function Write-Fail {
    param([string]$Message)
    Write-Host "  ✗ FAIL: $Message" -ForegroundColor Red
}

function Write-Warn {
    param([string]$Message)
    Write-Host "  ⚠ $Message" -ForegroundColor Yellow
}

function Write-Header {
    param([string]$Message)
    Write-Host ""
    Write-Host "--- $Message ---" -ForegroundColor Cyan
}

Write-Host "================================" -ForegroundColor Cyan
Write-Host "Testing Value Override Renders" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

# Check if Helm is available
if (-not (Get-Command helm -ErrorAction SilentlyContinue)) {
    Write-Host "ERROR: Helm is not installed. Install Helm 3.18+ and try again." -ForegroundColor Red
    exit 1
}

$helmVersion = helm version --short
Write-Host "Using Helm version: $helmVersion"
Write-Host ""

# Function to test a render
function Test-Render {
    param(
        [string]$TestName,
        [string]$ValuesFile,
        [string]$CheckPattern,
        [string]$CheckDescription
    )
    
    Write-Warn "Testing: $TestName"
    Write-Host "  Values file: $ValuesFile"
    Write-Host "  Validating: $CheckDescription"
    
    try {
        # Render the chart with the test values
        $output = & helm template ivig "$ChartDir" -f "$ValuesFile" 2>&1
        
        if ($LASTEXITCODE -ne 0) {
            Write-Fail "Render failed: $output"
            script:$FailedTests++
            return
        }
        
        # Check for the expected pattern in the rendered output
        if ($output -match $CheckPattern) {
            Write-Pass "Pattern found in rendered output"
            script:$TestResults++
        }
        else {
            Write-Fail "Expected pattern not found in rendered output"
            Write-Host "  Expected pattern: $CheckPattern"
            script:$FailedTests++
        }
    }
    catch {
        Write-Fail "Error during test: $_"
        script:$FailedTests++
    }
    
    Write-Host ""
}

# Test 1: IVD server configuration overrides
Write-Header "Test 1: IVD Server Configuration"
Test-Render `
    "IVD Server Identity Override" `
    "smarterkit/values-test-ivd-config.yaml" `
    "id: isvd-primary-test" `
    "serverId is applied to config"

Test-Render `
    "IVD Audit Configuration" `
    "smarterkit/values-test-ivd-config.yaml" `
    "enabled: true" `
    "audit enabled flag is applied"

Test-Render `
    "IVD Audit Operations Override" `
    "smarterkit/values-test-ivd-config.yaml" `
    "compare: false" `
    "individual audit operations are overridden"

# Test 2: ISVDI logging configuration
Write-Header "Test 2: ISVDI Dispatcher Configuration"
Test-Render `
    "ISVDI Logging Level Override" `
    "smarterkit/values-test-isvdi-config.yaml" `
    "level: DEBUG" `
    "logging level is applied to config"

Test-Render `
    "ISVDI TLS Configuration" `
    "smarterkit/values-test-isvdi-config.yaml" `
    "TLS13" `
    "TLS protocols are injected into config"

# Test 3: ISVART JSON configuration
Write-Header "Test 3: ISVART Configuration"
Test-Render `
    "ISVART Port Configuration" `
    "smarterkit/values-test-isvart-config.yaml" `
    '"httpsPort": 9472' `
    "HTTPS port is injected into JSON"

Test-Render `
    "ISVART TLS Configuration" `
    "smarterkit/values-test-isvart-config.yaml" `
    '"protocols".*TLSv1\.3' `
    "TLS protocols array is injected into JSON"

# Test 4: PostgreSQL configuration
Write-Header "Test 4: PostgreSQL Configuration"
Test-Render `
    "PostgreSQL Connection Count" `
    "smarterkit/values-test-postgres-config.yaml" `
    "max_connections = 200" `
    "connection count is applied to postgres.conf"

Test-Render `
    "PostgreSQL SSL Configuration" `
    "smarterkit/values-test-postgres-config.yaml" `
    "ssl = true" `
    "SSL configuration is applied"

# Test 5: IVD Proxy configuration
Write-Header "Test 5: IVD Proxy Configuration"
Test-Render `
    "IVD Proxy Identity Override" `
    "smarterkit/values-test-isvdproxy-config.yaml" `
    "id: isvd-proxy-primary" `
    "proxy identity is applied"

Test-Render `
    "IVD Proxy Partition Count" `
    "smarterkit/values-test-isvdproxy-config.yaml" `
    "num-partitions: 2" `
    "partition count is applied"

# Summary
Write-Host "================================" -ForegroundColor Cyan
Write-Host "Test Summary" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host "Tests Passed: $TestResults" -ForegroundColor Green
Write-Host "Tests Failed: $FailedTests" -ForegroundColor Red
Write-Host ""

if ($FailedTests -eq 0) {
    Write-Host "✓ All tests passed!" -ForegroundColor Green
    exit 0
}
else {
    Write-Host "✗ Some tests failed. Review the patterns above." -ForegroundColor Red
    exit 1
}
