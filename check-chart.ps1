# Chart Validation and Lint Helper
# This script provides checks for the IVIG Helm chart without requiring Helm to be installed.
# Use this for pre-flight validation and CI/CD environments where Helm may not be available.

param(
    [string]$ChartPath = ".\smarterkit",
    [switch]$Verbose,
    [switch]$CheckSyntax = $true,
    [switch]$CheckStructure = $true,
    [switch]$CheckSecurity = $true,
    [switch]$CheckDocumentation = $true
)

$ErrorActionPreference = "Stop"
$script:issueCount = 0
$script:warningCount = 0
$script:infoCount = 0

function Write-Issue {
    param([string]$Level, [string]$File, [string]$Message)
    
    if ($Level -eq "ERROR") {
        Write-Host "ERROR: $File - $Message" -ForegroundColor Red
        $script:issueCount++
    } elseif ($Level -eq "WARNING") {
        Write-Host "WARNING: $File - $Message" -ForegroundColor Yellow
        $script:warningCount++
    } else {
        Write-Host "INFO: $File - $Message" -ForegroundColor Cyan
        $script:infoCount++
    }
}

Write-Host ""
Write-Host "====================================="
Write-Host "IVIG Helm Chart Validation"
Write-Host "====================================="
Write-Host "Chart Path: $ChartPath"
Write-Host ""

# 1. Check Chart.yaml exists
Write-Host "--- Chart Metadata ---"
$chartYaml = Join-Path $ChartPath "Chart.yaml"
if (-not (Test-Path $chartYaml)) {
    Write-Issue "ERROR" "Chart.yaml" "Chart.yaml not found"
} else {
    Write-Issue "INFO" "Chart.yaml" "Found"
    
    # Parse Chart.yaml for required fields
    $content = Get-Content $chartYaml -Raw
    if ($content -notmatch "name:") {
        Write-Issue "ERROR" "Chart.yaml" "Missing 'name' field"
    }
    if ($content -notmatch "version:") {
        Write-Issue "ERROR" "Chart.yaml" "Missing 'version' field"
    }
}

# 2. Check values.yaml exists
Write-Host ""
Write-Host "--- Configuration ---"
$valuesYaml = Join-Path $ChartPath "values.yaml"
if (-not (Test-Path $valuesYaml)) {
    Write-Issue "ERROR" "values.yaml" "values.yaml not found"
} else {
    Write-Issue "INFO" "values.yaml" "Found"
    $content = Get-Content $valuesYaml -Raw
    
    # Basic validation checks
    if ($content -notmatch "^namespace:") {
        Write-Issue "WARNING" "values.yaml" "No namespace configured"
    }
    if ($content -notmatch "images:") {
        Write-Issue "ERROR" "values.yaml" "Missing images section"
    }
    if ($content -notmatch "services:") {
        Write-Issue "ERROR" "values.yaml" "Missing services section"
    }
}

# 3. Check template directory structure
Write-Host ""
Write-Host "--- Templates ---"
$templatesDir = Join-Path $ChartPath "templates"
if (-not (Test-Path $templatesDir)) {
    Write-Issue "ERROR" "templates/" "Templates directory not found"
} else {
    $templates = @(Get-ChildItem -Path $templatesDir -Recurse -Include "*.yaml" | Measure-Object).Count
    Write-Issue "INFO" "templates/" "Found $templates template files"
    
    # Look for ConfigMap templates
    $configMaps = @(Get-ChildItem -Path $templatesDir -Recurse -Include "*config*.yaml" | Measure-Object).Count
    if ($configMaps -gt 0) {
        Write-Issue "INFO" "templates/" "$configMaps ConfigMap templates found"
    } else {
        Write-Issue "WARNING" "templates/" "No ConfigMap templates found"
    }
}

# 4. Check config directory
Write-Host ""
Write-Host "--- Configuration Files ---"
$configDir = Join-Path $ChartPath "config"
if (-not (Test-Path $configDir)) {
    Write-Issue "WARNING" "config/" "Config directory not found"
} else {
    # Count config files by type
    $yamlFiles = @(Get-ChildItem -Path $configDir -Recurse -Include "*.yaml" | Measure-Object).Count
    $jsonFiles = @(Get-ChildItem -Path $configDir -Recurse -Include "*.json" | Measure-Object).Count
    $xmlFiles = @(Get-ChildItem -Path $configDir -Recurse -Include "*.xml" | Measure-Object).Count
    $iniFiles = @(Get-ChildItem -Path $configDir -Recurse -Include "*.ini", "*.conf" | Measure-Object).Count
    
    Write-Issue "INFO" "config/" "Found $yamlFiles YAML, $jsonFiles JSON, $xmlFiles XML, $iniFiles INI/CONF files"
}

# 5. Check for required secrets
Write-Host ""
Write-Host "--- Secrets ---"
$secretTemplates = @(Get-ChildItem -Path $templatesDir -Recurse -Include "*secret*" | Measure-Object).Count
if ($secretTemplates -gt 0) {
    Write-Issue "INFO" "secrets/" "$secretTemplates secret templates found"
} else {
    Write-Issue "WARNING" "secrets/" "No secret templates found"
}

# 6. Check for required ServiceAccounts
Write-Host ""
Write-Host "--- RBAC ---"
$rbacTemplates = @(Get-ChildItem -Path $templatesDir -Recurse -Include "*serviceaccount*", "*role*" | Measure-Object).Count
if ($rbacTemplates -gt 0) {
    Write-Issue "INFO" "rbac/" "$rbacTemplates RBAC templates found"
} else {
    Write-Issue "WARNING" "rbac/" "No RBAC templates found"
}

# 7. Check for security issues
if ($CheckSecurity) {
    Write-Host ""
    Write-Host "--- Security Checks ---"
    
    # Check for hardcoded secrets
    $allFiles = Get-ChildItem -Path $ChartPath -Recurse -Include "*.yaml", "*.json", "*.xml" | ForEach-Object { $_.FullName }
    $secretsFound = 0
    
    foreach ($file in $allFiles) {
        $content = Get-Content $file -Raw
        
        # Look for suspicious patterns - avoid complex regex in PowerShell
        if ($content -match "password\s*[:=]" -and $content -notmatch "Values|secret:|MASKED|example") {
            Write-Issue "WARNING" (Split-Path $file -Leaf) "Potential hardcoded credential found"
            $secretsFound++
        }
    }
    
    if ($secretsFound -eq 0) {
        Write-Issue "INFO" "secrets/" "No hardcoded credentials detected"
    }
}

# 8. Check documentation
if ($CheckDocumentation) {
    Write-Host ""
    Write-Host "--- Documentation ---"
    
    $docsDir = Join-Path (Split-Path $ChartPath -Parent) "docs"
    if (Test-Path $docsDir) {
        $docFiles = @(Get-ChildItem -Path $docsDir -Include "*.md" | Measure-Object).Count
        Write-Issue "INFO" "docs/" "Found $docFiles documentation files"
        
        if (Test-Path (Join-Path $docsDir "CONFIGURATION-OVERRIDES.md")) {
            Write-Issue "INFO" "docs/" "Configuration override guide present"
        }
        
        if (Test-Path (Join-Path $docsDir "LDAP-TOPOLOGY.md")) {
            Write-Issue "INFO" "docs/" "LDAP topology documentation present"
        }
    } else {
        Write-Issue "WARNING" "docs/" "Documentation directory not found"
    }
}

# 9. Summary
Write-Host ""
Write-Host "====================================="
Write-Host "Validation Summary"
Write-Host "====================================="
Write-Host "Errors: $([Math]::Max($script:issueCount, 0))"
Write-Host "Warnings: $script:warningCount"
Write-Host "Info: $script:infoCount"

if ($script:issueCount -eq 0) {
    Write-Host ""
    Write-Host "SUCCESS: No critical errors found" -ForegroundColor Green
    if ($Verbose) {
        Write-Host ""
        Write-Host "Next steps:"
        Write-Host "1. Install Helm 3.18+ to validate chart rendering"
        Write-Host "2. Run: helm lint smarterkit"
        Write-Host "3. Run: helm template ivig smarterkit > rendered.yaml"
        Write-Host "4. Review rendered ConfigMaps and Deployments"
    }
    exit 0
} else {
    Write-Host ""
    Write-Host "FAILURE: Critical errors found. Review errors above." -ForegroundColor Red
    exit 1
}
