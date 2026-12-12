Feature: Edit mode for the text in a wave
  As a user reading my wave
  I want the formatting toolbar to appear only when I press Edit
  So that the page stays calm and the text is not changed by accident

  Background:
    Given I have opened Clarity
    And there are 3 categories with 4 tasks each and a current wave with all tasks added
    And I am on the "Waves" tab

  Scenario: Major goals are read-only with no toolbar until Edit is pressed
    Then the "Major Goals" block should not be in edit mode
    And the "Major Goals" block should not show a formatting toolbar
    And the "Major Goals" text should not be editable

  Scenario: Pressing Edit shows the toolbar and allows typing
    When I press Edit on the "Major Goals" block
    Then the "Major Goals" block should be in edit mode
    And the "Major Goals" block should show a formatting toolbar
    And the "Major Goals" text should be editable

  Scenario: Typed text is kept after pressing Done
    When I press Edit on the "Retrospective" block
    And I type "Shipped on time" into the "Retrospective" block
    And I press Done on the "Retrospective" block
    Then the "Retrospective" block should not show a formatting toolbar
    And the "Retrospective" block should contain "Shipped on time"

  Scenario: Task notes have their own Edit button
    Then the notes of "IT task 0" should not show a formatting toolbar
    When I press Edit on the notes of "IT task 0"
    Then the notes of "IT task 0" should show a formatting toolbar

  Scenario: Editing one block leaves the others read-only
    When I press Edit on the "Major Goals" block
    Then the "Retrospective" block should not show a formatting toolbar
