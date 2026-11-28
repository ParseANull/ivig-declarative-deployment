#!/bin/bash
# Copyright IBM Corp. 2026
# SPDX-License-Identifier: MIT

# We prepare Liberty's persistent configuration before the main container
# starts, injecting only credentials supplied through the Secret environment.
# Input: projected configuration and Secret environment; output: /tmp/export.
# Example: the StatefulSet invokes this script as its init container command.

# We enable command tracing only when the explicit debug switch is true.
DEBUG=${DEBUG_INIT:-"false"}
DEBUG=$(echo $DEBUG | awk '{ print tolower($1) }')
if [ "$DEBUG" = "true" ]; then
  set -x
fi

DATADIR="/opt/ibm/wlp/usr/servers/defaultServer/config/data"
DESTDIR="/tmp/export"

inject_ext_cred() {
  if [ "x${!1}" = "x" ]; then
    echo "Skipping injection of empty $1"
    return 3
  fi

  PATTERN=$2
  ENCRYPTED=$(/work/encryptionHelper.sh encrypt ${!1} | tr -d "\n")
  FILE=$3

  # PATTERN MUST be escaped upfront. ENCRYPTED will never contain ';'
  sed -i "s;\(${PATTERN}\).*\$;\1${ENCRYPTED};" ${DATADIR}/${FILE}
}

echo "Starting PRE-INIT script"

# We copy defaults into the writable runtime directory before substitution;
# this leaves the mounted ConfigMap immutable.
cp -rLv /tmp/isvgimks/* /tmp/isvgimdata/* ${DATADIR}/

# We prepare the keystore before credentials are encrypted into properties.
/work/init/setup-keystore.sh || echo "exit 7"

inject_ext_cred EXT_APPSERVER_PASSWORD 'enrole\.appServer\.systemUser\.credentials=' enRole.properties
inject_ext_cred EXT_ISIMSYSTEM_PASSWORD 'enrole\.appServer\.ejbuser\.credentials=' enRole.properties
inject_ext_cred EXT_DBADMIN_PASSWORD 'database\.db\.adminPwd=' enRoleDatabase.properties
inject_ext_cred EXT_DB_PASSWORD 'database\.db\.password=' enRoleDatabase.properties
inject_ext_cred EXT_LDAP_PASSWORD 'java\.naming\.security\.credentials=' enRoleLDAPConnection.properties
inject_ext_cred EXT_MAIL_PASSWORD 'mail\.smtp\.auth\.password=' enRoleMail.properties
inject_ext_cred EXT_OFFICE365_CLIENT_SECRET 'mail\.office365\.client\.secret=' enRoleMail.properties
inject_ext_cred EXT_EURBIND_PASSWORD 'enrole\.authentication\.registry\.bindPassword' enRoleAuthentication.properties

echo "Exporting KS and DATA"

# We clear the export directory because Kubernetes may reuse an emptyDir when
# an init container restarts inside the same Pod sandbox.
rm -rfv ${DESTDIR}/* # idempotency (edge case: emptyDir not wiped between runs)
cp -rLv ${DATADIR}/{encryptionKey.properties,keystore} /tmp/isvgimdata/* ${DESTDIR}/
cp -rLv ${DATADIR}/enRole{,Database,LDAPConnection,Mail}.properties ${DESTDIR}/

echo "Exiting PRE-INIT script"
