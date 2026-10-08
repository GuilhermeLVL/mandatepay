# The audit's tests on histories with a known answer

Run with `backend/scripts/audit_eval.py 200`: 200 ordinary histories of 300
requests over 120 days (`backend/tests/golden.py`), and one copy of each per planted
pattern. Everything is generated from a seed, so the same command gives the same table.

**False alarms.** 23 of 200 ordinary histories raised a finding: repeats (15), split:500 (8), one_person (1), under_limit:500 (1).

| Planted pattern | Histories where it was found | Planted requests the finding points at | Reviews a week its rule would add |
| :-- | --: | --: | --: |
| repeats | 200 of 200 | 1.00 | 0.21 |
| under_limit | 174 of 200 | 1.00 | 0.86 |
| split | 200 of 200 | 1.00 | 0.90 |
| busy_day | 200 of 200 | 1.00 | 0.33 |
| far_amount | 200 of 200 | 1.00 | 0.20 |
| own_request | 200 of 200 | 1.00 | n/a |
| unread | 200 of 200 | 1.00 | n/a |
| one_person | 200 of 200 | n/a | n/a |

- A planted pattern proves the test finds what was planted, in the shape it was planted
  in. It is not a measure of fraud caught: no public data resembles a small shop's
  refunds and payouts made by agents, and a person's approval is not a label of truth.
- 'Points at' is the share of the planted requests among those the finding lists; it is
  left out where the finding lists only its 20 latest of more.
- 'Reviews a week' counts requests of the whole history, planted or not, that the
  proposed rule would have sent to a person and that had gone through alone.
