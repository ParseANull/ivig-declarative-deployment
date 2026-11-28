"""Verify editor interactions against an isolated chart, not live values."""

import json
import urllib.error
import urllib.request

def load(editor):
    page, url, _ = editor
    page.goto(url)
    page.get_by_role("button", name="IVIG / Liberty: Application pods: 1").wait_for()
    return page


def test_yaml_outline_selects_component_and_theme_persists(editor):
    page = load(editor)
    page.get_by_role("button", name="Dark theme").click()
    second_page = page.context.new_page()
    second_page.goto(editor[1])
    assert second_page.get_by_role("button", name="Light theme").is_visible()
    second_page.reload()
    assert second_page.get_by_role("button", name="Light theme").is_visible()
    second_page.close()
    page.get_by_role("button", name="Enable Directory Integrator").click()
    page.get_by_role("button", name="deployIsvdi: true").click()
    assert page.get_by_role("heading", name="Directory Integrator").is_visible()


def test_inactive_swimlane_and_panel_controls(editor):
    page = load(editor)
    integrator = page.get_by_role("button", name="Directory Integrator: Not deployed by chart")
    assert "inactive" in integrator.get_attribute("class")
    proxy = page.get_by_role("button", name="Operational IVD Proxy: Required; chart render blocked")
    assert "gap" in proxy.get_attribute("class")
    assert "inactive" not in proxy.get_attribute("class")
    page.get_by_role("button", name="Close configuration panel").click()
    assert not page.get_by_label("YAML configuration panel").is_visible()
    page.get_by_role("button", name="Open configuration").click()
    assert page.get_by_label("YAML configuration panel").is_visible()
    page.get_by_role("button", name="Unpin").click()
    assert page.get_by_role("button", name="Pin").is_visible()


def test_missing_external_database_values_are_visible(editor):
    page = load(editor)
    page.get_by_role("button", name="PostgreSQL / Aurora: Applicable").click()
    page.get_by_text("Deploy internal database", exact=True).click()
    assert page.get_by_text("Required for an external database.").count() == 2
    assert page.get_by_role("button", name="Review & save").is_disabled()
    assert page.get_by_role("button", name="PostgreSQL / Aurora: 2 needs attention").is_visible()
    page.get_by_label("Explicit JDBC URL (no credentials)").fill("jdbc:postgresql://db.example:5432/ivig")
    assert page.get_by_text("Required for an external database.").count() == 0
    assert page.get_by_role("button", name="Review & save").is_enabled()


def test_external_change_and_sensitive_yaml_are_rejected(editor):
    page, url, values = editor
    load(editor)
    data = json.loads(urllib.request.urlopen(f"{url}/api/workspaces/dev").read())
    values.write_text("# Changed by another process\n", encoding="utf-8")

    def put(raw, version):
        body = json.dumps({"raw": raw, "version": version}).encode()
        request = urllib.request.Request(
            f"{url}/api/workspaces/dev", data=body, method="PUT",
            headers={"Content-Type": "application/json"},
        )
        try:
            urllib.request.urlopen(request)
        except urllib.error.HTTPError as error:
            return error.code
        raise AssertionError("Unexpected successful save")

    assert put("services: {}\n", data["version"]) == 409
    assert put("db:\n  password: do-not-save\n", data["version"]) == 422
    assert put("services:\n  isvgim:\n    config:\n      replicas: -1\n", data["version"]) == 422
    assert values.read_text(encoding="utf-8") == "# Changed by another process\n"


def test_mobile_layout_and_keyboard_selection(editor):
    page = load(editor)
    page.set_viewport_size({"width": 390, "height": 844})
    node = page.get_by_role("button", name="PostgreSQL / Aurora: Applicable")
    node.focus()
    page.keyboard.press("Enter")
    assert page.get_by_role("heading", name="PostgreSQL / Aurora").is_visible()
    assert page.get_by_label("YAML configuration panel").is_visible()


def test_cancel_profile_proposal_keeps_draft_unchanged(editor):
    page = load(editor)
    page.get_by_role("button", name="High availability", exact=True).click()
    page.get_by_role("dialog").get_by_role("button", name="Cancel").click()
    assert page.get_by_role("button", name="Minimal", exact=True).get_attribute("aria-pressed") == "true"
    assert page.get_by_label("Application replicas").input_value() == "1"
    assert page.get_by_text("No unsaved changes").is_visible()


def test_environment_switch_requires_discard_confirmation(editor):
    page, _, values = editor
    other_values = values.with_name("values-test.yaml")
    other_values.write_text("unrelated: test\n", encoding="utf-8")
    load(editor)
    page.get_by_label("Application replicas").fill("3")
    page.once("dialog", lambda dialog: dialog.dismiss())
    page.get_by_label("Environment", exact=True).select_option("test")
    assert page.get_by_label("Environment", exact=True).input_value() == "dev"
    assert page.get_by_label("Application replicas").input_value() == "3"
    page.once("dialog", lambda dialog: dialog.accept())
    page.get_by_label("Environment", exact=True).select_option("test")
    page.get_by_text("No unsaved changes").wait_for()
    assert page.get_by_label("Environment", exact=True).input_value() == "test"
    assert page.get_by_label("Application replicas").input_value() == "1"
    assert values.read_text(encoding="utf-8") == "# Keep this comment\nunrelated:\n  custom: original\n"


def test_guided_edit_preserves_literal_dotted_key(editor):
    page, _, values = editor
    values.write_text(
        "# Directory override\nldap:\n  ldapserver.ip: old.example\n  ldapserver:\n    ip: unrelated.example\n",
        encoding="utf-8",
    )
    load(editor)
    page.get_by_role("button", name="Operational IVD Proxy: Required; chart render blocked").click()
    page.get_by_label("IVIG LDAP host").fill("new.example")
    page.get_by_role("button", name="Review & save").click()
    page.get_by_role("dialog").get_by_role("button", name="Save override").click()
    page.get_by_text("Environment override saved", exact=False).wait_for()
    text = values.read_text(encoding="utf-8")
    assert "# Directory override" in text
    assert "ldapserver.ip: new.example" in text
    assert "ip: unrelated.example" in text


def test_topology_targets_are_local_to_each_environment(editor):
    page, _, values = editor
    values.with_name("values-test.yaml").write_text("unrelated: test\n", encoding="utf-8")
    load(editor)
    page.get_by_role("button", name="IVD Directory: Target only; chart enabled").click()
    page.get_by_text("Reporting proxy target", exact=True).click()
    assert page.get_by_label("Reporting proxy target").get_attribute("aria-checked") == "true"
    page.get_by_label("Environment", exact=True).select_option("test")
    page.get_by_text("No unsaved changes").wait_for()
    assert page.get_by_label("Reporting proxy target").get_attribute("aria-checked") == "false"
    page.get_by_label("Environment", exact=True).select_option("dev")
    page.get_by_text("No unsaved changes").wait_for()
    assert page.get_by_label("Reporting proxy target").get_attribute("aria-checked") == "true"
    page.get_by_text("Reporting proxy target", exact=True).click()
    assert page.locator(".reporting-connection").count() == 0
    assert values.read_text(encoding="utf-8") == "# Keep this comment\nunrelated:\n  custom: original\n"


def test_diagram_add_controls_respect_topology_and_draft_limits(editor):
    page, _, _ = editor
    load(editor)
    assert page.get_by_role("button", name="Add Directory Integrator replica").is_disabled()
    page.evaluate(
        """() => localStorage.setItem('editor-topology-dev', JSON.stringify({
          haBackends: 6, reporting: false
        }))"""
    )
    page.reload()
    page.get_by_role("button", name="High availability", exact=True).click()
    page.get_by_role("button", name="Apply to draft").click()
    directory_add = page.get_by_role("button", name="Add IVD Directory target")
    assert page.locator(".directory-target").count() == 6
    assert directory_add.is_disabled()
    assert directory_add.get_attribute("title") == "Maximum directory targets reached"
    page.get_by_role("button", name="Raw YAML").click()
    page.locator("#raw-yaml").fill("invalid: [")
    assert page.get_by_role("button", name="Add IVIG / Liberty replica").is_disabled()


def test_existing_topology_above_new_limit_is_preserved(editor):
    page = load(editor)
    page.evaluate("""() => localStorage.setItem('editor-topology-dev',
        JSON.stringify({haBackends: 7, reporting: true}))""")
    page.reload()
    page.get_by_role("button", name="High availability", exact=True).click()
    page.get_by_role("button", name="Apply to draft").click()
    assert page.locator(".directory-target").count() == 7
    assert page.get_by_role("button", name="Add IVD Directory target").is_disabled()
    page.get_by_role("button", name="IVD Directory: Target only; chart enabled").click()
    assert page.get_by_text("Previously saved target exceeds the new limit", exact=False).is_visible()
    assert json.loads(page.evaluate("localStorage.getItem('editor-topology-dev')")) == {
        "haBackends": 7, "reporting": True,
    }
    page.get_by_role("button", name="Remove backend").click()
    assert page.locator(".directory-target").count() == 6
    assert json.loads(page.evaluate("localStorage.getItem('editor-topology-dev')")) == {
        "haBackends": 6, "reporting": True,
    }
