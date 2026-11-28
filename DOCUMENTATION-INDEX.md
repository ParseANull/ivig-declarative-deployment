# IVIG Helm Chart Documentation Index

Complete documentation for deploying IBM Verify Identity Governance with Helm on Amazon EKS.

## Quick Start (5-15 Minutes)

**Start here if you're new to this project.**

- **[README-QUICKSTART.md](./README-QUICKSTART.md)** - Get running in 5 minutes (demo) or 15 minutes (production)
  - 5-minute demo setup for testing/POC
  - 15-minute production setup with external Aurora
  - Common customizations
  - Quick troubleshooting

## Deployment and Operations

For operators deploying, managing, and troubleshooting IVIG Helm charts.

| Document | Purpose | Audience |
|----------|---------|----------|
| [DEPLOYMENT-GUIDE.md](./DEPLOYMENT-GUIDE.md) | Complete step-by-step deployment guide | Operators, DevOps |
| [TROUBLESHOOTING-TIPS.md](./TROUBLESHOOTING-TIPS.md) | Quick reference for common issues and fixes | Operators, Support |
| [HELM-VALUES-REFERENCE.md](./HELM-VALUES-REFERENCE.md) | Reference for all configurable values | Operators, DevOps |
| [CONFIGURATION-OVERRIDES.md](./CONFIGURATION-OVERRIDES.md) | Product-specific configuration options | Operators, Architects |

### Key Documents

**[DEPLOYMENT-GUIDE.md](./DEPLOYMENT-GUIDE.md)** - 500+ lines
- Pre-deployment checklist
- Helm values hierarchy
- Step-by-step deployment workflow
- Render-verify-deploy best practices
- Troubleshooting with diagnostics
- Recovery and rollback procedures

**[TROUBLESHOOTING-TIPS.md](./TROUBLESHOOTING-TIPS.md)** - 350+ lines
- Quick diagnosis checklist
- Common issues by category:
  - Database connection failures
  - LDAP/Directory issues
  - Application startup problems
  - Storage and networking issues
- Fast fix commands
- Debug mode instructions
- Health check scripts

**[HELM-VALUES-REFERENCE.md](./HELM-VALUES-REFERENCE.md)** - 450+ lines
- Global settings
- Service installation flags
- Database configuration
- IVIG Liberty application settings
- IVD/SDS directory configuration
- TLS/SSL certificates
- Resource limits and sizing
- Complete production example

## Architecture and Design

For architects and operators understanding the system design.

| Document | Purpose |
|----------|---------|
| [LDAP-TOPOLOGY.md](./docs/LDAP-TOPOLOGY.md) | Directory topology, replication, proxy design |
| [RECOVERY.md](./docs/RECOVERY.md) | Backup and recovery procedures |
| [DECISIONS.md](./docs/DECISIONS.md) | Architectural decisions and trade-offs |
| [PRODUCT-CONFIGURATION-CATALOG.md](./docs/PRODUCT-CONFIGURATION-CATALOG.md) | Complete product configuration inventory |
| [LIBERTY-CONFIGURATION.md](./docs/LIBERTY-CONFIGURATION.md) | IVIG Liberty application settings |
| [GITOPS-CONTRACT.md](./docs/GITOPS-CONTRACT.md) | GitOps deployment boundary and contract |
| [PURE-HELM.md](./docs/PURE-HELM.md) | Pure Helm deployment without GitOps |

## CI/CD and Automation

For operators integrating charts into CI/CD pipelines.

- **[CI-CD-PIPELINES.md](./docs/CI-CD-PIPELINES.md)** - 600+ lines
  - GitHub Actions workflow example
  - GitLab CI configuration example
  - Jenkins declarative pipeline example
  - ArgoCD/GitOps configuration example
  - Secret management best practices
  - Staged deployment strategies
  - Validation and testing strategies
  - Troubleshooting CI/CD

## Workflow Automation

Command-line tools and automation.

- **[Makefile](./Makefile)** - Operator workflow automation
  - `make help` - Show all targets
  - `make validate` - Run all validation checks
  - `make install-demo` - Quick demo installation
  - `make status` - Check deployment status
  - `make troubleshoot` - Run diagnostics

**Usage**:
```bash
# See all available targets
make help

# Run validation (no Helm required)
make validate

# Deploy demo
make install-demo

# Check status
make status

# Troubleshoot issues
make troubleshoot
```

## Validation Scripts

Pre-flight and runtime validation.

| Script | Purpose |
|--------|---------|
| `validate-templates.ps1` | PowerShell pre-flight validation (20 checks) |
| `validate-chart.sh` | Bash validation script with render tests |
| `check-chart.ps1` | Comprehensive chart validation without Helm |

**Usage**:
```bash
# Pre-flight (no Helm required)
./validate-templates.ps1

# Full validation (requires Helm 3.18+)
./validate-chart.sh lint
./validate-chart.sh

# Chart structure check
./check-chart.ps1
```

## Configuration

For customizing deployment configuration.

| File | Purpose |
|------|---------|
| `smarterkit/values.yaml` | Default Helm values |
| `smarterkit/values-config.yaml` | Configuration options reference |
| `production-values.yaml` | Environment-specific overrides (copy from values-config.yaml) |
| `smarterkit/values-test-*.yaml` | Test value files for each product |

## Security and Secrets

- **[VAULT.md](./docs/VAULT.md)** - External secrets integration
- **[REPOSITORY-SAFETY.md](./docs/REPOSITORY-SAFETY.md)** - Git/upstream repository safety

## Additional References

| Document | Purpose |
|----------|---------|
| [EXTRAS.md](./docs/EXTRAS.md) | Additional deployment options and considerations |
| [ARGO-CD.md](./docs/ARGO-CD.md) | ArgoCD-specific configuration and troubleshooting |
| [FILE-DOCUMENTATION.md](./docs/FILE-DOCUMENTATION.md) | File structure and descriptions |
| [EKS-VALIDATION.md](./docs/EKS-VALIDATION.md) | EKS-specific validation procedures |
| [CHANGELOG.md](./CHANGELOG.md) | Project change history |
| [LESSONS.md](./LESSONS.md) | Implementation lessons learned |

---

## By Role

### I'm an Operator
1. Start: [README-QUICKSTART.md](./README-QUICKSTART.md)
2. Deploy: [DEPLOYMENT-GUIDE.md](./DEPLOYMENT-GUIDE.md)
3. Troubleshoot: [TROUBLESHOOTING-TIPS.md](./TROUBLESHOOTING-TIPS.md)
4. Configure: [HELM-VALUES-REFERENCE.md](./HELM-VALUES-REFERENCE.md)
5. Automate: [Makefile](./Makefile) or [CI-CD-PIPELINES.md](./docs/CI-CD-PIPELINES.md)

### I'm a DevOps Engineer
1. Start: [README-QUICKSTART.md](./README-QUICKSTART.md)
2. Pipeline: [CI-CD-PIPELINES.md](./docs/CI-CD-PIPELINES.md)
3. Automate: [Makefile](./Makefile)
4. Troubleshoot: [TROUBLESHOOTING-TIPS.md](./TROUBLESHOOTING-TIPS.md)
5. GitOps: [GITOPS-CONTRACT.md](./docs/GITOPS-CONTRACT.md)

### I'm an Architect
1. Overview: [README.md](./README.md)
2. Design: [LDAP-TOPOLOGY.md](./docs/LDAP-TOPOLOGY.md)
3. Decisions: [DECISIONS.md](./docs/DECISIONS.md)
4. Configuration: [PRODUCT-CONFIGURATION-CATALOG.md](./docs/PRODUCT-CONFIGURATION-CATALOG.md)
5. Recovery: [RECOVERY.md](./docs/RECOVERY.md)

### I'm a Site Reliability Engineer (SRE)
1. Recovery: [RECOVERY.md](./docs/RECOVERY.md)
2. Troubleshooting: [TROUBLESHOOTING-TIPS.md](./TROUBLESHOOTING-TIPS.md)
3. Monitoring: [DEPLOYMENT-GUIDE.md](./docs/DEPLOYMENT-GUIDE.md#troubleshooting)
4. CI/CD: [CI-CD-PIPELINES.md](./docs/CI-CD-PIPELINES.md)
5. Validation: `make troubleshoot`

---

## Common Questions

**Q: How do I get started?**  
A: See [README-QUICKSTART.md](./README-QUICKSTART.md) - choose 5-minute demo or 15-minute production setup.

**Q: How do I customize the deployment?**  
A: See [HELM-VALUES-REFERENCE.md](./HELM-VALUES-REFERENCE.md) for all options and [CONFIGURATION-OVERRIDES.md](./docs/CONFIGURATION-OVERRIDES.md) for product-specific settings.

**Q: How do I troubleshoot issues?**  
A: Start with [TROUBLESHOOTING-TIPS.md](./TROUBLESHOOTING-TIPS.md) quick reference, then see [DEPLOYMENT-GUIDE.md](./docs/DEPLOYMENT-GUIDE.md#troubleshooting) for detailed diagnostics.

**Q: How do I integrate into my CI/CD?**  
A: See [CI-CD-PIPELINES.md](./docs/CI-CD-PIPELINES.md) for GitHub Actions, GitLab CI, Jenkins, and ArgoCD examples.

**Q: What if I break something?**  
A: See [RECOVERY.md](./docs/RECOVERY.md) for backup and recovery procedures.

**Q: How do I use make?**  
A: Run `make help` to see all targets, or see [Makefile](./Makefile) for details.

**Q: Where are the secrets?**  
A: Never in Git. See [VAULT.md](./docs/VAULT.md) for external secrets integration.

**Q: What's the directory topology?**  
A: See [LDAP-TOPOLOGY.md](./docs/LDAP-TOPOLOGY.md) for complete directory design.

---

## Documentation Statistics

| Category | Documents | Lines |
|----------|-----------|-------|
| Quick Start | 1 | 400 |
| Deployment & Operations | 4 | 1,300 |
| Architecture & Design | 7 | 2,500 |
| CI/CD & Automation | 2 | 850 |
| Validation Scripts | 3 | 500 |
| Configuration Files | 4 | 1,200 |
| Security & Recovery | 3 | 1,200 |
| **Total** | **24** | **~8,000** |

---

## Getting Help

1. **Quick issues** → [TROUBLESHOOTING-TIPS.md](./TROUBLESHOOTING-TIPS.md)
2. **Configuration questions** → [HELM-VALUES-REFERENCE.md](./HELM-VALUES-REFERENCE.md)
3. **Deployment procedures** → [DEPLOYMENT-GUIDE.md](./DEPLOYMENT-GUIDE.md)
4. **Directory setup** → [LDAP-TOPOLOGY.md](./docs/LDAP-TOPOLOGY.md)
5. **CI/CD integration** → [CI-CD-PIPELINES.md](./docs/CI-CD-PIPELINES.md)
6. **Recovery procedures** → [RECOVERY.md](./docs/RECOVERY.md)

---

## Document Maintenance

All documentation is maintained alongside code changes:
- ✅ Committed to Git with code
- ✅ Versioned with releases
- ✅ Referenced in CHANGELOG.md
- ✅ Updated on architectural changes
- ✅ Validated in CI/CD

---

**Last Updated**: 2024-11-28  
**Helm Chart Version**: Check `smarterkit/Chart.yaml`  
**Kubernetes**: 1.24+  
**Helm**: 3.18+

**Start Here**: [README-QUICKSTART.md](./README-QUICKSTART.md)
