Feature: Linking Sub-Categories to Waves
  As a user of Clarity
  I want to attach tasks only to the currently active wave
  So that execution always reflects what I'm focused on right now

  Background:
    Given I have opened Clarity
    And a category "Work Projects" with sub-category "Launch Prep" exists

  Scenario: Attach a sub-category to an in-progress wave
    Given a wave "Current Wave" exists from 3 days ago to 10 days from now
    When I attach "Launch Prep" to "Current Wave"
    Then "Current Wave" should list "Launch Prep" as a live reference

  Scenario: Attaching a sub-category to a planned wave is not allowed
    Given a wave "Future Wave" exists from 30 days from now to 44 days from now
    When I attempt to attach "Launch Prep" to "Future Wave"
    Then the attach action should be unavailable or rejected

  Scenario: Attaching a sub-category to a completed wave is not allowed
    Given a wave "Past Wave" exists from 20 days ago to 2 days ago
    When I attempt to attach "Launch Prep" to "Past Wave"
    Then the attach action should be unavailable or rejected

  Scenario: Remove a sub-category from an in-progress wave
    Given a wave "Current Wave" exists from 3 days ago to 10 days from now
    And "Launch Prep" is attached to "Current Wave"
    When I remove "Launch Prep" from "Current Wave"
    Then "Current Wave" should no longer list "Launch Prep"

  Scenario: A completed wave stores an immutable snapshot of its sub-categories
    Given a wave "Ending Today Wave" exists from 10 days ago to today
    And "Launch Prep" is attached to "Ending Today Wave"
    When the end date passes and I reload Clarity
    Then "Ending Today Wave" should show status "completed"
    And "Launch Prep" should appear as a frozen snapshot, not a live reference
    And editing "Launch Prep" in the Tasks tab should not change the snapshot inside "Ending Today Wave"
