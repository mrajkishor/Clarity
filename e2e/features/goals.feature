Feature: Long-Term Goals
  As a user of Clarity
  I want to freely capture long-term goals in a WYSIWYG editor
  So that I have an unstructured thinking space that isn't a rigid checklist

  Background:
    Given I have opened Clarity
    And I am on the "Goals" tab

  Scenario: Add a new long-term goal
    When I click "Add Goal"
    And I type "Read 24 books this year" into the new goal editor
    Then I should see a goal card containing "Read 24 books this year"

  Scenario: Edit an existing goal's content
    Given a goal exists with content "Learn to play guitar"
    When I edit that goal's content to "Learn to play guitar and piano"
    Then the goal card should show "Learn to play guitar and piano"

  Scenario: Delete a goal with confirmation
    Given a goal exists with content "Outdated goal"
    When I click delete on that goal
    And I confirm the deletion in the dialog
    Then the goal "Outdated goal" should no longer be visible

  Scenario: Cancel goal deletion keeps the goal
    Given a goal exists with content "Keep this goal"
    When I click delete on that goal
    And I dismiss the confirmation dialog
    Then the goal "Keep this goal" should still be visible

  Scenario: Empty state is shown when no goals exist
    Given there are no goals
    Then I should see an empty-state message inviting me to add my first goal
