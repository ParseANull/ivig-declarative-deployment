#!/bin/bash
# Copyright IBM Corp. 2026
# SPDX-License-Identifier: MIT

# We discover adapter initialization scripts from the ConfigMap mount first and
# the product solution directory second, then source each matching script.
# Example: add init-10-directory.sh under config/adapters/.

shopt -s nullglob
PREFIX="CALL ADAPTER INIT SCRIPTS:"

# We preserve the two-source order so project overrides run before any
# solution-local scripts that rely on them.
for DIR in "/home/isvdi/init" "/opt/IBM/svgadapters/timsol/scripts"; do
  cd "$DIR" 2>/dev/null || {
    echo "$PREFIX could not change to '$DIR', skipping."; continue
  }
  for S in {init,override}-*.sh; do
    echo "$PREFIX $S"
    ./"$S"
  done
done
