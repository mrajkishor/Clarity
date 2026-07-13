Feature: Backup Export
  As a user of Clarity
  I want to export a full backup of my data
  So that I never lose my goals, tasks, and waves

  Background:
    Given I have opened Clarity

  Scenario: Export current state downloads a versioned, timestamped JSON file
    Given I have at least one goal, one category with a sub-category, and one wave
    When I click "Export Backup"
    Then a file named like "rolling-waves-backup-*.json" should be downloaded
    And the file should contain a numeric "version" field and an ISO "timestamp" field
    And the file's "data" field should include my goal, category, and wave

  Scenario: Exported file can be re-imported without data loss
    Given I have at least one goal, one category with a sub-category, and one wave
    And I have exported a backup of the current state
    When I reset Clarity to default
    And I import the previously exported backup file
    Then my goal, category, sub-category, and wave should all be restored exactly as before
