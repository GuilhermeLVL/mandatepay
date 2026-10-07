# opening-the-console Specification

## Purpose
TBD - created by archiving change main-journey. Update Purpose after archive.
## Requirements
### Requirement: The console opens on the inbox
"Open the console" and `#console` SHALL always show the inbox.

#### Scenario: First visit
- **WHEN** someone with clean browser storage opens the console and nothing has ever run
- **THEN** the inbox says whom the console is for, shows the three outcomes, states whether payments are simulated, and offers "See a request stop here" and "Connect my own accounts"

#### Scenario: Later visits
- **WHEN** someone who has been here before opens the console with nothing waiting
- **THEN** the inbox shows its ordinary empty state

### Requirement: The start page says whom it is for
The start page SHALL name the person the product serves and name PayPal.

#### Scenario: Reading the first paragraph
- **WHEN** the start page is read
- **THEN** it says the product is for whoever answers for the money of a business that lets AI agents use its PayPal account

