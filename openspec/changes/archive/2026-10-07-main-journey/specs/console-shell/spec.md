## MODIFIED Requirements

### Requirement: Console addresses
The console SHALL answer only to the addresses of screens that exist. An address that names no
screen SHALL open the inbox.

#### Scenario: A retired address
- **WHEN** a person opens `#console/approvals`, `#console/history` or `#console/intro`
- **THEN** the inbox is shown

#### Scenario: Every current screen still opens
- **WHEN** a person opens `#console`, `#console/test`, `#console/activity`, `#console/audit`, `#console/rules`, `#console/setup` or `#console/learn`
- **THEN** that screen is shown and the browser console has no error
