Feature: Questions and answers inside the app
  As someone new to Clarity
  I want the answers inside the app
  So that I do not have to look anywhere else

  Scenario: The Help button opens the questions
    Given I have opened Clarity
    When I press the Help button
    Then I should see the question "How do I move my work to another computer?"
    When I open that question
    Then the answer should mention "Restore backup"
