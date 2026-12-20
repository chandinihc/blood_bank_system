# BloodLink Demo Data Report

## Record Counts

| Table | Final record count |
|---|---:|
| staff | 11 |
| donors | 12 |
| hospitals | 12 |
| patients | 12 |
| donations | 12 |
| blood_units | 26 |
| blood_requests | 12 |
| blood_issues | 9 |
| blood_issue_units | 11 |

## Idempotency Verification

The demo seed was executed twice. The second and third executions created zero duplicate or additional records. The repeat test reported zero new staff, donor, hospital, patient, donation, inventory, request, and issue records.

## Integrity Verification

- Duplicate donor phone numbers: 0
- Duplicate hospital names: 0
- Duplicate staff usernames: 0
- Duplicate issue/unit links: 0
- Issued units with invalid status or expired dates: 0
- Request quantity exceeded: 0

## Frontend/API Verification

- Dashboard donor count: 12
- Dashboard donation count: 12
- Dashboard hospital count: 12
- Dashboard issue count: 9
- Dashboard pending request count: 1
- Dashboard inventory blood groups: 8
- Frontend server: HTTP 200
- Seed search through API: verified
- Donor, inventory, request, and issue API data: verified

## Run Seed

```powershell
cd backend
npm run seed:demo
```
