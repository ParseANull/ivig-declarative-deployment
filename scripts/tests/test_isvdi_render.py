"""Verify ISVDI chart rendering with default and overridden settings."""

import subprocess
from pathlib import Path

import pytest


CHART = Path(__file__).resolve().parents[2] / "smarterkit"
COMMON_ARGS = [
    "helm", "template", "ivig", str(CHART),
    "-f", str(CHART / "values-config.yaml"),
    "--show-only", "templates/isvdi/045-config-adapters.yaml",
    "--set", "general.install.deployIsvdi=true",
    "--set", "general.install.deployLdap=false",
    "--set", "general.install.deployDb=false",
    "--set-string", "REGCRED.auths.example.username=placeholder",
]
for name in (
    "LDAP_PASSWORD", "DB_PASSWORD", "DBADMIN_PASSWORD", "APPSERVER_PASSWORD",
    "ISIMSYSTEM_PASSWORD", "MQADMIN_PASSWORD", "MQLOCAL_PASSWORD", "MQSHARE_PASSWORD",
):
    COMMON_ARGS.extend(["--set-string", f"{name}=placeholder"])


@pytest.mark.parametrize(
    ("overrides", "expected"),
    [
        ([], ['root-level: "info"', '- "TLS12"', '- "TLS13"']),
        (["--set-json", "services.isvdi.config=null"], ['root-level: "info"']),
        (
            ["--set-string", "services.isvdi.config.logging.level=DEBUG",
             "--set", "services.isvdi.config.tlsProtocols={TLS13}",
             "--set-string", "services.isvdi.config.tlsAuthMode=ServerClientAuth",
             "--set-string", "services.isvdi.config.tlsCertLabel=custom",
             "--set", "services.isvdi.ports.object=42002"],
            ['root-level: "debug"', '- "TLS13"', 'auth: "ServerClientAuth"',
             'cert-label: "custom"', r"\142002/"],
        ),
    ],
)
def test_isvdi_configuration_renders(overrides, expected):
    result = subprocess.run(
        COMMON_ARGS + overrides, text=True, capture_output=True, check=False,
    )
    assert result.returncode == 0, result.stderr[-500:]
    for fragment in expected:
        assert fragment in result.stdout


def test_invalid_isvdi_configuration_is_not_treated_as_defaults():
    result = subprocess.run(
        COMMON_ARGS + ["--set-json", "services.isvdi.config=false"],
        text=True, capture_output=True, check=False,
    )
    assert result.returncode != 0
