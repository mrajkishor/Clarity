Feature: Sort and filter waves
  As a user with many waves
  I want to sort and filter the list
  So that I can find the wave I need quickly

  Background:
    Given I have opened Clarity
    And a wave "Beta Wave" exists from 30 days from now to 44 days from now
    And a wave "Alpha Wave" exists from 3 days ago to 10 days from now
    And a wave "Gamma Wave" exists from 40 days ago to 20 days ago
    And I am on the "Waves" tab

  Scenario: Waves keep the order they were added in by default
    Then the waves should be listed in this order: Beta Wave, Alpha Wave, Gamma Wave

  Scenario: Sort by earliest start date
    When I sort waves by "Start date: earliest first"
    Then the waves should be listed in this order: Gamma Wave, Alpha Wave, Beta Wave

  Scenario: Sort by latest start date
    When I sort waves by "Start date: latest first"
    Then the waves should be listed in this order: Beta Wave, Alpha Wave, Gamma Wave

  Scenario: Sort by name
    When I sort waves by "Name: A to Z"
    Then the waves should be listed in this order: Alpha Wave, Beta Wave, Gamma Wave

  Scenario: Sort by status puts the live wave first
    When I sort waves by "Status: in progress first"
    Then the waves should be listed in this order: Alpha Wave, Beta Wave, Gamma Wave

  Scenario: Filter to planned waves only
    When I filter waves by "planned"
    Then the waves should be listed in this order: Beta Wave

  Scenario: Filter and sort together
    When I filter waves by "all"
    And I sort waves by "Name: A to Z"
    Then the waves should be listed in this order: Alpha Wave, Beta Wave, Gamma Wave

  Scenario: Filter chips show how many waves each status has
    Then the "all" filter should show 3 waves
    And the "in-progress" filter should show 1 waves
    And the "completed" filter should show 1 waves

  Scenario: Filtering to a status with no waves explains it
    Given a wave "Solo" exists from 90 days from now to 100 days from now
    When I filter waves by "completed"
    And I delete every wave that is shown
    Then I should see the empty filter message

  Scenario: Sort and filter controls work on a phone
    Given I am using a phone screen
    When I sort waves by "Name: A to Z"
    And I filter waves by "planned"
    Then the waves should be listed in this order: Beta Wave
    And the page should not scroll sideways

  Scenario: Sort and filter are remembered when switching tabs
    When I sort waves by "Name: A to Z"
    And I filter waves by "planned"
    And I switch to the "Tasks" tab and back to the "Waves" tab
    Then the sort should still be "Name: A to Z"
    And the "planned" filter should be selected
    And the waves should be listed in this order: Beta Wave

  Scenario: Sort and filter are remembered after a reload in the same session
    When I sort waves by "Start date: earliest first"
    And I reload the page
    Then the sort should still be "Start date: earliest first"
    And the waves should be listed in this order: Gamma Wave, Alpha Wave, Beta Wave
