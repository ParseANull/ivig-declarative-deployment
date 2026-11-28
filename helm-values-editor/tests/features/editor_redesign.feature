Feature: Safe architecture-driven values editing
  The diagram and YAML panel operate on one unsaved environment draft.

  Scenario: Review an HA profile before applying it
    Given the editor is open with a minimal environment
    When I preview the high availability profile
    Then the profile proposal does not change the YAML
    When I apply the profile proposal
    Then the diagram and YAML show two application replicas
    And the environment file has not been saved

  Scenario: Diagram controls update the same draft as the YAML panel
    Given the editor is open with a minimal environment
    When I enable the directory integrator from the diagram
    Then the integrator setting is enabled in the YAML panel
    And the environment file has not been saved

  Scenario: Edit the verified dispatcher object port
    Given the editor is open with a minimal environment
    When I enable the directory integrator from the diagram
    And I enter an invalid dispatcher object port
    Then the editor reports an invalid port and disables saving
    When I enter a valid dispatcher object port
    And I review and save the draft
    Then the override preserves unrelated content and the new object port

  Scenario: Architecture tiers are vertical and remain interactive
    Given the editor is open with a minimal environment
    Then the tiers appear as vertical columns from access to data
    And integration and messaging have separate tiers
    And the integration tier has RMI and standalone endpoint partitions
    When I select the data tier component
    Then the YAML panel shows database configuration

  Scenario: Standalone integration is an unmapped endpoint
    Given the editor is open with a minimal environment
    When I select the standalone integration endpoint
    Then the editor identifies it as unverified without editable values
    And the environment file has not been saved

  Scenario: Directory topology target follows the selected profile
    Given the editor is open with a minimal environment
    Then one directory target is shown
    When I preview the high availability profile
    Then one directory target is shown
    When I apply the profile proposal
    Then two directory targets are shown
    When I add a directory target
    Then three directory targets are shown
    And the environment file has not been saved

  Scenario: Add directory targets from the diagram
    Given the editor is open with a minimal environment
    Then the directory add control is disabled for minimal
    When I preview the high availability profile
    And I apply the profile proposal
    And I add directory targets using the plus control
    Then four directory targets are shown and the panel matches
    And the environment file has not been saved

  Scenario: Add verified application and integrator replicas from the diagram
    Given the editor is open with a minimal environment
    When I add an application replica using the plus control
    Then the application replica is reflected in the YAML draft
    When I enable the directory integrator from the diagram
    And I add an integrator replica using the plus control
    Then the integrator replica is reflected in the YAML draft
    And the environment file has not been saved

  Scenario: Reporting proxy targets prefer other backends and keep a fallback
    Given the editor is open with a minimal environment
    When I enable the reporting proxy target
    Then reporting has only the operational fallback target
    When I preview the high availability profile
    And I apply the profile proposal
    Then reporting shows a preferred alternative and an operational fallback
    And the environment file has not been saved

  Scenario: Invalid raw YAML cannot be saved
    Given the editor is open with a minimal environment
    When I enter invalid raw YAML
    Then the editor reports an error and disables saving

  Scenario: Save preserves unrelated values and comments
    Given the editor is open with a minimal environment
    When I change application replicas to three
    And I review and save the draft
    Then the saved environment retains its unrelated value and comment
