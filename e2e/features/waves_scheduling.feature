Feature: Scheduling a new wave after existing waves
  As a user planning ahead
  I want New Wave to land after my current and future waves
  So that I can keep adding waves without date errors

  Background:
    Given I have opened Clarity
    And I am on the "Waves" tab

  Scenario: New Wave is placed right after the latest future wave
    Given a wave "Current Wave" exists from 3 days ago to 10 days from now
    And a wave "Future Wave" exists from 20 days from now to 34 days from now
    When I add a new wave with the New Wave button
    Then no date error should be shown
    And the newest wave should start 35 days from now and end 49 days from now

  Scenario: New Wave can be added several times in a row
    Given a wave "Current Wave" exists from 3 days ago to 10 days from now
    And a wave "Future Wave" exists from 20 days from now to 34 days from now
    When I add a new wave with the New Wave button
    And I add a new wave with the New Wave button
    Then no date error should be shown
    And 4 waves should be listed

  Scenario: Moving a new wave's start past its end moves the whole wave
    Given a wave "Current Wave" exists from 3 days ago to 10 days from now
    When I add a new wave with the New Wave button
    And I set the start date of the newest wave to 60 days from now
    Then no date error should be shown
    And the newest wave should start 60 days from now and end 74 days from now

  Scenario: Create a wave from today up to the day before an existing later wave
    Given a wave "Later Wave" exists from 3 days from now to 20 days from now
    When I add a new wave with the New Wave button
    And I set the start date of the newest wave to today
    Then no date error should be shown
    And the newest wave should start today and end 2 days from now
