Feature: Tab Navigation
  As a user of Clarity
  I want to move between Goals, Tasks, Waves, Notes, and Analytics
  So that I can work across the whole system without losing my place

  Background:
    Given I have opened Clarity

  Scenario: Switching between tabs preserves each tab's state
    Given I am on the "Tasks" tab and category "Work Projects" is expanded
    When I switch to the "Waves" tab
    And I switch back to the "Tasks" tab
    Then category "Work Projects" should still be expanded

  Scenario: Selected tab persists across a page reload
    Given I am on the "Waves" tab
    When I reload Clarity
    Then I should still be on the "Waves" tab
