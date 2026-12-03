# ai-playground Specification

## Purpose

Lets admins experiment with the backend AI models directly from the panel:
ask a model a single question (optionally grounded in the knowledge base)
and create an embedding vector for input text, seeing results and token
usage without leaving the admin UI.

## Requirements

### Requirement: Playground page modes

The system SHALL provide a playground page presenting two labeled modes:
asking the model a question and creating an embedding for input text. The
ask mode SHALL be shown when the page opens.

#### Scenario: Opening the playground page

- **WHEN** the user opens the playground page
- **THEN** both mode controls are visible and the ask form is displayed

#### Scenario: Switching to the embedding mode

- **WHEN** the user activates the embedding mode control
- **THEN** the embedding form is displayed and the ask form is not

### Requirement: Ask model options

The ask form SHALL offer a model selector populated from the backend model
catalog: each option SHALL be a catalog name with its parenthesized vendor
suffix removed, restricted to models the ask endpoint accepts per its
published contract. Embedding models SHALL NOT be offered.

#### Scenario: Mixed catalog returned

- **WHEN** the model catalog contains chat and embedding models with vendor
  suffixes
- **THEN** the selector offers only the ask-accepted chat models, each shown
  without its vendor suffix

#### Scenario: Catalog model not accepted by the ask endpoint

- **WHEN** the catalog contains a chat model that the ask endpoint's contract
  does not accept
- **THEN** that model is not offered in the selector

### Requirement: Model list loading state

While the model catalog is being fetched, the ask form SHALL show a loading
indicator for the model selector and SHALL NOT allow submitting a question.

#### Scenario: Catalog request in flight

- **WHEN** the playground ask form is shown and the catalog request has not
  completed
- **THEN** a loading indicator is visible and question submission is disabled

### Requirement: Model list error state with retry

If fetching the model catalog fails, the ask form SHALL display an error
message and a retry affordance, and activating retry SHALL fetch the catalog
again.

#### Scenario: Catalog request fails

- **WHEN** the model catalog request fails or returns a non-success status
- **THEN** an error message with a retry control is shown and question
  submission is disabled

#### Scenario: Retry succeeds

- **WHEN** the user activates retry and the catalog responds successfully
- **THEN** the model selector is populated normally

### Requirement: No usable models state

If the catalog responds successfully but contains no model accepted by the
ask endpoint, the ask form SHALL display an explicit message and SHALL NOT
allow submitting a question.

#### Scenario: Catalog has no ask-accepted models

- **WHEN** the catalog contains only embedding models or models the ask
  endpoint does not accept
- **THEN** an explicit no-usable-models message is shown and submission is
  disabled

### Requirement: Ask form validation

The ask form SHALL require a selected model and a non-empty prompt before a
question can be submitted.

#### Scenario: Empty prompt

- **WHEN** no model is selected or the prompt is empty
- **THEN** the submit control is disabled

#### Scenario: Form filled

- **WHEN** a model is selected and the prompt contains text
- **THEN** the submit control is enabled

### Requirement: Ask request payload

Submitting a question SHALL send the selected model name, the prompt text,
and a knowledge-base flag reflecting the switch state to the ask endpoint
over a relative `/api/...` path. The switch SHALL default to off. Each
submission SHALL be single-shot: no prior conversation history is sent.

#### Scenario: Submitting without knowledge base

- **WHEN** the user submits a question with the knowledge-base switch off
- **THEN** the request carries the selected model, the prompt, and the
  knowledge-base flag off

#### Scenario: Submitting with knowledge base

- **WHEN** the user turns the knowledge-base switch on and submits
- **THEN** the request carries the knowledge-base flag on

#### Scenario: Second question after an answer

- **WHEN** the user submits another question after receiving an answer
- **THEN** the request contains only the new prompt, without prior questions
  or answers

### Requirement: Answer display

On a successful ask, the page SHALL display every returned message rendered
as Markdown in response order together with the returned token usage
figures. Raw HTML embedded in a message SHALL NOT be rendered as markup. A
newer successful answer SHALL replace the previously displayed one.

#### Scenario: Answer with usage

- **WHEN** the ask endpoint responds with messages and token usage
- **THEN** all messages are shown in order and the prompt, completion, and
  total token counts are visible

#### Scenario: Message contains Markdown formatting

- **WHEN** a returned message contains Markdown formatting such as headings,
  emphasis, lists, or code
- **THEN** the formatting is rendered as rich text, not shown as literal
  Markdown syntax

#### Scenario: Message contains raw HTML

- **WHEN** a returned message contains raw HTML such as a script tag
- **THEN** the HTML is not rendered as markup and no script executes

#### Scenario: Asking again

- **WHEN** a second ask succeeds after a first answer was displayed
- **THEN** the displayed answer is the second response, not a concatenation

### Requirement: Embedding input validation

The embedding form SHALL accept input text of 20 to 1200 characters, SHALL
display the current character count, SHALL NOT allow entering more than
1200 characters, and SHALL disable submission outside the allowed range.

#### Scenario: Text too short

- **WHEN** the entered text is shorter than 20 characters
- **THEN** the character count is visible and submission is disabled

#### Scenario: Text within limits

- **WHEN** the entered text is between 20 and 1200 characters
- **THEN** submission is enabled

#### Scenario: Attempting to exceed the maximum

- **WHEN** the user tries to enter more than 1200 characters
- **THEN** the input does not exceed 1200 characters

### Requirement: Embedding request payload

Submitting the embedding form SHALL send exactly the entered text to the
embeddings endpoint over a relative `/api/...` path; no model is sent.

#### Scenario: Submitting text

- **WHEN** the user submits valid text
- **THEN** the request body carries that text unchanged to the embeddings
  endpoint

### Requirement: Embedding result display

On a successful embedding, the page SHALL display the vector's dimension
count, the returned `usedTokens`, and a truncated preview of the vector, and
SHALL offer an action that copies the full vector as JSON to the clipboard.
A newer successful result SHALL replace the previously displayed one.

#### Scenario: Result returned

- **WHEN** the embeddings endpoint responds with a vector and usedTokens
- **THEN** the dimension count, usedTokens, and a truncated preview are
  visible, and the full vector is not rendered inline

#### Scenario: Copying the full vector

- **WHEN** the user activates the copy action
- **THEN** the clipboard receives the complete embedding vector as JSON

### Requirement: Submission pending state

While an ask or embedding request is in flight, the corresponding form SHALL
show a pending indicator and disable its submit control so the same action
cannot be submitted twice concurrently.

#### Scenario: Ask in flight

- **WHEN** a question has been submitted and no response has arrived
- **THEN** a pending indicator is visible and the ask submit control is
  disabled

#### Scenario: Embedding in flight

- **WHEN** an embedding request has been submitted and no response has
  arrived
- **THEN** a pending indicator is visible and the embedding submit control
  is disabled

### Requirement: Action failure handling

If an ask or embedding request fails (network error or non-success
response), the page SHALL surface an error notification and re-enable
submission; no result SHALL be presented for the failed request.

#### Scenario: Ask fails

- **WHEN** the ask endpoint returns an error response
- **THEN** an error notification is shown, the ask submit control is
  re-enabled, and no new answer is displayed

#### Scenario: Embedding fails

- **WHEN** the embeddings endpoint returns an error response
- **THEN** an error notification is shown, the embedding submit control is
  re-enabled, and no new result is displayed
