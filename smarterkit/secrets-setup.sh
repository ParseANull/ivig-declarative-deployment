#!/bin/bash
# Copyright IBM Corp. 2026
# SPDX-License-Identifier: MIT

# We generate chart-compatible local secrets for development bootstrap, not
# production credential management.
# Example: ./secrets-setup.sh
# Side effect: creates secrets.yaml; it must stay out of version control.

OUTPUT="./secrets.yaml"

# We keep secret generation in one helper so each credential uses the same
# cryptographic random source and encoding.
rnd_b64() {
  openssl rand -base64 12 # We encode 12 random bytes as 16 base64 characters.
}

# We anchor the output beside this script so invocation from another directory
# still creates the expected chart secrets file in the same location.
cd $(dirname "${BASH_SOURCE[0]}" )
# We refuse to replace an existing file so a rerun cannot silently rotate
# credentials that may already be in use.
[ -f $OUTPUT ] && echo "Found $OUTPUT, not generating new secrets." && exit 1

echo "Generating random secrets..."

# We reject passwords with fewer than two letters, fewer than two non-letters,
# or three identical consecutive characters, then retry until the policy passes.
while true; do
    LDAPPW=$(rnd_b64)
    grep -qE '^[^a-zA-Z]*[a-zA-Z]?[^a-zA-Z]*$|^[a-zA-Z]*[^a-zA-Z]?[a-zA-Z]*$|(.)\1{2}' <<< $LDAPPW || break
done

DBPW=$(rnd_b64)

# We write the values in the exact names consumed by the chart's Secret
# templates, keeping plaintext confined to this ignored local file.
cat <<EOF >> $OUTPUT
MQLOCAL_PASSWORD: $(rnd_b64)
MQSHARE_PASSWORD: $(rnd_b64)
MQADMIN_PASSWORD: $(rnd_b64)
LDAP_PASSWORD: $LDAPPW
DB_PASSWORD: $DBPW
DBADMIN_PASSWORD: $DBPW
APPSERVER_PASSWORD: $(rnd_b64)
ISIMSYSTEM_PASSWORD: $(rnd_b64)
LIBERTYMETRICS_PASSWORD: $(rnd_b64)
MAIL_PASSWORD: $(rnd_b64)
OFFICE365_CLIENT_SECRET: $(rnd_b64)
# OIDC_ISC_CLIENTID: iscuser
OIDC_ISC_SECRET: $(rnd_b64)
# OIDC_REST_CLIENTID: restuser
OIDC_REST_SECRET: $(rnd_b64)
# OIDC_ADMINCONSOLE_CLIENTID: adminuser
OIDC_ADMINCONSOLE_SECRET: $(rnd_b64)
EURBIND_PASSWORD: $(rnd_b64)
ITIMCIPHER_KEY: $(openssl rand -base64 16)
EOF

echo "Done."
