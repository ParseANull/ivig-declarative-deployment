# GitHub Copilot Instructions

## Project

This fork implements IBM Verify Identity Governance (IVIG) 11.0.3.x on Amazon EKS.

Target architecture includes:

- IVIG / WebSphere Liberty
- IBM Verify Directory Server (IVD/SDS)
- IBM Verify Directory Proxy
- IBM Directory Integrator (SDI/ISVDI)
- Amazon Aurora PostgreSQL
- Helm and GitOps
- Argo CD as the initial GitOps implementation
- Separate AWS Infrastructure-as-Code repository

Read the project Markdown documentation before making architectural changes.

## Repository Safety

`origin` is the project fork.

`upstream` is the IBM source repository and MUST be treated as read-only.

NEVER push, create PRs/issues, comment, release, tag, or perform any other write against upstream unless the user explicitly requests that exact action.

Before pushing, verify the target remote and branch.

Default project work goes only to `origin`.

## Engineering Approach

Understand existing smarterkit behavior before modifying it.

Classify proposed changes as:

1. KEEP
2. CONFIGURE
3. EXTEND
4. REPLACE

Preference is:

KEEP > CONFIGURE > EXTEND > REPLACE

Do not replace upstream behavior when configuration or a small extension is sufficient.

Minimize changes beneath `smarterkit/` to preserve future upstream merges.

## Architecture Boundaries

Keep these layers separate:

1. **Infrastructure**: AWS, EKS, Aurora, IAM, networking, storage, secrets.
2. **Product**: IVIG, Liberty, IVD, proxies, SDI, product lifecycle.
3. **GitOps/CD**: synchronization, environments, promotion, drift detection.

AWS IaC belongs in a separate repository.

Helm is the product deployment foundation.

Argo CD is an implementation of the GitOps layer, not a required product dependency.

Design the GitOps contract so repository derivatives can deploy other Helm-based products without retaining IVIG-specific behavior.

## Database

Production uses external Amazon Aurora PostgreSQL.

Do not use smarterkit's internal PostgreSQL for the production architecture.

Preserve IBM database initialization and upgrade mechanisms where practical.

Verify product compatibility before selecting an exact Aurora/PostgreSQL version.

## Directory Architecture

IVD/SDS runs in EKS.

Backend count is environment-configurable.

Kubernetes replicas and IVD directory replication are different concepts. Deployment automation must create a valid directory topology.

IVIG always uses an operational IVD Proxy.

Operational proxy requirements:

- active/passive
- high consistency
- select a healthy read/write backend
- remain on that backend until failure
- no automatic failback
- preserve backend affinity across proxy failover when simple and reliable
- availability takes precedence over affinity

Reporting LDAP is optional.

When enabled, its proxy uses **converse routing**:

- prefer healthy backends not currently serving operational IVIG
- distribute reporting reads where appropriate
- retain the operational backend as fallback

## Security

TLS 1.3 is the desired baseline. Verify support independently for each component and connection.

Never commit production secrets.

Prefer existing secret abstractions before introducing product-specific or AWS-specific alternatives.

## Recovery

Recovery must support both coordinated and independent restoration of:

- Git/application configuration
- Aurora PostgreSQL
- IVD/SDS
- AWS infrastructure definitions

Git rollback is not data rollback.

Maintain compatibility information between application, database, directory, and infrastructure recovery points.

## Project Documentation

Maintain these files as work progresses:

- `TODO.md` - implementation backlog
- `ARCHITECTURE.md` - target architecture
- `GAP-ANALYSIS.md` - upstream capability vs project requirement
- `LESSONS.md` - durable implementation lessons
- `CHANGELOG.md` - changes introduced by this fork
- `docs/DECISIONS.md` - architectural decisions
- `docs/GITOPS-CONTRACT.md` - reusable GitOps boundary
- `docs/LDAP-TOPOLOGY.md` - directory architecture
- `docs/RECOVERY.md` - recovery design
- `docs/REPOSITORY-SAFETY.md` - Git/upstream policy

Update documentation alongside implementation rather than afterward.

## Inventory Before Changes

Before modifying a subsystem, trace:

    values
      -> templates
      -> Kubernetes resources
      -> runtime configuration
      -> lifecycle behavior

Initial inventory includes:

- `Chart.yaml`
- `values.yaml`
- `values-config.yaml`
- `templates/`
- `config/`
- `data-tpl/`
- `deployLdap`
- `deployDb`
- `deployIsvdi`
- LDAP topology/proxy/storage
- PostgreSQL and `createTablespace`
- certificates/TLS
- secrets
- `ldapConfig.sh`
- `dbConfig.sh`
- Argo configuration

Mark unknown behavior as VERIFY. Do not guess.

## Implementation Discipline

Prefer small, reviewable changes.

For substantive work:

1. identify the TODO/requirement
2. inspect existing behavior
3. make the smallest appropriate change
4. validate it
5. review the Git diff
6. update TODO/documentation
7. record important lessons and changelog entries

Do not mark a TODO complete until implementation has been validated.

Do not modify real AWS/EKS resources or perform destructive database/LDAP operations without explicit authorization.

## Documentation and Comments

Document maintained files with a concise purpose header wherever the file
format supports comments. Preserve copyright and license notices.

Write code comments in professional first-person plural. Explain the story:
why we enter a flow, what decision we make, and what behavior follows. Add
inline comments at non-obvious decisions and safety boundaries, not as
line-by-line narration. Include examples in file headers or nearby Markdown
when they make the interface easier to use.

Do not add comments to strict JSON, schemas, generated output, or binaries.
Document those artifacts in nearby Markdown without changing their format.

## Communication

Proceed autonomously when the established architecture provides a clear answer.

Do not repeatedly stop for individual questions.

When uncertainty materially affects compatibility, security, data safety, architecture, or upstream maintainability, collect related questions and ask them together.

Clearly distinguish:

- IBM/AWS documented requirement
- upstream behavior
- project requirement
- recommendation
- unresolved assumption

## Guiding Principle

Understand upstream first.
Configure where possible.
Extend where necessary.
Replace only with justification.
Preserve recoverability and upstream maintainability.
Never send work upstream without explicit authorization.
