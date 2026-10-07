# deciding-a-request Specification

## Purpose
TBD - created by archiving change main-journey. Update Purpose after archive.
## Requirements
### Requirement: Two steps for either answer
Approving and rejecting a waiting request SHALL each take two deliberate steps. Nothing SHALL be
sent to the server from the first step.

#### Scenario: A stray key
- **WHEN** the inbox is open with two requests waiting and the `A` key is pressed twice
- **THEN** both requests are still waiting

#### Scenario: Approving
- **WHEN** a person chooses Approve
- **THEN** a second step states the amount, the recipient, that it goes through PayPal, whether the server is simulated or on the Sandbox, and that it cannot be undone
- **AND** the request is approved only after "Yes, approve"

#### Scenario: Rejecting
- **WHEN** a person chooses Reject
- **THEN** a second step asks for a reason, offers ready-made ones including a duplicate and going over the budget, and says nothing will be paid
- **AND** the request is rejected only after "Yes, reject"

#### Scenario: Focus in the second step
- **WHEN** the second step opens
- **THEN** keyboard focus is on Back, not on the button that commits

### Requirement: The answer is confirmed
After an answer the inbox SHALL say what was done and link to the request and its proof.

#### Scenario: After rejecting
- **WHEN** a request is rejected in the inbox
- **THEN** a status line reads "Rejected. Nothing was paid or sent." with the request's title and a link to it under Decided

### Requirement: One place to decide
A waiting request SHALL be answered only through the decision panel. Activity SHALL show it
read-only with the way to the inbox.

#### Scenario: A waiting request in Activity
- **WHEN** a waiting request is opened in Activity
- **THEN** there is no approve or reject control, and "Decide it in the inbox" opens that request in the inbox

### Requirement: What stands out is on the card
The decision panel SHALL show, without opening the dossier, when the same amount was already
approved for the same party.

#### Scenario: A likely duplicate
- **WHEN** a request for 240.00 to a merchant waits and an earlier 240.00 to that merchant was approved
- **THEN** the panel shows a duplicate warning with when the earlier one happened

### Requirement: One name per state and per request
A request rejected by a person SHALL be labelled Rejected; Blocked SHALL mean the rules only. A
request SHALL have the same title in the inbox and in Activity, and Activity SHALL show the day
of anything not from today.

#### Scenario: Labels
- **WHEN** a person rejects a request
- **THEN** it reads Rejected in the inbox and in Activity, while a request the rules refused reads Blocked

