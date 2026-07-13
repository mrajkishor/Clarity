Feature: Analytics
  As a user of Clarity
  I want a read-only view of my execution patterns
  So that I can reflect without accidentally changing my data

  Background:
    Given I have opened Clarity
    And I am on the "Analytics" tab

  Scenario: Analytics tab reflects current data without allowing edits
    Given a category "Work Projects" with sub-category "Launch Prep" at 35% completion exists
    Then the analytics view should reflect "Launch Prep" at 35% completion
    And no controls on the Analytics tab should let me modify tasks, goals, or waves directly

  Scenario: Focus distribution updates when task data changes
    Given a category "Work Projects" with sub-category "Launch Prep" at 35% completion exists
    When I go to the "Tasks" tab and update "Launch Prep" completion to 90%
    And I return to the "Analytics" tab
    Then the focus distribution should reflect 90% completion for "Launch Prep"

  Scenario: Wave insights reflect completed vs in-progress waves
    Given a wave "Current Wave" exists from 3 days ago to 10 days from now
    And a wave "Past Wave" exists from 20 days ago to 2 days ago
    Then the wave insights panel should list "Current Wave" as in-progress
    And the wave insights panel should list "Past Wave" as completed
