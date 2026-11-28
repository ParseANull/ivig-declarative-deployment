#!/bin/bash
# Copyright IBM Corp. 2026
# SPDX-License-Identifier: MIT

# We read the chart namespace, enabled components, and configured hostnames
# before asking cert-util.sh to prepare the matching certificate set.
# Example: ./cert-setup.sh
# Side effect: creates or renews files under config/certs.

cd $(dirname "${BASH_SOURCE[0]}" )

# We derive certificate inputs from the same values the chart will render.
echo "Extracting input from values.yaml and values-config.yaml..."

N="$(sed -n 's/^[[:space:]]*namespace:[[:space:]]*//p' values.yaml)"
I="$(sed -n 's/^[[:space:]]*deploy\(.*\):[[:space:]]*true/\1/p' values-config.yaml | sed 's/Db/pgsql/;s/Ldap/isvd/;s/I/i/' | paste -sd, -)"
H="$(sed -n '/^[[:space:]]*hostname:/,/^[[:space:]]*[[:alnum:]]/s/^[[:space:]]*-[[:space:]]*//p' values-config.yaml | paste -sd, -)"

echo "Setting up certificates..."

# We stop if certificate creation fails, so the final summary never suggests
# that an incomplete certificate set is ready to deploy.
./cert-util.sh --create ${N:+-n $N} ${H:+-f $H} ${I:+-i $I} && echo -e "Done.\n" || exit 1
./cert-util.sh --list
