Feature: Waves page on phones and tablets
  As a user on a small screen
  I want the Waves page to fit my device
  So that I can read the timeline and edit waves without sideways scrolling

  Scenario Outline: Wave with a long name and many tasks fits the screen
    Given I am using a <device> screen
    And a busy wave with 14 tasks and a very long name is open on the Waves tab
    Then the page should not scroll sideways
    And the wave timeline should be fully inside the screen
    And the timeline label should be fully readable

    Examples:
      | device |
      | phone  |
      | tablet |

  Scenario: Timeline shows where the runner is on a phone
    Given I am using a phone screen
    And a busy wave with 14 tasks and a very long name is open on the Waves tab
    Then the timeline label should say "Day 3 of 15"
    And the timeline should show 11 carried tiles and 3 dropped tiles

  Scenario: Date fields stay usable and aligned on a phone
    Given I am using a phone screen
    And a busy wave with 14 tasks and a very long name is open on the Waves tab
    Then the start and end date fields should be visible and inside the screen

  Scenario: Create a wave on a phone
    Given I am using a phone screen
    And the Waves tab is open with no waves
    When I tap "Start your first wave"
    Then 1 wave should be listed
    And the page should not scroll sideways

  Scenario: Delete a wave on a phone
    Given I am using a phone screen
    And a busy wave with 14 tasks and a very long name is open on the Waves tab
    When I click delete on "A very long wave name"
    And I confirm the deletion in the dialog
    Then the wave "A very long wave name" should no longer be visible
