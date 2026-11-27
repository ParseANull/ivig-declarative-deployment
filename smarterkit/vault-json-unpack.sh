#!/bin/bash
# Copyright IBM Corp. 2026
# SPDX-License-Identifier: MIT

# We unpack a flat JSON object from STDIN into files in the current directory.
# Example: cat vault-export.json | vault-json-unpack.sh
# We strip path components to prevent directory traversal; matching files are
# overwritten, so we run this in a dedicated working directory.

jq -ej '
  if type != "object" then
    error("Error: Input JSON must be a flat dictionary object.")
  else
    to_entries[]
    | .key, "\u0000", .value, "\u0000"
  end
' |
while
  IFS= read -r -d '' KEY &&
  IFS= read -r -d '' VALUE
do
  # We keep payload values on STDOUT-free file writes and progress on STDERR,
  # allowing the input/output stream to remain scriptable.
  echo "Writing to ${KEY##*/}" >&2
  printf '%s' "$VALUE" > "${KEY##*/}"
done

