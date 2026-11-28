Feature: Trace editor changes to the real chart
  Scenarios use synthetic overrides and render locally without deploying.

  Scenario: Workload and directory changes reach rendered consumers
    Given the real chart editor is open
    When I configure application, integrator and directory values
    And I save the real chart draft
    Then the saved values reach their Helm workload and IBM directory configuration

  Scenario: Topology targets remain illustrations, not Helm configuration
    Given the real chart editor is open
    When I illustrate six HA directory backends and reporting
    Then the override is unchanged and the chart still defines one directory backend
    And unverified messaging and standalone integration remain non-editable

  Scenario: External database and operational LDAP endpoints reach IVIG properties
    Given the real chart editor is open
    When I configure synthetic external database and LDAP endpoints
    And I save the real chart draft
    Then the saved endpoints reach the IVIG property files
