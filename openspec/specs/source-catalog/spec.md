# source-catalog Specification

## Purpose

Gives admins a searchable, read-only view of the knowledge-base sources the
agent answers from, with each source presented as a card.

## Requirements

### Requirement: Sources page lists sources as cards

The system SHALL provide a page that retrieves the source list from the
backend sources endpoint and renders every returned source as a card showing
its name, description, and all of its tags.

#### Scenario: Backend returns a populated source list

- **WHEN** the sources page loads and the backend responds with a list of
  sources
- **THEN** every source in the response is displayed as a card with its name,
  description, and all of its tags from the response

#### Scenario: Navigating to the sources section

- **WHEN** the user opens the sources section (via navigation or direct URL)
- **THEN** the system requests the source list from the backend over the
  relative `/api/...` path without hardcoded absolute host URLs

### Requirement: Graceful handling of missing source fields

Source fields are optional in the backend contract; a card SHALL render
without error when any of name, description, or tags is absent, using a
fallback label when the name is missing.

#### Scenario: Source without description or tags

- **WHEN** a source in the response has no description and no tags
- **THEN** its card renders with the name and no description text or tag
  chips, and the rest of the list is unaffected

#### Scenario: Source without a name

- **WHEN** a source in the response has no name
- **THEN** its card renders with a fallback label identifying the source
  instead of an empty title

### Requirement: Loading state

While the source list is being fetched, the page SHALL show a loading
indicator and SHALL NOT show an empty or stale source list in place of
content.

#### Scenario: Request in flight

- **WHEN** the sources page has started fetching but no response has arrived
- **THEN** a loading indicator is visible and no source cards are rendered

### Requirement: Error state with retry

If fetching the source list fails (network error or non-success response),
the page SHALL display an error message and a retry affordance, and
activating retry SHALL fetch the list again.

#### Scenario: Request fails

- **WHEN** the backend request fails or returns a non-success status
- **THEN** an error message is shown along with a retry control, and no
  source cards are rendered

#### Scenario: Retry succeeds

- **WHEN** the user activates retry and the backend responds successfully
- **THEN** the source list is displayed normally

### Requirement: Empty state

If the backend responds with an empty source list, the page SHALL display an
explicit "no sources" message instead of an unexplained blank area.

#### Scenario: Backend returns zero sources

- **WHEN** the sources endpoint responds successfully with an empty list
- **THEN** an explicit message stating that no sources are available is shown

### Requirement: Search filtering

The page SHALL provide a search input that filters the displayed cards
client-side, matching the query as a case-insensitive substring against
source names and tags.

#### Scenario: Query matches part of the sources

- **WHEN** the user enters a query that matches some sources by name or tag
- **THEN** only matching cards remain visible

#### Scenario: Matching is case-insensitive

- **WHEN** the user enters a query differing only in case from a source name
  or tag
- **THEN** that source matches and its card remains visible

#### Scenario: Clearing the query

- **WHEN** the user clears the search input
- **THEN** the text query no longer restricts the displayed cards

### Requirement: Tag filtering

The page SHALL provide a tag filter listing every distinct tag present in the
loaded sources, controlled both by a multi-select input and by clicking tags
on source cards; both controls SHALL stay synchronized.

#### Scenario: Filtering by a selected tag

- **WHEN** the user selects a tag in the tag filter
- **THEN** only sources carrying that tag remain visible

#### Scenario: Clicking a card tag toggles the filter

- **WHEN** the user clicks a tag on a source card
- **THEN** that tag is toggled in the tag filter and the multi-select shows
  the same active tags

#### Scenario: Multiple active tags match any

- **WHEN** more than one tag is active in the filter
- **THEN** sources carrying at least one active tag remain visible

#### Scenario: Tag filter combines with text search

- **WHEN** a text query and a tag filter are both active
- **THEN** only sources matching the query by name or tag AND carrying at
  least one active tag remain visible

#### Scenario: Clearing the tag filter

- **WHEN** the user removes all active tags
- **THEN** the tag filter no longer restricts the displayed cards

### Requirement: No-match state

If the active search query or tag filter matches no sources, the page SHALL
display an explicit "no matches" message, distinct from the empty-catalog
message, with an affordance to clear the active filters.

#### Scenario: Query matches nothing

- **WHEN** the user enters a query or selects tags that match no source
- **THEN** a "no matches" message is shown with a control to clear the filters

#### Scenario: Clearing from the no-match state

- **WHEN** the user activates the clear-filters control
- **THEN** the query and tag filter are cleared and all source cards are
  displayed again
