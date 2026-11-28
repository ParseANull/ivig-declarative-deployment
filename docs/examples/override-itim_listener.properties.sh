#!/bin/bash
# Copyright IBM Corp. 2026
# SPDX-License-Identifier: MIT

# We override selected RMI Dispatcher properties before Directory Integrator
# starts. Copy this example to smarterkit/config/adapters to enable discovery.
# Example: ./override-itim_listener.properties.sh
# Side effect: edits itim_listener.properties inside the ISVDI container.

# We replace an existing property rather than append a duplicate, keeping the
# runtime's effective value unambiguous. Values must remain alphanumeric.
set_prop() {
    sed -i "s/^$1=.*$/$1=$2/" "/opt/IBM/TDI/itim_listener.properties"
}

# We leave defaults commented so copying this file changes only chosen settings.

#set_prop ALShutdownTimeout            300

#set_prop SearchResultSetSize          100
#set_prop SearchALUnusedTimeout        600
#set_prop SearchReaperThreadTimeOut    300

#set_prop ALCacheSize                  100
#set_prop AssemblylineCacheTimeout     600
set_prop  GlobalRunALCount             200
#set_prop MaxWaitingALcount            0

#set_prop ExecuteTestALTimeOut         0
#set_prop ExecuteSearchALTimeOut       0
#set_prop ExecuteAddALTimeOut          0
#set_prop ExecuteModifyALTimeOut       0
#set_prop ExecuteDeleteALTimeOut       0

#set_prop SleepAfterInterrupt          20
#set_prop FailTimeoutRequest           0
