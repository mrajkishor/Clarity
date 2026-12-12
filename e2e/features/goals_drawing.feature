Feature: Drawing on a long-term goal
  As a user planning my vision
  I want to sketch next to the text of each goal
  So that the words and the picture of a goal stay together

  Background:
    Given I have opened Clarity on the Goals tab with 2 text goals

  Scenario: A goal shows only its text until a drawing is wanted
    Then goal 1 should show the text editor
    And goal 1 should not show a drawing board

  Scenario: Switch a goal to drawing
    When I switch goal 1 to "draw"
    Then goal 1 should show a drawing board
    And goal 1 should not show the text editor
    And goal 2 should not show a drawing board

  Scenario: There is no combined view
    Then goal 1 should offer only the "Text" and "Draw" views

  Scenario: Open the drawing full screen and come back
    When I switch goal 1 to "draw"
    And I turn on full screen for goal 1
    Then the drawing of goal 1 should cover the whole screen
    When I turn off full screen for goal 1
    Then the drawing of goal 1 should be back inside its card

  Scenario: Escape leaves full screen
    When I switch goal 2 to "draw"
    And I turn on full screen for goal 2
    Then the drawing of goal 2 should cover the whole screen
    When I press Escape
    Then the drawing of goal 2 should be back inside its card

  Scenario: Drawing in full screen is saved
    When I switch goal 1 to "draw"
    And I turn on full screen for goal 1
    And I draw a rectangle on goal 1
    Then goal 1 should have a saved drawing with 1 shape
    When I turn off full screen for goal 1
    Then goal 1 should have a saved drawing with 1 shape

  Scenario: Full screen on a phone
    Given I am using a phone screen
    When I switch goal 1 to "draw"
    And I turn on full screen for goal 1
    Then the drawing of goal 1 should cover the whole screen

  Scenario: A drawn shape is saved with its goal and survives a reload
    When I switch goal 1 to "draw"
    And I draw a rectangle on goal 1
    Then goal 1 should have a saved drawing with 1 shape
    And goal 2 should have no saved drawing
    When I reload the goals page
    Then goal 1 should show a drawing board
    And goal 1 should have a saved drawing with 1 shape

  Scenario: Deleting a goal deletes its drawing with it
    When I switch goal 1 to "draw"
    And I draw a rectangle on goal 1
    Then goal 1 should have a saved drawing with 1 shape
    When I delete goal 1
    And I confirm the deletion in the dialog
    Then no saved goal should have a drawing

  Scenario: Fonts for drawing are served by the app
    When I switch goal 1 to "draw"
    Then the drawing fonts should be available from the app

  Scenario: The drawing board fits on a phone
    Given I am using a phone screen
    When I switch goal 1 to "draw"
    Then goal 1 should show a drawing board
    And the page should not scroll sideways

  Scenario: Drawing works without the internet
    Given everything outside this app is blocked
    When I switch goal 1 to "draw"
    And I draw a rectangle on goal 1
    Then goal 1 should have a saved drawing with 1 shape
    And the drawing fonts should be available from the app

  Scenario: A drawing is included in Export and comes back with Import
    When I switch goal 1 to "draw"
    And I draw a rectangle on goal 1
    Then goal 1 should have a saved drawing with 1 shape
    When I export a backup
    And I delete goal 1
    And I confirm the deletion in the dialog
    And I import the exported backup
    Then goal 1 should have a saved drawing with 1 shape
