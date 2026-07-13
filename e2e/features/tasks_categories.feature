Feature: Task Categories
  As a user of Clarity
  I want to organize tasks into color-coded categories
  So that I can visually group related work

  Background:
    Given I have opened Clarity
    And I am on the "Tasks" tab

  Scenario: Create a new category
    When I click "Add Category"
    And I name it "Home Projects"
    Then I should see a category card titled "Home Projects"

  Scenario: Rename a category
    Given a category named "Work Projects" exists
    When I rename the category to "Work Priorities"
    Then the category card should show "Work Priorities"

  Scenario: Assign a custom HEX color to a category
    Given a category named "Personal" exists
    When I open the color picker for "Personal"
    And I enter the HEX value "#3E7CB1"
    Then the category's accent color should match "#3E7CB1"

  Scenario: Legacy named colors continue to render without breaking
    Given a category exists with the legacy color "sage"
    Then the category should render with its associated sage color swatch

  Scenario: Delete a category with confirmation
    Given a category named "Obsolete" exists
    When I click delete on "Obsolete"
    And I confirm the deletion in the dialog
    Then the category "Obsolete" should no longer be visible

  Scenario: Cancel category deletion keeps the category
    Given a category named "Keep Me" exists
    When I click delete on "Keep Me"
    And I dismiss the confirmation dialog
    Then the category "Keep Me" should still be visible

  Scenario: Deleting a category removes its sub-categories from any wave
    Given a category "Q1 Work" with sub-category "Launch Prep" is attached to the active wave
    When I delete the category "Q1 Work"
    And I confirm the deletion in the dialog
    Then the active wave should no longer list "Launch Prep"
