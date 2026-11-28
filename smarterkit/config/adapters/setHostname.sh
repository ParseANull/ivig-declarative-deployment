#!/bin/bash
# Copyright IBM Corp. 2026
# SPDX-License-Identifier: MIT

# We derive the dispatcher hostname from the Pod IP so RMI advertises an
# address reachable inside the namespace rather than a loopback/container name.
# Example: the chart mounts this script through config/adapters.
HOST=$(echo $POD_IP | cut -d '=' -f 2 | tr '.' '-')
sed -i "s/\(MIXEDMODE_FLAG\)/\1 -Djava.rmi.server.hostname=${HOST}.{{ .Values.namespace }}.pod.cluster.local/" /opt/IBM/TDI/ibmdisrv
# We keep the dispatcher object port synchronized with the Helm service port.
sed -i "s/\(objectPort=\).*/\1{{ .Values.services.isvdi.ports.object }}/" /home/isvdi/solution.properties
