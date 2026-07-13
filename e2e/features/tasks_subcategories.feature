Feature: Task Sub-Categories
  As a user of Clarity
  I want to break categories into trackable sub-categories
  So that I can record status, importance, and progress per item

  Background:
    Given I have opened Clarity
    And I am on the "Tasks" tab
    And a category named "Work Projects" exists

  Scenario: Add a sub-category to a category
    When I add a sub-category titled "Draft proposal" under "Work Projects"
    Then "Draft proposal" should appear under "Work Projects"

  Scenario: Edit sub-category title and comments
    Given a sub-category "Draft proposal" exists under "Work Projects"
    When I edit its title to "Finalize proposal" and comments to "Send for review by Friday"
    Then the sub-category should show title "Finalize proposal" and comments "Send for review by Friday"

  Scenario Outline: Change sub-category status
    Given a sub-category "Draft proposal" exists under "Work Projects" with status "in-progress"
    When I change its status to "<newStatus>"
    Then the sub-category should display status "<newStatus>"

    Examples:
      | newStatus   |
      | blocked     |
      | on-hold     |
      | done        |
      | cancelled   |

  Scenario Outline: Change sub-category importance
    Given a sub-category "Draft proposal" exists under "Work Projects"
    When I set its importance to "<importance>"
    Then the sub-category should display importance "<importance>"

    Examples:
      | importance |
      | high       |
      | medium     |
      | low        |

  Scenario: Update sub-category completion percentage
    Given a sub-category "Draft proposal" exists under "Work Projects" with completion 35%
    When I set its completion to 80%
    Then the sub-category's progress indicator should show 80%

  Scenario: Highlight a sub-category
    Given a sub-category "Draft proposal" exists under "Work Projects"
    When I toggle highlight on for that sub-category
    Then the sub-category should be visually marked as highlighted

  Scenario: Delete a sub-category with confirmation
    Given a sub-category "Obsolete task" exists under "Work Projects"
    When I click delete on "Obsolete task"
    And I confirm the deletion in the dialog
    Then "Obsolete task" should no longer appear under "Work Projects"

  Scenario: Cancel sub-category deletion keeps it
    Given a sub-category "Keep task" exists under "Work Projects"
    When I click delete on "Keep task"
    And I dismiss the confirmation dialog
    Then "Keep task" should still appear under "Work Projects"

  Scenario: Deleting a sub-category removes it from any wave it was attached to
    Given a sub-category "Launch Prep" exists under "Work Projects" and is attached to the active wave
    When I delete the sub-category "Launch Prep"
    And I confirm the deletion in the dialog
    Then the active wave should no longer list "Launch Prep"
