# BloodLink Technical Audit Report

## Audit Scope

The audit covered the MySQL schema and SQL objects, Express API, React frontend, authentication, role permissions, dashboard, CRUD workflows, reports, and a live MySQL 8.4.26 integration.

## Entity Verification

All eight reference entities are implemented:

| Reference entity | Implemented table | Key relationship |
|---|---|---|
| DONOR | `donors` | One donor has many donations |
| DONATION | `donations` | Many donations belong to one donor and optional staff collector |
| BLOOD_UNIT | `blood_units` | Many units may belong to one donation |
| STAFF | `staff` | Collects donations and approves requests/issues |
| BLOOD_ISSUE | `blood_issues` | One issue fulfills one request |
| HOSPITAL | `hospitals` | One hospital raises many requests |
| BLOOD_REQUEST | `blood_requests` | One request belongs to one hospital and one patient |
| PATIENT | `patients` | One patient may have many requests |

The junction table `blood_issue_units` correctly models that a blood issue can contain multiple inventory units and that a unit can appear only once in an issue.

## Database Changes and Mismatches Found and Fixed

- Removed destructive `DROP TABLE` statements from the setup schema.
- Made setup scripts rerunnable; seed insertion uses `INSERT IGNORE`.
- Removed the disallowed `dob <= CURRENT_DATE` MySQL check and implemented future-DOB validation in triggers.
- Replaced the incomplete blood issue procedure with quantity, status, blood-group, expiry, and unit-list validation.
- Added issue-unit and unit-update triggers to prevent duplicate/unavailable/expired issues.
- Added a blood-unit update trigger and donor insert/update triggers.
- Added explicit `SEARCH` handling to CRUD list APIs.
- Removed generic blood-request status updates from the generic CRUD route; status transitions now use a validated transition endpoint.
- Added duplicate unit-ID rejection to the issue API.

## API and Frontend Fixes

- Added an audited donation correction endpoint.
- Added donation correction and staff role/account editing in the frontend.
- Added inventory edit, delete, blood-group filter, and status filter.
- Added request search, status filter, approval, and cancellation controls.
- Restricted Staff page navigation to administrators.
- Added staff-aware donation loading so Staff users do not request the Admin-only staff API.
- Added request and issue charts to the dashboard.
- Added date filters and all ten report types.

## MySQL Integration Test Results

Actual tests were executed against MySQL 8.4.26:

- Schema creation passed.
- Views creation passed.
- Trigger creation passed.
- Stored procedure creation passed.
- Seed account creation passed.
- Root/MySQL connection passed.
- Foreign key verification passed: 11 foreign-key constraints.
- Seed login passed with username `admin` and password `Admin@123`.
- JWT login and protected dashboard API passed.
- CRUD smoke test passed for donor, hospital, patient, donation, inventory unit, request, approval, and issue.
- Transactional issue stored procedure passed and set the request to Fulfilled and unit to Issued.
- Invalid request-status transition was rejected.
- Fulfilled or unavailable request/units were rejected by the issue API.
- API smoke-test records were cleaned after testing; donor, hospital, patient, unit, request, and audit test counts were zero.

## Remaining Limitations

- Forgot-password is intentionally a generic administrator-assisted workflow; the project has no SMTP provider or reset-token email service.
- Browser-level visual testing was not performed with an automated browser. Frontend compilation and API integration were tested.
- The root database password is stored only in the local ignored `backend/.env` file and must not be committed.

## Exact Run Steps

1. Start MySQL 8.4 or newer.
2. Configure `backend/.env` with the MySQL credentials.
3. Run:

```powershell
cd backend
Get-Content database/schema.sql -Raw | mysql -u root -p
Get-Content database/views.sql -Raw | mysql -u root -p bloodlink
Get-Content database/triggers.sql -Raw | mysql -u root -p bloodlink
Get-Content database/procedures.sql -Raw | mysql -u root -p bloodlink
Get-Content database/seed.sql -Raw | mysql -u root -p bloodlink
npm install
npm run dev
```

4. In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

5. Open `http://localhost:5173`.
