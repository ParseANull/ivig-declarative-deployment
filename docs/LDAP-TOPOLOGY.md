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

Before adding proxy or second-backend workloads, verify the IVD/SDS container
documentation or official startup scripts for:

- proxy image entrypoint and YAML configuration mount;
- proxy certificate and key naming;
- proxy Service and health endpoints;
- directory backend replication bootstrap;
- clean joining of a second backend;
- upgrade and failure behavior;
- supported backend count;
- backend affinity and failover configuration.

## Current chart gap

The inventory confirms only a proxy ConfigMap and one IVD backend workload.
It does not confirm replication, proxy startup, or a usable proxy certificate.
Implementation must remain blocked until that evidence is available.
