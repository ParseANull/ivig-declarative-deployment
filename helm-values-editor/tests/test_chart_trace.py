"""Trace synthetic editor overrides into the real Helm chart without deployment."""

import subprocess

import yaml
from pytest_bdd import given, scenarios, then, when


scenarios("features/chart_trace.feature")


def render(chart, values, *templates):
    command = [
        "helm", "template", "ivig", str(chart),
        "-f", str(chart / "values-config.yaml"), "-f", str(values),
        "--set-json", 'services.isvd.config={"auditOperations":{}}',
        "--set-json", "services.isvdseed.config={}",
        "--set-json", "services.isvdproxy.config={}",
        "--set-string", "services.isvd.auditlog=false",
        "--set-string", "services.isvdproxy.auditlog=false",
        "--set", "services.isvdproxy.ports.ldapsproxy=1636",
        "--set-string", "REGCRED.auths.example.username=placeholder",
    ]
    for name in (
        "LDAP_PASSWORD", "DB_PASSWORD", "DBADMIN_PASSWORD", "APPSERVER_PASSWORD",
        "ISIMSYSTEM_PASSWORD", "MQADMIN_PASSWORD", "MQLOCAL_PASSWORD", "MQSHARE_PASSWORD",
    ):
        command.extend(["--set-string", f"{name}=placeholder"])
    for template in templates:
        command.extend(["--show-only", template])
    result = subprocess.run(command, capture_output=True, text=True, check=False)
    assert result.returncode == 0, result.stderr[-1500:]
    return [document for document in yaml.safe_load_all(result.stdout) if document]


@given("the real chart editor is open")
def open_real_chart(real_editor):
    page, url, _ = real_editor
    page.goto(url)
    page.get_by_label("Application replicas").wait_for()


@when("I configure application, integrator and directory values")
def configure_components(real_editor):
    page = real_editor[0]
    page.get_by_label("Application replicas").fill("3")
    page.get_by_label("HTTPS port").fill("9444")
    page.get_by_role("button", name="Directory Integrator: Applicable").click()
    page.get_by_label("Dispatcher replicas").fill("2")
    page.get_by_label("Dispatcher object port").fill("42002")
    page.get_by_role("button", name="IVD Directory: Target only; chart enabled").click()
    page.get_by_label("Root suffix").fill("dc=example")


@when("I save the real chart draft")
def save(real_editor):
    page = real_editor[0]
    page.get_by_role("button", name="Review & save").click()
    page.get_by_role("dialog").get_by_role("button", name="Save override").click()
    page.get_by_text("Environment override saved", exact=False).wait_for()


@then("the saved values reach their Helm workload and IBM directory configuration")
def assert_rendered(real_editor, real_chart):
    values = yaml.safe_load(real_editor[2].read_text(encoding="utf-8"))
    assert values["services"]["isvgim"]["config"]["replicas"] == 3
    assert values["services"]["isvgim"]["ports"]["https"] == 9444
    assert values["services"]["isvdi"]["replicas"] == 2
    assert values["services"]["isvdi"]["ports"]["object"] == 42002
    assert values["services"]["isvd"]["rootSuffix"] == "dc=example"
    documents = render(
        real_chart, real_editor[2], "templates/300-statefulset-isvgim.yaml",
        "templates/isvdi/225-deployment-isvdi.yaml",
        "templates/isvdi/045-config-adapters.yaml",
        "templates/ldap/025-config-isvgimldap.yaml",
    )
    workload = next(doc for doc in documents if doc["kind"] == "StatefulSet")
    assert workload["spec"]["replicas"] == 3
    containers = workload["spec"]["template"]["spec"]["containers"]
    assert any(port["containerPort"] == 9444 for item in containers for port in item.get("ports", []))
    integrator = next(doc for doc in documents if doc["kind"] == "Deployment")
    assert integrator["spec"]["replicas"] == 2
    ports = integrator["spec"]["template"]["spec"]["containers"][0]["ports"]
    assert next(port["containerPort"] for port in ports if port["name"] == "object") == 42002
    adapters = next(doc for doc in documents if doc["metadata"]["name"] == "isvgimsdi")
    assert r"\142002/" in adapters["data"]["setHostname.sh"]
    directory = next(doc for doc in documents if doc["metadata"]["name"] == "isvgimldap")
    config = yaml.safe_load(directory["data"]["ldap_config.yaml"])
    assert config["server"]["suffixes"][0]["dn"] == "dc=example"
    # We check the documented enum as well as the expected configured protocols.
    protocols = config["general"]["ssl"]["protocols"]
    assert protocols == ["TLS12", "TLS13"]
    assert set(protocols) <= {"SSLV3", "TLS10", "TLS11", "TLS12", "TLS13"}


@when("I illustrate six HA directory backends and reporting")
def illustrate_topology(real_editor):
    page = real_editor[0]
    page.get_by_role("button", name="High availability", exact=True).click()
    page.get_by_role("button", name="Apply to draft").click()
    for expected in range(3, 7):
        page.get_by_role("button", name="Add IVD Directory target").click()
        assert page.locator(".directory-target").count() == expected
    assert page.get_by_role("button", name="Add IVD Directory target").is_disabled()
    page.get_by_role("button", name="IVD Directory: Target only; chart enabled").click()
    page.get_by_text("Reporting proxy target", exact=True).click()
    assert page.locator(".reporting-fallback").count() == 1


@then("the override is unchanged and the chart still defines one directory backend")
def topology_is_not_deployed(real_editor, real_chart):
    assert real_editor[2].read_text(encoding="utf-8") == "# Keep this comment\nunrelated:\n  custom: original\n"
    documents = render(real_chart, real_editor[2], "templates/ldap/205-deployment-isvd.yaml")
    assert len(documents) == 1
    assert documents[0]["spec"]["replicas"] == 1


@then("unverified messaging and standalone integration remain non-editable")
def unverified_components(real_editor):
    page = real_editor[0]
    page.get_by_role("button", name="Standalone endpoint: Not mapped; VERIFY").click()
    assert page.get_by_text("No verified editable values for this component.").is_visible()
    page.get_by_role("button", name="IBM MQ: Applicable").click()
    assert page.get_by_text("No verified editable values for this component.").is_visible()


@when("I configure synthetic external database and LDAP endpoints")
def external_endpoints(real_editor):
    page = real_editor[0]
    page.get_by_role("button", name="Operational IVD Proxy: Required; chart render blocked").click()
    page.get_by_label("IVIG LDAP host").fill("proxy.example.test")
    page.get_by_label("IVIG LDAP port").fill("1636")
    page.get_by_role("button", name="PostgreSQL / Aurora: Applicable").click()
    page.get_by_text("Deploy internal database", exact=True).click()
    page.get_by_label("External database host").fill("db.example.test")
    page.get_by_label("External database port").fill("5432")
    page.get_by_label("Database name").fill("testivig")


@then("the saved endpoints reach the IVIG property files")
def rendered_endpoints(real_editor, real_chart):
    values = yaml.safe_load(real_editor[2].read_text(encoding="utf-8"))
    assert values["general"]["install"]["deployDb"] is False
    assert values["ldap"]["ldapserver.ip"] == "proxy.example.test"
    assert values["db"]["ip"] == "db.example.test"
    documents = render(real_chart, real_editor[2], "templates/017-config-isvgimdata2.yaml")
    data = documents[0]["data"]
    assert "ldap://proxy.example.test:1636" in data["enRoleLDAPConnection.properties"]
    assert "db.example.test:5432/testivig" in data["enRoleDatabase.properties"]
