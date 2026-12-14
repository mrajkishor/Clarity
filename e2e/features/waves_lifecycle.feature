Feature: Rolling Wave Lifecycle
  As a user of Clarity
  I want waves to represent a single focused, non-overlapping execution window
  So that old plans never silently interfere with what I'm doing now

  Background:
    Given I have opened Clarity
    And I am on the "Waves" tab

  Scenario: Create a wave with valid non-overlapping dates
    Given there are no existing waves in the date range 2026-08-01 to 2026-08-14
    When I create a wave named "August Sprint" from 2026-08-01 to 2026-08-14
    Then the wave "August Sprint" should be created successfully

  Scenario: Reject wave creation when start date is after end date
    When I attempt to create a wave named "Backwards Wave" from 2026-09-10 to 2026-09-01
    Then the wave creation should fail with an error containing "Start date must be before end date"

  Scenario: Reject wave creation when dates overlap an existing wave
    Given a wave "July Sprint" exists from 2026-07-01 to 2026-07-15
    When I attempt to create a wave named "Mid July Wave" from 2026-07-10 to 2026-07-20
    Then the wave creation should fail with an error containing "Dates overlap with"

  Scenario: Wave status is "planned" when start date is in the future
    Given a wave "Future Wave" exists from 30 days from now to 44 days from now
    Then the wave "Future Wave" should show status "planned"

  Scenario: Wave status is "in-progress" when today falls within its date range
    Given a wave "Current Wave" exists from 3 days ago to 10 days from now
    Then the wave "Current Wave" should show status "in-progress"

  Scenario: Wave status automatically becomes "completed" once end date has passed
    Given a wave "Past Wave" exists from 20 days ago to 2 days ago
    Then the wave "Past Wave" should show status "completed"

  Scenario: Edit a wave's dates and re-validate for overlaps
    Given a wave "September Sprint" exists from 2026-09-01 to 2026-09-14
    And a wave "October Sprint" exists from 2026-10-01 to 2026-10-14
    When I edit "October Sprint" to start on 2026-09-10
    Then the update should fail with an error containing "Dates overlap with"
    And "October Sprint" should still start on 2026-10-01

  Scenario: Delete a wave with confirmation
    Given a wave "Disposable Wave" exists from 2026-11-01 to 2026-11-14
    When I click delete on "Disposable Wave"
    And I confirm the deletion in the dialog
    Then the wave "Disposable Wave" should no longer be visible

  Scenario: An ended wave is frozen as soon as the app opens
    Given an ended wave still holds a live task
    Then that wave should hold a snapshot of the task

  Scenario: A planned wave that has started keeps its tasks
    Given a started wave still holds a snapshot and a task added since
    Then that wave should hold both tasks live

  Scenario: A new wave starts its rituals afresh
    Given a ritual task marked done earlier
    When I add the first wave
    Then the ritual task should be back in progress at 0 percent

  Scenario: Reopening a completed wave asks first
    Given a wave "Closed Wave" exists from 20 days ago to 2 days ago
    When I move the end of "Closed Wave" to 10 days from now and cancel
    Then the wave "Closed Wave" should show status "completed"
    When I move the end of "Closed Wave" to 10 days from now and reopen
    Then the wave "Closed Wave" should show status "in-progress"
