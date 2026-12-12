Feature: Help inside the History panel
  As someone unsure what History keeps
  I want a short explanation inside the panel
  So that I can go back without worrying about losing things

  Scenario: The explanation opens when asked for
    Given I have opened Clarity
    When I open the History panel
    Then the History help should be folded away
    When I press "How does this work?" in the History panel
    Then the History help should explain "Changes" and "Saved files"
