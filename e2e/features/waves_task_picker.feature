Feature: Picking tasks for a wave
  As a user with many tasks
  I want to find and add any task to my current wave
  So that nothing is hidden behind a short list

  Background:
    Given I have opened Clarity
    And there are 5 categories with 8 tasks each and a current wave
    And I am on the "Waves" tab

  Scenario: Every task can be reached in the picker
    When I open the Add Tasks picker
    Then the picker should list 40 tasks
    And the picker should say "0 of 40 tasks selected"
    When I scroll the picker to the bottom
    Then the task "Reminders task 7" should be visible in the picker

  Scenario: Search narrows the list
    When I open the Add Tasks picker
    And I search the picker for "govt"
    Then the picker should list 8 tasks

  Scenario: Search with no match explains it
    When I open the Add Tasks picker
    And I search the picker for "zzzz"
    Then the picker should show the no-match message

  Scenario: Adding a task from the end of the list puts it on the wave
    When I open the Add Tasks picker
    And I search the picker for "Reminders task 7"
    And I pick the task "Reminders task 7"
    Then the picker should say "1 of 40 tasks selected"
    And the wave should show 1 tasks

  Scenario: The picker fits on a phone
    Given I am using a phone screen
    When I open the Add Tasks picker
    Then the picker should be fully inside the screen
    And the picker should list 40 tasks

  Scenario: Tasks are grouped under their category
    When I open the Add Tasks picker
    Then the picker should show 5 categories
    And the category "Govt" should show "0/8"

  Scenario: Collapsing a category hides its tasks
    When I open the Add Tasks picker
    And I collapse the category "Govt"
    Then the picker should list 32 tasks
    When I expand the category "Govt"
    Then the picker should list 40 tasks

  Scenario: Picking a category adds all of its tasks
    When I open the Add Tasks picker
    And I pick every task in the category "IT"
    Then the category "IT" should show "8/8"
    And the picker should say "8 of 40 tasks selected"
    And the wave should show 8 tasks

  Scenario: A category shows a partial state when only some tasks are picked
    When I open the Add Tasks picker
    And I pick the task "Govt task 2"
    Then the category "Govt" should show "1/8"
    And the category "Govt" checkbox should be "mixed"

  Scenario: Picking a fully selected category clears it
    When I open the Add Tasks picker
    And I pick every task in the category "IT"
    And I pick every task in the category "IT"
    Then the category "IT" should show "0/8"
    And the wave should show 0 tasks

  Scenario: Picking a category completes a partly selected one
    When I open the Add Tasks picker
    And I pick the task "IT task 0"
    And I pick every task in the category "IT"
    Then the category "IT" should show "8/8"

  Scenario: Searching shows matches even inside a collapsed category
    When I open the Add Tasks picker
    And I collapse the category "Govt"
    And I search the picker for "Govt task 3"
    Then the picker should list 1 tasks
