# source-recalculation Specification

## Purpose

Lets admins re-embed a single knowledge-base source on demand, with explicit
confirmation before the action and visible progress while the task runs.

## Requirements

### Requirement: Confirmation before recalculation

Activating the recalculate action on a source card SHALL present a
confirmation prompt identifying the source, and the system SHALL NOT send a
recalculation request unless the user confirms.

#### Scenario: Activating the action asks for confirmation

- **WHEN** the user activates the recalculate action on a source card
- **THEN** a confirmation prompt naming the source is shown and no
  recalculation request has been sent

#### Scenario: Cancelling the confirmation

- **WHEN** the user dismisses or cancels the confirmation prompt
- **THEN** no recalculation request is sent and the card remains in its
  previous state

#### Scenario: Confirming the action

- **WHEN** the user confirms the prompt
- **THEN** the system sends a recalculation request for that source's id

### Requirement: Enqueue failure handling

If the recalculation request fails, the system SHALL notify the user of the
error and return the card to its idle state with the action available again.

#### Scenario: Recalculation request fails

- **WHEN** the confirmed recalculation request fails or returns a non-success
  status
- **THEN** an error notification is shown, no task polling starts, and the
  recalculate action is available again on that card

### Requirement: Progress while running

While a recalculation task is running, the card SHALL display the task's
progress, refreshed by polling the task status, and the recalculate action
SHALL be disabled for that source.

#### Scenario: Task is running

- **WHEN** the enqueued task reports a running status
- **THEN** the card shows a progress indication and the recalculate action is
  disabled

#### Scenario: Progress advances

- **WHEN** a subsequent task status poll reports increased progress
- **THEN** the displayed progress updates to the new value

### Requirement: Terminal task states

When the task reaches a success or error status, the card SHALL stop polling,
show the corresponding outcome, and re-enable the recalculate action.

#### Scenario: Task succeeds

- **WHEN** a task status poll reports success
- **THEN** polling stops, a success indication is shown, and the recalculate
  action is available again

#### Scenario: Task fails

- **WHEN** a task status poll reports an error status
- **THEN** polling stops, an error indication is shown, and the recalculate
  action is available again

### Requirement: Per-source independence

A running recalculation on one source SHALL NOT block the recalculate action
on other source cards.

#### Scenario: One source recalculating

- **WHEN** a recalculation task is running for one source
- **THEN** the recalculate action on every other source card remains
  available
