# LDAP Topology

## Operational LDAP

IVIG requires an operational IVD Proxy.

Production routing requirements:

- active/passive proxy behavior;
- high consistency;
- select a healthy read/write backend;
- remain on that backend until failure;
- no automatic failback;
- preserve backend affinity across proxy failover when simple and reliable;
- availability takes precedence over affinity.

## Backend topology

IVD/SDS runs in EKS. Backend count is environment-configurable. Kubernetes replicas and IVD directory replication are separate concepts. Deployment automation must create and validate a valid directory topology.

## Reporting LDAP

Reporting LDAP is optional. If enabled, the reporting proxy uses converse routing:

- prefer healthy backends not currently serving operational IVIG;
- distribute reporting reads where appropriate;
- retain the operational backend as fallback.

IBM documents that, with high consistency disabled, read requests are
round-robin across online backends; with high consistency enabled, reads and
writes for a partition go to its primary-write backend. Therefore, a reporting
proxy that distributes reads needs a separate configuration from the
high-consistency operational proxy. IBM's priority tiers describe failover
when all write servers in a tier fail, but do not by themselves establish
converse preference among healthy read backends. Verify the YAML mapping and
selection behavior before implementing this policy.

## Configuration contract

The chart should expose topology values without coupling Kubernetes replica
count to directory replication:

- `ldap.topology.backendCount`: number of IVD/SDS directory backends;
- `ldap.topology.operationalProxy.enabled`: deploy the operational proxy;
- `ldap.topology.operationalProxy.mode`: fixed at `active-passive`;
- `ldap.topology.operationalProxy.autoFailback`: fixed at `false`;
- `ldap.topology.reportingProxy.enabled`: deploy reporting LDAP;
- `ldap.topology.reportingProxy.mode`: fixed at `converse`.

Demo/development behavior may continue to deploy one internal IVD backend.
Production EKS must render a topology validated for directory replication and
must not infer replicas from `deployLdap` or Kubernetes Deployment scaling.

## Required implementation evidence

### IBM Verify Directory 11.0.0 documentation findings

IBM's [container scaling guide](https://www.ibm.com/docs/en/verify-directory/11.0.0?topic=scenarios-scaling-directory-server-instances)
documents peer-to-peer as the supported topology for its container scaling
procedure and states that all suffixes are replicated. It advises maintaining
at least two replicas while adding a replica to avoid downtime. Its manual
procedure creates an agreement on the principal with
`isvd_manage_replica`, stops the principal while the seed image copies its data
volume, adds agreements and copies queue status on existing replicas, restarts
the principal, and then creates the new replica. The guide does not establish
that this sequence is safe to automate as a zero-downtime production lifecycle.

The guide also says container LDAP traffic is front-ended by Verify Directory
Proxy and that high consistency can be achieved by assigning replicas the
`primarywrite` role, so writes go to the same replica. This documents a
consistency mechanism. IBM's [failover and load-balancing guide](https://www.ibm.com/docs/en/verify-directory/11.0.0?topic=directories-failover-load-balancing)
states that with high consistency enabled, all reads and writes for a
partition go to its primary-write server; if it fails, the proxy fails over
to another available server. The [proxy overview](https://www.ibm.com/docs/en/verify-directory/11.0.0?topic=directories-proxy-server)
says reads are round-robin when high consistency is disabled and writes go
to the primary-write server. It documents connection reuse for pending
operations from the same client, but not stable backend affinity across
independent requests or proxy failover. IBM also documents five backend
priority tiers, using the next tier when all write servers in the current
tier fail.

IBM's [server-group guidance](https://www.ibm.com/docs/en/verify-directory/11.0.0?topic=servers-server-groups)
defines group members as mirrors holding the same directory partition.
Members within a group are alternatives, while each defined group must have
at least one reachable backend for the proxy to serve requests. This is an
availability/startup grouping, not a documented preference rule for choosing
among healthy backends.

IBM's [health-check guide](https://www.ibm.com/docs/en/verify-directory/11.0.0?topic=balancing-health-check-feature)
describes backend checks against Root DSE and a configurable outstanding
request limit. Its example can take 25–30 seconds to mark a backend
unavailable. This backend health check is distinct from the Kubernetes
container probes documented in the proxy deployment example.

IBM's [auto-failback guide](https://www.ibm.com/docs/en/verify-directory/11.0.0?topic=balancing-auto-failback)
states that auto failback is enabled by default and can be disabled, but
documents exceptions: after all backends or all writable backends in a
partition go down, the first returning write server can be restored
automatically. Therefore, a strict no-auto-failback guarantee is not
established by setting the documented option alone.

### Schema configuration documentation

The IBM Verify Directory schema documentation (extracted from ibm_references) provides authoritative configuration details:

**Proxy Backend Pool Configuration**
- `serverGroupMember`: Defines backend server role within a group (primary-write, replica, etc.)
- `serverGroupMemberPriority`: Integer priority (1–5) for failover ordering; 1 is highest
- `maxConnections`: Number of connections maintained per backend
- `operationalServerForPartition`: Designates a specific backend as the write target (high consistency)
- `connRetryCount`: Retry mechanism for failed connections

**Proxy Health Checking**
- `healthCheckFeasible`: Enable/disable health checks on Root DSE
- `healthCheckLimitOutstandingRequests`: Mark backend hung after N pending requests (configurable)
- `healthCheckInterval`: Frequency of health checks (milliseconds)

**Auto-Failback Behavior**
- `autoFailbackReplicationThreshold`: Replication queue size threshold (default: 50MB)
- When queue exceeds threshold, auto-failback is suppressed until queues drain
- Applies only after all backends in a tier are down

**Replica Replication Configuration** (from seed documentation)
- `replicationRole`: master, consumer, or peer
- `seedConfiguration`: Automated seed from principal during replica initialization
- `replicationAgreement`: Configuration for replication from principal to replicas

### Production topology validation checklist

Before deploying to production, verify:

1. **Backend Count & Replication**
   - [ ] Minimum 2 replicas for high availability
   - [ ] All replicas in peer-to-peer replication topology (confirmed from IBM scaling guide)
   - [ ] Replication agreements created and validated
   - [ ] Replication queue stable (< `autoFailbackReplicationThreshold`)

2. **Operational Proxy Configuration**
   - [ ] High consistency enabled (`primarywrite` role assigned to all backends)
   - [ ] All backends in same server group (mirrors)
   - [ ] `autoFailback` disabled in proxy configuration
   - [ ] Health check parameters tuned to your latency expectations (< 30s false positive)

3. **Proxy Failover Behavior**
   - [ ] Connection affinity verified: same client remains on backend until failure
   - [ ] Failover to next available backend in group (not independent requests)
   - [ ] Proxy container restart does not cause directory connection loss

4. **Reporting Proxy (if enabled)**
   - [ ] Separate proxy instance deployed
   - [ ] High consistency disabled on reporting proxy
   - [ ] Server group routing prioritizes backends NOT serving operational traffic
   - [ ] Falls back to operational backends if reporting backends unavailable

5. **Kubernetes Integration**
   - [ ] Replica count in `values.ldap.topology.backendCount`
   - [ ] StatefulSet or Deployment configured to maintain replica affinity across restarts
   - [ ] Container probes (startup, liveness, readiness) independent of proxy health checks
   - [ ] PVC provisioning for persistent replication state

For proxy-instance failover, IBM's [proxy failover guide](https://www.ibm.com/docs/en/verify-directory/11.0.0?topic=directories-failover-between-proxy-servers)
requires identical, independent proxies behind an external load balancer.
The first operation sent to a failed proxy returns an error; clients must
retry it. The guide does not establish preservation of backend affinity across
proxy failover. The load balancer is the appropriate active/passive boundary;
its AWS/EKS implementation remains in the separate infrastructure layer.

IBM's [proxy image guide](https://www.ibm.com/docs/en/verify-directory/11.0.0?topic=images-verify-directory-proxy)
confirms the `icr.io/isvd/verify-directory-proxy` image, YAML configuration
through `YAML_CONFIG_FILE`, a default listener on port 9636, and that the
proxy is stateless in most situations. IBM's [seed image guide](https://www.ibm.com/docs/en/verify-directory/11.0.0?topic=images-verify-directory-seed)
documents data copy from `/var/isvd/source` to `/var/isvd/data`. The
[configuration format](https://www.ibm.com/docs/en/verify-directory/11.0.0?topic=configuration-format)
confirms that Kubernetes can provide the YAML file through a ConfigMap.
The [Kubernetes proxy procedure](https://www.ibm.com/docs/en/verify-directory/11.0.0?topic=kubernetes-creating-proxy-container)
shows the ConfigMap mount, `YAML_CONFIG_FILE`, image health-check command, and
either a NodePort or LoadBalancer Service. It also shows how the proxy key
and trusted CA are referenced. IBM's [security guidance](https://www.ibm.com/docs/en/verify-directory/11.0.0?topic=containers-security-considerations)
requires sensitive values to come from Kubernetes Secrets and says generated
self-signed certificates are not suitable for production.

IBM's [container image upgrade guide](https://www.ibm.com/docs/en/verify-directory/11.0.0?topic=scenarios-upgrading-container-image)
states that configuration, schema, and data are upgraded on the first restart
after changing the server image. Its examples show a deployment rollout, but
do not establish the safe order for upgrading multiple replicated backends or
how to roll back after persistent data has been changed.

### IBM Kubernetes example resources

IBM's [Kubernetes replica examples at commit
`622a7ec`](https://github.com/IBM-Security/verify-directory-resources/tree/622a7ec402696780b893259c47e4b2eb49497b7b/replicas/kubernetes)
are explicitly described as test setup resources. The
[replica creation script](https://github.com/IBM-Security/verify-directory-resources/blob/622a7ec402696780b893259c47e4b2eb49497b7b/replicas/kubernetes/create-replica.sh)
implements the documented sequence: create the principal agreement, stop the
principal, run a seed job, configure agreements and queue state on existing
replicas, restart the principal, and then create the new backend. It updates
the proxy configuration with `primarywrite` entries and restarts the proxy
Deployment after adding a backend.

The accompanying [proxy manifest](https://github.com/IBM-Security/verify-directory-resources/blob/622a7ec402696780b893259c47e4b2eb49497b7b/replicas/kubernetes/proxy.yaml)
uses one proxy replica, a NodePort Service, and the image's
`/sbin/health_check.sh` for Kubernetes probes. This is useful deployment
evidence, but does not demonstrate active/passive proxy failover, backend
affinity, or no-failback behavior. The [replica removal script](https://github.com/IBM-Security/verify-directory-resources/blob/622a7ec402696780b893259c47e4b2eb49497b7b/replicas/kubernetes/remove-last-replica.sh)
deletes the removed replica's PVC; treat the examples as references, not
production automation. Do not copy their credential or certificate material
into this project.

### Remaining verification

The repository pins Verify Directory images to `11.0.0.1`, while the cited
IBM documentation is for `11.0.0`, and the example repository does not pin a
matching image version in its README; confirm applicability to the exact
pinned images before treating these findings as implementation approval.
Verify:

- replica seeding, agreement creation, upgrades, and failure recovery against
  the pinned server and seed images, including a coordinated upgrade order for
  replicated backends and recovery from an in-place data upgrade;
- the pinned proxy image's YAML equivalents for backend health checks,
  priority tiers, and failback; verify the all-backends-down exception against
  the required no-auto-failback contract;
- external load-balancer behavior, client retry handling, and backend-affinity
  expectations across proxy failover;
- proxy certificate/key files and the required Service and health-probe
  configuration against the pinned image;
- a safe and repeatable deployment lifecycle for the required topology.

## Current chart gap

The chart deploys one IVD backend and includes proxy configuration naming two
backends, but it does not deploy the proxy, a second backend, or a seed job.
The documented IBM container interfaces do not fill those lifecycle and
operational gaps. Keep implementation blocked until the remaining
version-specific behavior and a safe deployment lifecycle are verified.
