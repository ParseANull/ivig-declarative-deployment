#!/bin/bash
# Makefile for IVIG Helm chart validation and deployment
#
# Usage: make <target>
#
# Common targets:
#   make help           - Show this help
#   make validate       - Run all validation checks
#   make render         - Render templates to file
#   make lint           - Run helm lint
#   make install        - Install to cluster (requires values)
#   make install-demo   - Quick demo installation
#   make uninstall      - Remove from cluster
#   make status         - Check deployment status
#   make logs           - Tail application logs
#   make troubleshoot   - Run diagnostics
#

SHELL := /bin/bash
.PHONY: help validate render lint install install-demo uninstall status logs troubleshoot

CHART_DIR := smarterkit
NAMESPACE := ivig
RELEASE := ivig
OUTPUT_DIR := /tmp/ivig-helm

help:
	@echo "IVIG Helm Chart Management"
	@echo "============================="
	@echo ""
	@echo "Validation Targets:"
	@echo "  make validate       - Run all validation checks (no Helm required)"
	@echo "  make lint           - Run helm lint"
	@echo "  make render         - Render templates with default values"
	@echo "  make render-prod    - Render with production values (requires production-values.yaml)"
	@echo ""
	@echo "Deployment Targets:"
	@echo "  make install        - Install to cluster (requires production-values.yaml)"
	@echo "  make install-demo   - Quick demo installation with defaults"
	@echo "  make upgrade        - Upgrade existing release"
	@echo "  make uninstall      - Remove release from cluster"
	@echo ""
	@echo "Verification Targets:"
	@echo "  make status         - Check pod and deployment status"
	@echo "  make logs           - Tail IVIG application logs"
	@echo "  make logs-db        - Tail PostgreSQL logs (if bundled)"
	@echo "  make logs-ldap      - Tail LDAP logs"
	@echo "  make port-forward   - Forward ports for local access"
	@echo "  make troubleshoot   - Run diagnostics and show common issues"
	@echo ""
	@echo "Other Targets:"
	@echo "  make clean          - Remove rendered output"
	@echo "  make docs           - Open documentation"
	@echo ""

validate: validate-templates lint render-check
	@echo "✓ All validation checks passed"

validate-templates:
	@echo "Running pre-flight validation..."
	@if command -v pwsh &> /dev/null; then \
		pwsh ./validate-templates.ps1; \
	elif command -v powershell &> /dev/null; then \
		powershell ./validate-templates.ps1; \
	else \
		echo "PowerShell not available, skipping validate-templates.ps1"; \
	fi

lint:
	@echo "Running helm lint..."
	@helm lint $(CHART_DIR) \
		-f $(CHART_DIR)/values.yaml \
		-f $(CHART_DIR)/values-config.yaml

render: render-check
	@echo "✓ Chart renders successfully"

render-check:
	@echo "Rendering templates..."
	@mkdir -p $(OUTPUT_DIR)
	@helm template $(RELEASE) $(CHART_DIR) \
		-f $(CHART_DIR)/values.yaml \
		-f $(CHART_DIR)/values-config.yaml \
		--set-string LDAP_PASSWORD=test \
		--set-string DB_PASSWORD=test \
		--set-string APPSERVER_PASSWORD=test \
		--set-string KEYSTORE_PASSWORD=test \
		--set-string IMAGE_REGISTRY_PASSWORD=test \
		> $(OUTPUT_DIR)/rendered-default.yaml
	@echo "Output: $(OUTPUT_DIR)/rendered-default.yaml"
	@if grep "{{" $(OUTPUT_DIR)/rendered-default.yaml; then \
		echo "ERROR: Unrendered templates found"; \
		exit 1; \
	fi
	@echo "✓ Rendering successful (no unrendered templates)"

render-prod:
	@if [ ! -f production-values.yaml ]; then \
		echo "ERROR: production-values.yaml not found"; \
		echo "Copy and customize smarterkit/values-config.yaml as production-values.yaml"; \
		exit 1; \
	fi
	@echo "Rendering with production values..."
	@mkdir -p $(OUTPUT_DIR)
	@helm template $(RELEASE) $(CHART_DIR) \
		-f $(CHART_DIR)/values.yaml \
		-f $(CHART_DIR)/values-config.yaml \
		-f production-values.yaml \
		-n $(NAMESPACE) \
		> $(OUTPUT_DIR)/rendered-prod.yaml
	@echo "Output: $(OUTPUT_DIR)/rendered-prod.yaml"
	@echo "Review the output before deploying:"
	@echo "  - Check for unrendered templates: grep '{{' $(OUTPUT_DIR)/rendered-prod.yaml"
	@echo "  - Check for hardcoded secrets: grep -i 'password.*=' $(OUTPUT_DIR)/rendered-prod.yaml"
	@echo "  - Review resource count: grep '^kind:' $(OUTPUT_DIR)/rendered-prod.yaml | sort | uniq -c"

install-demo:
	@echo "Installing IVIG demo to namespace '$(NAMESPACE)'..."
	@kubectl create namespace $(NAMESPACE) --dry-run=client -o yaml | kubectl apply -f -
	@helm install $(RELEASE) $(CHART_DIR) \
		-f $(CHART_DIR)/values.yaml \
		-f $(CHART_DIR)/values-config.yaml \
		--set-string LDAP_PASSWORD=demo123 \
		--set-string DB_PASSWORD=demo123 \
		--set-string APPSERVER_PASSWORD=demo123 \
		--set-string KEYSTORE_PASSWORD=demo123 \
		--set-string IMAGE_REGISTRY_PASSWORD=demo123 \
		-n $(NAMESPACE)
	@echo ""
	@echo "✓ Installation started"
	@echo "Monitor with: make status"

install:
	@if [ ! -f production-values.yaml ]; then \
		echo "ERROR: production-values.yaml not found"; \
		exit 1; \
	fi
	@echo "Installing IVIG to namespace '$(NAMESPACE)' with production values..."
	@kubectl create namespace $(NAMESPACE) --dry-run=client -o yaml | kubectl apply -f -
	@echo ""
	@echo "⚠ Required: Set secrets via --set-string:"
	@echo "  helm install $(RELEASE) $(CHART_DIR) \\"
	@echo "    -f $(CHART_DIR)/values.yaml \\"
	@echo "    -f $(CHART_DIR)/values-config.yaml \\"
	@echo "    -f production-values.yaml \\"
	@echo "    --set-string database.password='<secure>' \\"
	@echo "    --set-string services.isvd.config.adminPassword='<secure>' \\"
	@echo "    -n $(NAMESPACE)"

upgrade:
	@echo "Upgrading IVIG release..."
	@helm upgrade $(RELEASE) $(CHART_DIR) \
		-f $(CHART_DIR)/values.yaml \
		-f $(CHART_DIR)/values-config.yaml \
		-n $(NAMESPACE)
	@echo "✓ Upgrade initiated"
	@echo "Monitor with: make status"

uninstall:
	@echo "Uninstalling IVIG from namespace '$(NAMESPACE)'..."
	@helm uninstall $(RELEASE) -n $(NAMESPACE)
	@echo "✓ Release uninstalled"
	@echo "To remove namespace: kubectl delete namespace $(NAMESPACE)"

status:
	@echo "IVIG Deployment Status"
	@echo "======================="
	@echo ""
	@echo "Namespace: $(NAMESPACE)"
	@kubectl get namespace $(NAMESPACE) 2>/dev/null || (echo "Namespace not found"; exit 1)
	@echo ""
	@echo "Pods:"
	@kubectl get pods -n $(NAMESPACE)
	@echo ""
	@echo "Deployments:"
	@kubectl get deployment -n $(NAMESPACE) -o wide
	@echo ""
	@echo "Services:"
	@kubectl get svc -n $(NAMESPACE) -o wide
	@echo ""
	@echo "PersistentVolumeClaims:"
	@kubectl get pvc -n $(NAMESPACE)
	@echo ""
	@echo "Recent Events:"
	@kubectl get events -n $(NAMESPACE) --sort-by='.lastTimestamp' | tail -5

logs:
	@echo "Tailing IVIG application logs..."
	@echo "Press Ctrl+C to stop"
	@kubectl logs -f deployment/isvgim -n $(NAMESPACE) 2>/dev/null || \
		echo "Pod not found: has deployment started? Run: make status"

logs-db:
	@echo "Tailing PostgreSQL logs..."
	@echo "Press Ctrl+C to stop"
	@kubectl logs -f deployment/postgres -n $(NAMESPACE) 2>/dev/null || \
		echo "PostgreSQL pod not found (check if bundled)"

logs-ldap:
	@echo "Tailing IVD Directory logs..."
	@echo "Press Ctrl+C to stop"
	@kubectl logs -f deployment/isvd -n $(NAMESPACE) 2>/dev/null || \
		echo "IVD pod not found: has deployment started? Run: make status"

port-forward:
	@echo "Port forwarding IVIG services..."
	@echo "IVIG Liberty (HTTP):  http://localhost:9080"
	@echo "IVIG Liberty (HTTPS): https://localhost:9443"
	@echo "LDAP (port 389):      ldap://localhost:389"
	@echo "LDAPS (port 636):     ldaps://localhost:636"
	@echo ""
	@echo "Press Ctrl+C to stop"
	@kubectl port-forward -n $(NAMESPACE) svc/isvgim 9080:9080 9443:9443 &
	@kubectl port-forward -n $(NAMESPACE) svc/isvd-proxy 389:389 636:636 &
	@wait

troubleshoot:
	@echo "IVIG Troubleshooting Report"
	@echo "============================"
	@echo ""
	@echo "1. Pod Status:"
	@kubectl get pods -n $(NAMESPACE) -o wide | head -10
	@echo ""
	@echo "2. Pod Events (last 10):"
	@kubectl get events -n $(NAMESPACE) --sort-by='.lastTimestamp' | tail -10 || echo "No events"
	@echo ""
	@echo "3. Failed Pods:"
	@kubectl get pods -n $(NAMESPACE) --field-selector=status.phase!=Running 2>/dev/null || echo "All pods running"
	@echo ""
	@echo "4. Pod Resource Usage:"
	@kubectl top pod -n $(NAMESPACE) --no-headers 2>/dev/null || echo "(top not available)"
	@echo ""
	@echo "5. PersistentVolume Status:"
	@kubectl get pvc -n $(NAMESPACE) | grep -v Bound || echo "All PVCs bound"
	@echo ""
	@echo "See docs/TROUBLESHOOTING-TIPS.md for detailed diagnostics"

clean:
	@echo "Cleaning rendered output..."
	@rm -rf $(OUTPUT_DIR)
	@echo "✓ Cleaned"

docs:
	@echo "IVIG Helm Chart Documentation"
	@echo "=============================="
	@echo ""
	@echo "Available documentation:"
	@ls -1 docs/*.md | sed 's/^/  - /'
	@echo ""
	@echo "Quick starts:"
	@echo "  - Deployment: docs/DEPLOYMENT-GUIDE.md"
	@echo "  - Troubleshooting: docs/TROUBLESHOOTING-TIPS.md"
	@echo "  - Values reference: docs/HELM-VALUES-REFERENCE.md"
	@echo "  - Configuration: docs/CONFIGURATION-OVERRIDES.md"
	@echo ""

.DEFAULT_GOAL := help
