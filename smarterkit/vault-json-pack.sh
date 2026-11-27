#!/bin/bash
# Copyright IBM Corp. 2026
# SPDX-License-Identifier: MIT

# We pack named files into a flat JSON object for import into Vault.
# Example: vault-json-pack.sh mq.* isvgimRootCA.crt | vault kv put certs/mq -
# Input: file paths or shell-expanded globs. Output: JSON on STDOUT.
# If basenames collide, the first file wins.
#
# We remember that Vault limits a secret to 1 MiB; realistic certificate
# bundles remain below that limit, but unusually large inputs may exceed it.
#
# example: vault-json-pack.sh mq.* isvgim*CA.crt | vault kv put certs/mqcerts -

ARGS=()

for FILE in "$@"; do
  if [[ -f "$FILE" ]]; then
    # We key each entry by basename so Vault exports can be unpacked in a
    # working directory without recreating the original directory tree.
    ARGS+=(--rawfile "${FILE##*/}" "$FILE")
  fi
done

jq -n "${ARGS[@]}" '$ARGS.named'

