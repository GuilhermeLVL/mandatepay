# console-shell Specification

## Purpose
TBD - created by archiving change cut-and-merge. Update Purpose after archive.
## Requirements
### Requirement: Console addresses
The console SHALL answer only to the addresses of screens that exist. An address that names no
screen SHALL open the inbox.

#### Scenario: A retired address
- **WHEN** a person opens `#console/approvals`, `#console/history` or `#console/intro`
- **THEN** the inbox is shown

#### Scenario: Every current screen still opens
- **WHEN** a person opens `#console`, `#console/test`, `#console/activity`, `#console/audit`, `#console/rules`, `#console/setup` or `#console/learn`
- **THEN** that screen is shown and the browser console has no error

### Requirement: Nothing unused ships
The frontend SHALL NOT contain a stylesheet, asset, component mode, API helper or translation
entry that no screen uses.

#### Scenario: Orphan translation entries
- **WHEN** `python -X utf8 docs/audit/evidence/orfas.py` is run from the repository root
- **THEN** it reports zero orphans and a positive control that was found

#### Scenario: The page icon
- **WHEN** any page of the app loads
- **THEN** no request for `favicon.ico` fails

