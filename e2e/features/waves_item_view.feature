Feature: Tiles and list view for the items in a wave
  As a user with many tasks in a wave
  I want to see them as compact tiles or as full list items
  So that I can scan the wave at a glance and still open any task

  Background:
    Given I have opened Clarity
    And there are 3 categories with 4 tasks each and a current wave with all tasks added
    And I am on the "Waves" tab

  Scenario: Wave items show as a list by default
    Then the wave items should be shown as a list
    And I should see 12 full wave items

  Scenario: Switch the wave items to tiles
    When I switch the wave items to tiles
    Then the wave items should be shown as tiles
    And I should see 12 wave task tiles
    And I should see 0 full wave items

  Scenario: Switch back to the list
    When I switch the wave items to tiles
    And I switch the wave items to the list
    Then I should see 12 full wave items
    And I should see 0 wave task tiles

  Scenario: Opening a tile shows the full item in a side panel
    When I switch the wave items to tiles
    And I open the wave task tile "IT task 1"
    Then the task panel should show "IT task 1"
    And I should see 12 wave task tiles
    And the wave task tiles should keep their size
    When I close the task panel
    Then the task panel should be closed
    And I should see 12 wave task tiles

  Scenario: Escape closes the task panel
    When I switch the wave items to tiles
    And I open the wave task tile "Govt task 2"
    Then the task panel should show "Govt task 2"
    When I press Escape
    Then the task panel should be closed

  Scenario: Removing the task from the panel closes it
    When I switch the wave items to tiles
    And I open the wave task tile "IT task 0"
    And I remove the task from the wave in the panel
    Then the task panel should be closed
    And I should see 11 wave task tiles

  Scenario: The task panel fits on a phone
    Given I am using a phone screen
    When I switch the wave items to tiles
    And I open the wave task tile "IT task 1"
    Then the task panel should show "IT task 1"
    And the task panel should be inside the screen
    And the page should not scroll sideways

  Scenario: A tile shows the task progress
    Given the task "Govt task 0" is 50 percent complete
    When I switch the wave items to tiles
    Then the wave task tile "Govt task 0" should show "50%"

  Scenario: The chosen layout is remembered when switching tabs
    When I switch the wave items to tiles
    And I switch to the "Tasks" tab and back to the "Waves" tab
    Then the wave items should be shown as tiles

  Scenario: Tiles fit on a phone
    Given I am using a phone screen
    When I switch the wave items to tiles
    Then I should see 12 wave task tiles
    And the page should not scroll sideways

  Scenario: Tiles fit on a tablet in two columns
    Given I am using a tablet screen
    When I switch the wave items to tiles
    Then the wave task tiles should be in 2 columns
    And the page should not scroll sideways
