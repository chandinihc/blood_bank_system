# BloodLink Database Documentation

## Core Entities

1. **donors** - registered blood donors
2. **donations** - donor screening and collection events
3. **blood_units** - individually traceable blood inventory units
4. **staff** - application users and clinical administrators
5. **blood_issues** - issuance events against requests
6. **hospitals** - requesting facilities
7. **blood_requests** - blood requirements for patients
8. **patients** - recipients associated with requests

## Design Decisions

- `blood_issue_units` implements the many-to-many relationship between issue events and individual blood units.
- Donations initially produce no usable unit unless `screening_status` is `Passed`.
- Every unit has a concrete status, collection date, and expiry date.
- Request status transitions are explicitly managed by API endpoints.
- Audit logs preserve staff, entity, action, and JSON snapshots.
- Clinical compatibility is intentionally not inferred from software blood-group matching; this project is an administrative simulation.

## SQL Objects

- Views: `v_available_inventory`, `v_donor_donation_history`, `v_request_summary`, `v_hospital_request_summary`
- Triggers: unit date validation, expired status, donation date history update, issue status update
- Procedures: `sp_register_donation`, `sp_get_blood_availability`, `sp_request_summary`
- Transactions: donation recording and blood issue processing
- Indexes: blood group/status, expiry date, request status/date, donor group/name

## Demonstration SQL

```sql
SELECT blood_group, COUNT(*) AS available_units
FROM blood_units
WHERE status='Available' AND expiry_date >= CURRENT_DATE
GROUP BY blood_group
HAVING available_units > 0
ORDER BY blood_group;
```
