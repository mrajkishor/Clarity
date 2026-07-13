Feature: Wave Snapshot Reactivation
  As a user of Clarity
  I want a completed wave to come back to life if I extend its dates
  So that I can correct a wave I closed out too early without losing data

  Background:
    Given I have opened Clarity
    And I am on the "Waves" tab

  Scenario: Extending a completed wave's end date into the future reactivates it
    Given a wave "Closed Wave" exists from 20 days ago to 2 days ago and is "completed"
    When I edit "Closed Wave" to end 10 days from now
    Then "Closed Wave" should show status "in-progress"

  Scenario: Reactivated wave converts its snapshot back into live references
    Given a wave "Closed Wave" exists from 20 days ago to 2 days ago and is "completed"
    And "Closed Wave" holds a snapshot of sub-category "Launch Prep"
    When I edit "Closed Wave" to end 10 days from now
    Then "Launch Prep" inside "Closed Wave" should become a live reference again
    And editing "Launch Prep" in the Tasks tab should now be reflected inside "Closed Wave"

  Scenario: A snapshot sub-category deleted elsewhere is dropped on reactivation
    Given a wave "Closed Wave" exists from 20 days ago to 2 days ago and is "completed"
    And "Closed Wave" holds a snapshot of sub-category "Removed Task" whose category has since been deleted
    When I edit "Closed Wave" to end 10 days from now
    Then "Closed Wave" should no longer list "Removed Task"
