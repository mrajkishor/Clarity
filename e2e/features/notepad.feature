Feature: Notepad
  As a user of Clarity
  I want a free-form notepad that autosaves and can be exported
  So that I can capture quick thoughts and take them outside the app

  Background:
    Given I have opened Clarity
    And I am on the "Notes" tab

  Scenario: Typing in the notepad autosaves content
    When I type "Daily standup: shipped the export feature" into the notepad
    And I reload Clarity
    And I am on the "Notes" tab
    Then the notepad should still contain "Daily standup: shipped the export feature"

  Scenario: Download notes as TXT
    Given the notepad contains "Meeting notes for Q3"
    When I choose "Download as TXT" from the download menu
    Then a file named like "Clarity-Note-Notepad-*.txt" should be downloaded
    And I should see a "Downloaded as TXT" confirmation

  Scenario: Download notes as DOC
    Given the notepad contains "Meeting notes for Q3"
    When I choose "Download as DOC" from the download menu
    Then a file named like "Clarity-Note-Notepad-*.doc" should be downloaded
    And I should see a "Downloaded as DOC" confirmation

  Scenario: Download notes as PDF opens a print dialog
    Given the notepad contains "Meeting notes for Q3"
    When I choose "Download as PDF" from the download menu
    Then a new print-preview window should open with the notepad content
    And I should see a "Print dialog opened for PDF" confirmation

  Scenario: Download is blocked with a message when notes are empty
    Given the notepad is empty
    When I choose "Download as TXT" from the download menu
    Then I should see a "Nothing to export yet" message
    And no file should be downloaded

  Scenario: PDF download shows a message when popups are blocked
    Given the notepad contains "Meeting notes for Q3"
    And the browser is configured to block popups
    When I choose "Download as PDF" from the download menu
    Then I should see a "Please allow popups to export as PDF" message
