Feature: Backup Import
  As a user of Clarity
  I want imports to be validated and normalized
  So that I never lose data due to format issues or a bad file

  Background:
    Given I have opened Clarity
    And I am on the settings/backup area

  Scenario: Import a valid backup file restores state
    Given I have a valid backup file from "2026-06-01"
    When I import that backup file
    Then I should see a "Restored backup from 6/1/2026" confirmation
    And the app state should match the backup's contents

  Scenario: Import a backup with a newer version than the app is rejected
    Given I have a backup file with version number higher than the app's current store version
    When I import that backup file
    Then the import should fail with an error containing "is newer than app version"
    And my current data should remain unchanged

  Scenario: Import a malformed JSON file is rejected
    Given I have a file that is not valid JSON
    When I import that file
    Then the import should fail with an error containing "Failed to parse backup file"
    And my current data should remain unchanged

  Scenario: Import a backup missing optional arrays normalizes them to empty
    Given I have a backup file whose "goals" and "goalCategories" fields are missing
    When I import that backup file
    Then the import should succeed
    And the goals list should be empty rather than causing an error

  Scenario: Reset to default clears all data
    Given I have at least one goal, one category, and one wave
    When I click "Reset to Default"
    And I confirm the reset in the dialog
    Then goals, categories, and waves should all be empty

  Scenario: Cancelling an import leaves current state untouched
    Given I have a category named "Keep Me"
    And I have selected a different valid backup file to import
    When I dismiss the import confirmation dialog
    Then the category "Keep Me" should still be present
