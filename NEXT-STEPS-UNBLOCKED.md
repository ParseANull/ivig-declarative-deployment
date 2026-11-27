# Remaining Unblocked Work - Next Steps

## Overview

The **template integration wave is COMPLETE**. All 7 product configuration sections now actively consume Helm values through templating, with safe override patterns established.

The following work is unblocked and ready to proceed without external dependencies:

## Tier 1: High-Value, No Blockers

### 1. Create value override render tests
**Purpose:** Verify that uncommenting and modifying values produces correct rendered output  
**Files:**
- Use existing test value files: `values-test-*.yaml`
- Create a test script that verifies:
  - ISVDI logging level is applied to config
  - IVD server audit flags are rendered correctly
  - ISVART ports/TLS are injected into JSON
  - PostgreSQL connection count is applied
  - Proxy high-consistency routing is enabled/disabled

**Effort:** 1-2 hours
**Skills:** Helm templating, YAML/JSON validation

### 2. Document operator override guide
**Purpose:** Help future operators safely uncomment and override configuration options  
**Output:** `docs/CONFIGURATION-OVERRIDES.md`  
**Content:**
- Overview of the values-based configuration pattern
- For each product: which values section to modify, examples, common use cases
- Validation commands to preview rendered output before deployment
- Troubleshooting: how to check if overrides were applied

**Effort:** 2-3 hours
**Skills:** Technical writing, Helm knowledge

### 3. Implement IVD seed configuration template
**Purpose:** Expose seed configuration options (follows same pattern as server)  
**Files:**
- Review `smarterkit/config/ldap/seed_config.yaml`
- Mirror the server template logic for seed-specific options
- Add `values.services.isvdseed.config` section to values.yaml

**Effort:** 1-2 hours
**Skills:** YAML templating, LDAP configuration knowledge

## Tier 2: Useful, Requires Some Setup

### 4. Add Liberty typed YAML-to-XML override template
**Purpose:** Enable safe override of Liberty httpEndpoint, SSL, and logging configuration  
**Files:**
- Create `smarterkit/config/liberty/configDropins-overrides.xml` template
- Implement typed YAML-to-XML conversion
- Reference Liberty 26.0.0.6 schema (already documented)

**Effort:** 3-4 hours
**Skills:** Liberty XML configuration, Helm template functions (toXml, etc.)

### 5. Implement IVD proxy Deployment/Service template
**Purpose:** Deploy operational proxy with high-consistency routing  
**Requires:**
- Confirm proxy_config.yaml is fully templated (already done)
- Design Deployment spec matching IVD server pattern
- Implement Service with backend affinity annotations
- Add health checks for proxy readiness

**Effort:** 2-3 hours
**Skills:** Kubernetes Deployment/Service, Liberty/LDAP proxy

**Note:** This requires design decisions about topology, so consult LDAP-TOPOLOGY.md first

### 6. Create Analytics values configuration template
**Purpose:** Expose the 188 properties inventoried in Risk Engine/Analytics  
**Files:**
- Create `services.analytics.config` section in values.yaml
- Mirror ISVART/PostgreSQL pattern for property group organization
- Document lifecycle, job submitter, and secret requirements

**Effort:** 2-3 hours
**Skills:** Analytics configuration, property grouping

## Tier 3: Future Work with External Dependencies

### 7. Implement MQSC template logic
**Purpose:** Generate dynamic MQSC queue/channel/security definitions from values  
**Blockers:**
- Requires clarification: which MQSC settings should be parameterized?
- Current ISVGContainerQMgr.mqsc defines queues, channels, auth rules
- Decision needed: static template + INI params, or full MQSC generation?

**Effort:** 4-6 hours (high complexity)
**Skills:** IBM MQ, MQSC scripting, Helm template design

### 8. Verify blockers with EKS cluster access
**Blockers:**
- Run TLS 1.3 negotiation verification for each component
- Review pod security policies and network boundaries
- Test MQ web console password behavior
- Validate PostgreSQL JDBC TLS certificate behavior

**Effort:** 2-3 hours (mostly manual testing)
**Skills:** EKS navigation, TLS diagnostics, Liberty/MQ/PostgreSQL verification

## Recommended Execution Order

**Week 1 (High-Impact, Quick):**
1. Create value override render tests → Proves all templates work correctly
2. Document operator override guide → Enables safe operator usage
3. Implement IVD seed template → Completes directory tier templating

**Week 2 (Foundational):**
4. Add Liberty XML override template → Completes IVIG application configuration
5. Implement IVD proxy Deployment/Service → Enables production topology

**Week 3+ (Specialized):**
6. Create Analytics configuration → Extends scope to Risk Engine
7. Implement MQSC template logic → (Optional; depends on use case)
8. EKS verification → (Requires cluster access)

## Success Criteria for Each Item

### Tests Pass
- Each test value file renders without errors
- Generated configuration reflects the override values
- No warnings from Helm templating

### Documentation Complete
- Operator guide has examples for each product
- Validation commands are tested and work
- Troubleshooting section addresses common issues

### Templates Complete
- Configuration consumed from values with fallback logic
- Existing defaults preserved when values not set
- Test value files demonstrate real-world overrides

## Resources Already Available

✅ Helm templates with active templating logic  
✅ Comprehensive test value files  
✅ Product configuration catalog with schema references  
✅ LDAP topology documentation  
✅ Liberty parameter documentation  
✅ 294 IVD 11.0.0 schema paths documented  

## Resources Still Needed

🔲 EKS cluster for verification testing  
🔲 Decisions on IVD proxy topology design  
🔲 Decisions on MQSC parameterization approach  
🔲 Analytics job submitter documentation  

---

**All tier 1 work is unblocked and can proceed immediately without external dependencies or cluster access.**
