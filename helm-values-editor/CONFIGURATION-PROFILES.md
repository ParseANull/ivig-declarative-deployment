# Configuration Profiles - Minimal vs High Availability

> Historical prototype document. Its field lists and completeness claims are
> not verified chart requirements; see [README.md](./README.md).

The Helm Values Editor supports two deployment configuration profiles that determine what fields are required and how "complete" a configuration is.

## Profile Types

### Minimal Profile

Minimal deployments use a basic, single-instance configuration suitable for development and testing environments. This profile requires only essential configuration fields:

- **IVIG / WebSphere Liberty**: replicas, resources
- **IBM Verify Directory Server**: server.replicas, proxy.replicas
- **IBM Verify Directory Proxy**: replicas, routing
- **IBM Directory Integrator**: enabled, schedule
- **Amazon Aurora PostgreSQL**: external, storage
- **IBM MQ / Message Broker**: enabled
- **IBM Security Access & Auth**: policies

### High Availability (HA) Profile

High Availability deployments are production-ready with multi-region support, automatic failover, and redundancy across all components. This profile requires additional configuration fields for fault tolerance:

- **IVIG / WebSphere Liberty**: replicas, resources, tls, affinity, backup
- **IBM Verify Directory Server**: server.replicas, server.backend, proxy.replicas, proxy.ha, replication
- **IBM Verify Directory Proxy**: replicas, routing, failover, consistency, monitoring
- **IBM Directory Integrator**: enabled, schedule, parallelism, retry, audit
- **Amazon Aurora PostgreSQL**: external, storage, backup, monitoring, multiaz
- **IBM MQ / Message Broker**: enabled, replicas, persistence, monitoring
- **IBM Security Access & Auth**: policies, mfa, audit, backup

## UI Interaction

### Pill Selector

At the top of the configuration panel, two pill-style buttons allow switching between profiles:

```
[ ⚪ Minimal - Basic setup ] [ ⚪ High Availability - Multi-region/replicas ]
```

- Click either pill to change the active profile
- The selected profile shows active styling (blue background, white text)
- Required fields for the selected profile are marked with a red asterisk (*)

### Completeness Indicator

Below the pill selector is a progress bar showing configuration completeness:

```
████████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
60% Complete
```

**Color States:**
- **Red** (< 70%): Critical - Many required fields are missing
- **Orange** (70-99%): Warning - Some required fields are still needed
- **Green** (100%): Success - All required fields for the profile are complete

### Field Styling

Required fields are visually distinguished:

- **Red asterisk** (*) added to field label
- **Blue left border** on input field
- **Light blue background** on input field
- Disabled/unneeded fields remain grayed out

## Workflow

1. **Select a product** by clicking it in the sidebar → panel opens on the right
2. **Choose deployment profile** (Minimal or HA) using pill buttons
3. **Fill in required fields** marked with red asterisks
4. **Monitor completeness** via the progress bar
5. **Review YAML** in the preview section
6. **Save configuration** when completeness reaches 100%

## Configuration Persistence

- Configuration selections are environment-specific (dev, test, prod)
- Switching environments resets the profile to "Minimal"
- Configuration completeness is recalculated based on the current profile
- YAML preview updates in real-time as fields are populated

## Validation Rules

The editor validates that all required fields for the selected profile are populated before allowing save. Attempting to save an incomplete configuration shows a validation error:

```
Validation errors: Missing required fields: tls, affinity, backup
```

## Future Enhancements

Planned improvements to configuration profiles:

- Custom profile definitions per organization
- Profile templates with preset values
- Import/export configuration profiles
- Multi-region profile templates with geographic distribution
- Cost estimation per profile
- Compliance checklist per profile
