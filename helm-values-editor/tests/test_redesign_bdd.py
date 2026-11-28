"""Exercise the redesigned editor against an isolated chart fixture."""

from pytest_bdd import given, scenarios, then, when


scenarios("features/editor_redesign.feature")


@given("the editor is open with a minimal environment")
def open_editor(editor):
    page, url, _ = editor
    page.goto(url)
    page.get_by_role("button", name="IVIG / Liberty: Application pods: 1").wait_for()


@when("I preview the high availability profile")
def preview_ha(editor):
    editor[0].get_by_role("button", name="High availability", exact=True).click()


@then("the profile proposal does not change the YAML")
def proposal_is_a_preview(editor):
    page, _, values = editor
    assert "replicas" not in values.read_text(encoding="utf-8")
    assert page.get_by_role("dialog").get_by_text("from 1 to 2", exact=False).is_visible()


@when("I apply the profile proposal")
def apply_ha(editor):
    editor[0].get_by_role("button", name="Apply to draft").click()


@then("the diagram and YAML show two application replicas")
def ha_changes_draft(editor):
    page = editor[0]
    assert page.get_by_role("button", name="IVIG / Liberty: Application pods: 2").is_visible()
    assert page.locator("svg .replica-marker").count() == 2
    assert page.get_by_label("Application replicas").input_value() == "2"
    page.get_by_role("button", name="Raw YAML").click()
    assert "replicas: 2" in page.locator("#raw-yaml").input_value()


@then("the environment file has not been saved")
def file_unchanged(editor):
    assert editor[2].read_text(encoding="utf-8") == "# Keep this comment\nunrelated:\n  custom: original\n"


@when("I enable the directory integrator from the diagram")
def enable_integrator(editor):
    editor[0].get_by_role("button", name="Enable Directory Integrator").click()


@then("the integrator setting is enabled in the YAML panel")
def integrator_in_yaml(editor):
    page = editor[0]
    page.get_by_role("button", name="Directory Integrator: Applicable").click()
    assert page.get_by_label("Deploy ISVDI").is_checked()
    page.get_by_role("button", name="Raw YAML").click()
    assert "deployIsvdi: true" in page.locator("#raw-yaml").input_value()


@when("I enter an invalid dispatcher object port")
def invalid_dispatcher_port(editor):
    page = editor[0]
    page.get_by_role("button", name="Directory Integrator: Applicable").click()
    assert page.get_by_label("Dispatcher object port").input_value() == "42001"
    page.get_by_label("Dispatcher object port").fill("65536")


@then("the editor reports an invalid port and disables saving")
def invalid_dispatcher_port_blocks_save(editor):
    page = editor[0]
    assert page.get_by_text("Enter an integer from 1 to 65535.").is_visible()
    assert page.get_by_role("button", name="Review & save").is_disabled()


@when("I enter a valid dispatcher object port")
def valid_dispatcher_port(editor):
    editor[0].get_by_label("Dispatcher object port").fill("42002")


@then("the override preserves unrelated content and the new object port")
def saved_dispatcher_port(editor):
    text = editor[2].read_text(encoding="utf-8")
    assert "# Keep this comment" in text
    assert "custom: original" in text
    assert "object: 42002" in text


@then("the tiers appear as vertical columns from access to data")
def vertical_tiers(editor):
    lanes = editor[0].locator("svg.architecture rect.lane")
    assert lanes.count() == 6
    boxes = [lanes.nth(index).bounding_box() for index in range(lanes.count())]
    assert all(box["height"] > box["width"] for box in boxes)
    assert all(left["x"] < right["x"] for left, right in zip(boxes, boxes[1:]))
    assert max(box["y"] for box in boxes) - min(box["y"] for box in boxes) < 1


@then("integration and messaging have separate tiers")
def separate_integration_and_messaging(editor):
    diagram = editor[0].locator("svg.architecture")
    labels = diagram.locator(".lane-label").all_text_contents()
    assert labels == ["Access", "Application", "Integration", "Messaging", "Directory", "Data"]
    integration = diagram.locator("rect.lane").nth(2).bounding_box()
    messaging = diagram.locator("rect.lane").nth(3).bounding_box()
    integrator = diagram.get_by_role("button", name="Directory Integrator: Not deployed by chart").bounding_box()
    mq = diagram.get_by_role("button", name="IBM MQ: Applicable").bounding_box()
    assert integration["x"] < integrator["x"] < integration["x"] + integration["width"]
    assert messaging["x"] < mq["x"] < messaging["x"] + messaging["width"]


@then("the integration tier has RMI and standalone endpoint partitions")
def integration_partitions(editor):
    diagram = editor[0].locator("svg.architecture")
    assert diagram.locator(".partition-label").all_text_contents() == ["RMI endpoint", "Standalone endpoint"]
    partitions = diagram.locator("rect.lane-partition")
    rmi, standalone = [partitions.nth(index).bounding_box() for index in range(2)]
    integrator = diagram.get_by_role("button", name="Directory Integrator: Not deployed by chart").bounding_box()
    standalone_node = diagram.get_by_role("button", name="Standalone endpoint: Not mapped; VERIFY").bounding_box()
    assert rmi["y"] < integrator["y"] < rmi["y"] + rmi["height"]
    assert standalone["y"] < standalone_node["y"] < standalone["y"] + standalone["height"]


@when("I select the standalone integration endpoint")
def select_standalone(editor):
    page = editor[0]
    node = page.get_by_role("button", name="Standalone endpoint: Not mapped; VERIFY")
    assert "inactive" in node.get_attribute("class")
    node.click()


@then("the editor identifies it as unverified without editable values")
def standalone_unverified(editor):
    page = editor[0]
    assert page.get_by_role("heading", name="Standalone endpoint").is_visible()
    assert page.get_by_text("No standalone integration endpoint has been mapped", exact=False).is_visible()
    assert page.get_by_text("No verified editable values for this component.").is_visible()
    assert page.get_by_text("No unsaved changes").is_visible()


@then("one directory target is shown")
def one_directory_target(editor):
    assert editor[0].locator(".directory-target").count() == 1


@then("two directory targets are shown")
def two_directory_targets(editor):
    assert editor[0].locator(".directory-target").count() == 2


@when("I add a directory target")
def add_directory_target(editor):
    page = editor[0]
    page.get_by_role("button", name="IVD Directory: Target only; chart enabled").click()
    page.get_by_role("button", name="Add backend").click()
    assert page.get_by_text("Target backends:", exact=False).inner_text() == "Target backends: 3"


@then("three directory targets are shown")
def three_directory_targets(editor):
    page, url, _ = editor
    assert page.locator(".directory-target").count() == 3
    second = page.context.new_page()
    second.goto(url)
    second.get_by_role("button", name="High availability", exact=True).click()
    assert second.get_by_role("dialog").get_by_text("Show 3 directory backends", exact=False).is_visible()
    second.get_by_role("button", name="Apply to draft").click()
    assert second.locator(".directory-target").count() == 3
    second.close()


@then("the directory add control is disabled for minimal")
def minimal_directory_add_disabled(editor):
    button = editor[0].get_by_role("button", name="Add IVD Directory target")
    assert button.is_disabled()
    assert "Select High availability" in button.get_attribute("title")


@when("I add directory targets using the plus control")
def add_directory_with_plus(editor):
    page = editor[0]
    add = page.get_by_role("button", name="Add IVD Directory target")
    assert add.locator("xpath=ancestor::*[@data-component='directory']").get_attribute("data-index") == "2"
    add.click()
    add.focus()
    page.keyboard.press("Enter")


@then("four directory targets are shown and the panel matches")
def four_directory_targets(editor):
    page = editor[0]
    assert page.locator(".directory-target").count() == 4
    assert page.get_by_text("Target backends:", exact=False).inner_text() == "Target backends: 4"
    assert page.get_by_role("button", name="Add IVD Directory target").locator(
        "xpath=ancestor::*[@data-component='directory']"
    ).get_attribute("data-index") == "4"


@when("I add an application replica using the plus control")
def add_application_with_plus(editor):
    editor[0].get_by_role("button", name="Add IVIG / Liberty replica").click()


@then("the application replica is reflected in the YAML draft")
def application_replica_added(editor):
    page = editor[0]
    assert page.get_by_role("button", name="IVIG / Liberty: Application pods: 2").is_visible()
    assert page.get_by_label("Application replicas").input_value() == "2"


@when("I add an integrator replica using the plus control")
def add_integrator_with_plus(editor):
    editor[0].get_by_role("button", name="Add Directory Integrator replica").click()


@then("the integrator replica is reflected in the YAML draft")
def integrator_replica_added(editor):
    page = editor[0]
    assert page.get_by_label("Dispatcher replicas").input_value() == "2"
    page.get_by_role("button", name="Raw YAML").click()
    assert "isvdi:\n    replicas: 2" in page.locator("#raw-yaml").input_value()


@when("I enable the reporting proxy target")
def enable_reporting(editor):
    page = editor[0]
    page.get_by_role("button", name="IVD Directory: Target only; chart enabled").click()
    page.get_by_text("Reporting proxy target", exact=True).click()
    assert page.get_by_label("Reporting proxy target").get_attribute("aria-checked") == "true"


@then("reporting has only the operational fallback target")
def reporting_fallback(editor):
    page = editor[0]
    assert page.get_by_role("button", name="Reporting proxy: Target only; routing unverified").is_visible()
    assert page.locator(".reporting-fallback").count() == 1
    assert page.locator(".reporting-preferred").count() == 0


@then("reporting shows a preferred alternative and an operational fallback")
def reporting_alternative(editor):
    page = editor[0]
    assert page.locator(".reporting-fallback").count() == 1
    assert page.locator(".reporting-preferred").count() == 1
    assert page.get_by_text("Reporting preferred (example)").count() == 1
    assert page.get_by_text("Operational / reporting fallback (example)").count() == 1
    assert page.get_by_text("not in Helm YAML", exact=False).is_visible()


@when("I select the data tier component")
def select_database(editor):
    editor[0].get_by_role("button", name="PostgreSQL / Aurora: Applicable").click()


@then("the YAML panel shows database configuration")
def database_configuration(editor):
    assert editor[0].get_by_role("heading", name="PostgreSQL / Aurora").is_visible()


@when("I enter invalid raw YAML")
def invalid_yaml(editor):
    page = editor[0]
    page.get_by_role("button", name="Raw YAML").click()
    page.locator("#raw-yaml").fill("invalid: [")


@then("the editor reports an error and disables saving")
def invalid_blocks_save(editor):
    page = editor[0]
    assert page.get_by_text("Invalid YAML").is_visible()
    assert page.get_by_role("button", name="Review & save").is_disabled()


@when("I change application replicas to three")
def set_replicas(editor):
    editor[0].get_by_label("Application replicas").fill("3")


@when("I review and save the draft")
def save_draft(editor):
    page = editor[0]
    page.get_by_role("button", name="Review & save").click()
    page.get_by_role("dialog").get_by_role("button", name="Save override").click()
    page.get_by_text("Environment override saved", exact=False).wait_for()


@then("the saved environment retains its unrelated value and comment")
def saved_preserves_document(editor):
    text = editor[2].read_text(encoding="utf-8")
    assert "# Keep this comment" in text
    assert "custom: original" in text
    assert "replicas: 3" in text
