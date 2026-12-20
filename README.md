# BloodLink - Blood Bank Management System

BloodLink is a full-stack Blood Bank Management System built for a DBMS mini project using React, Express, and MySQL.

## Features

- JWT login with bcrypt password hashing and Admin/Staff roles
- Donor, donation, inventory, hospital, patient, request, issue, staff, and report management
- Transactional blood donation and issue processing
- Duplicate issue and incompatible, expired, or unavailable unit protection
- Dashboard charts and low-stock/expiry information sourced from MySQL
- CSV export and print-friendly reports
- Views, triggers, stored procedures, indexes, constraints, and audit logs

## Prerequisites

- Node.js 20+
- MySQL 8.0+ / MySQL Workbench
- npm

## Database Setup

1. Copy `backend/.env.example` to `backend/.env`.
2. Set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `JWT_SECRET`.
3. Run the SQL scripts:

```powershell
cd backend
mysql -u root -p < database/schema.sql
mysql -u root -p bloodlink < database/views.sql
mysql -u root -p bloodlink < database/triggers.sql
mysql -u root -p bloodlink < database/procedures.sql
mysql -u root -p bloodlink < database/seed.sql
```

The default seed login is:

- Username: `admin`
- Password: `Admin@123`

## Run the Application

Backend:

```powershell
cd backend
npm run dev
```

Frontend:

```powershell
cd frontend
npm run dev
```

Open `http://localhost:5173`.

## Demo Data

To populate the database with fictional realistic Indian sample records, run:

```powershell
cd backend
npm run seed:demo
```

The seed script is rerunnable and only creates missing records. Staff records are created with bcrypt password hashes. A custom staff password can be supplied through the `SEED_STAFF_PASSWORD` environment variable.

## Database Improvements

The original eight entities are preserved. Supporting improvements include:

- A staff authentication design with email, username, password hash, role, and active status
- A donation screening status so quarantined units are not automatically usable
- An audit log table
- A `blood_issue_units` junction table for one issue containing multiple units
- Normalized hospital/patient/request relationships
- Foreign keys, unique constraints, checks, indexes, timestamps, and explicit delete/update policies

## ER Diagram

```mermaid
erDiagram
  DONORS ||--o{ DONATIONS : makes
  STAFF ||--o{ DONATIONS : collects
  DONATIONS ||--o{ BLOOD_UNITS : yields
  HOSPITALS ||--o{ BLOOD_REQUESTS : raises
  PATIENTS ||--o{ BLOOD_REQUESTS : needs
  STAFF ||--o{ BLOOD_REQUESTS : approves
  BLOOD_REQUESTS ||--o{ BLOOD_ISSUES : fulfilled_by
  STAFF ||--o{ BLOOD_ISSUES : approves
  BLOOD_ISSUES }o--o{ BLOOD_UNITS : contains
  STAFF ||--o{ AUDIT_LOGS : performs
```

## Testing

```powershell
cd backend
npm test
cd ../frontend
npm run build
```

MySQL integration tests require a running MySQL server and the configured database.
