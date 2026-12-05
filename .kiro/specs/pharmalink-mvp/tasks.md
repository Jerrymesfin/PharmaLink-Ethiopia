# Implementation Plan

## Overview

React (Vite) + Express + MySQL modular monolith implementing the PharmaLink Ethiopia MVP: public medicine discovery, customer accounts, pharmacy registration/verification, pharmacy dashboard with employee access, medicine listings, catalog administration, admin dashboard, and platform reporting, per the spec's requirements and design documents.

## Notes

- Backend tasks (1–10) build the API before frontend tasks (11–15).
- Task 10 is a dedicated authorization sweep across all endpoints; run it after all backend modules exist.
- Task 16 E2E smoke covers the MVP acceptance scenarios of Requirement 12.

## Tasks

- [x] 1. Scaffold project structure and tooling
  - [x] 1.1 Create `client/` (Vite React) and `server/` (Express) package scaffolds with the directory structure from design.md
  - [x] 1.2 Add server config (`config/`) reading environment variables, `.env.example`, `.gitignore` entries for `.env`, and MySQL connection pool setup
  - [x] 1.3 Create the Express app with `/api` prefix, CORS, security headers, JSON parsing, and the central error handler middleware

  _Requirements: 10.5, 10.7_

- [ ] 2. Database schema and migrations
  - [x] 2.1 Create migration SQL for `users`, `pharmacies`, `verification_documents`, `pharmacy_employees`, `medicines`, `listings`, `reports`, `audit_logs` per the data model, with foreign keys, unique constraints, and indexes
  - [x] 2.2 Seed script for an initial administrator account and a small medicine catalog sample
  - [ ] 2.3 Verify migrations and seeds run cleanly against a local MySQL test database

  _Requirements: 5.2, 9.1_

- [x] 3. Authentication module
  - [x] 3.1 Implement `auth` module: register, login, logout, session endpoints with bcrypt hashing and JWT in HTTP-only SameSite cookies
  - [x] 3.2 Implement `authenticate` middleware (JWT validation) and `authorize` middleware (role + pharmacy ownership/employment checks)
  - [x] 3.3 Add rate limiting on auth endpoints and generic credential-failure responses (no email/password reveal)
  - [x] 3.4 API tests: register/login/logout happy path, wrong credentials, duplicate email, unauthenticated protected request

  _Requirements: 9.1–9.6, 2.1–2.3_

- [x] 4. Customer accounts module
  - [x] 4.1 Implement `users` module: get/update own profile, update credentials (verify current password, re-hash new)
  - [x] 4.2 API tests: profile update validation, credential update requiring current password, cross-user access denied

  _Requirements: 2.4, 2.5, 9.4_

- [x] 5. Medicines catalog and public search
  - [x] 5.1 Implement `medicines` module: public search by name/keyword with location filtering of listing pharmacies; admin CRUD with uniqueness and deactivation rules
  - [x] 5.2 API tests: anonymous search, empty results, non-admin catalog management denied, deactivate prevents new listings

  _Requirements: 1.1–1.4, 1.8, 6.1–6.4_

- [x] 6. Pharmacies and verification
  - [x] 6.1 Implement `pharmacies` module: owner registration creating status Pending with document upload (type/size restricted, stored outside public paths), profile updates, own status view
  - [x] 6.2 Implement admin verification endpoints: review submission + documents, approve, reject with required reason; record audit log entries transactionally
  - [x] 6.3 Implement public pharmacy details endpoint (name, address, contact, hours, verification status) and document access restricted to admin/owning pharmacy
  - [x] 6.4 API tests: pending status on registration, only approved pharmacies' listings public, rejection reason required, document access denied to others

  _Requirements: 3.1–3.7, 7.3, 10.6_

- [x] 7. Listings module
  - [x] 7.1 Implement `listings` module: pharmacy-scoped create (catalog medicine required, price + availability required), update price, update availability/quantity with `availability_updated_at` timestamp, deactivate
  - [x] 7.2 Public listing queries: listings per medicine with price and last-update time, only from approved pharmacies and active listings
  - [x] 7.3 API tests: invalid listing data rejected, cross-pharmacy listing access denied, catalog FK enforced, timestamp updates on availability change

  _Requirements: 5.1–5.6, 1.5, 3.6_

- [x] 8. Employees module
  - [x] 8.1 Implement `employees` module: owner-scoped employee account creation with permissions, listing of employees, deactivation revoking access
  - [x] 8.2 API tests: only owner manages employees, deactivated employee denied dashboard access, employee permission boundaries

  _Requirements: 4.2, 4.3, 4.5, 9.4_

- [x] 9. Reports and admin module
  - [x] 9.1 Implement `reports` module: authenticated-optional submission, admin listing, status/action updates with audit records
  - [x] 9.2 Implement `admin` module: account management (customers/pharmacies), audit log viewing, all endpoints admin-only
  - [x] 9.3 API tests: report submission and lifecycle, non-admin denial across admin endpoints, audit records written

  _Requirements: 8.1–8.3, 7.1, 7.2, 7.4, 7.5_

- [x] 10. Authorization test matrix
  - [x] 10.1 Systematic test sweep over all protected endpoints × roles (anonymous, customer, foreign pharmacy owner, own pharmacy employee, admin) asserting allow/deny

  _Requirements: 4.4, 6.4, 7.5, 9.3–9.5_

- [ ] 11. Frontend foundation
  - [ ] 11.1 Scaffold React app: layouts (Public, Pharmacy, Admin), router, `AuthContext`, API service layer with credentials
  - [ ] 11.2 Shared components implementing loading, success, empty, and error states; responsive layout scaffolding

  _Requirements: 11.1–11.4_

- [ ] 12. Public frontend pages
  - [ ] 12.1 Search page with keyword input, location filter, and results (medicine info, strength, dosage form)
  - [ ] 12.2 Medicine detail page with listing pharmacies, prices, and availability update times
  - [ ] 12.3 Pharmacy detail page (address, contact, hours, verification status) with contact option and empty states

  _Requirements: 1.1–1.8_

- [ ] 13. Customer account pages
  - [ ] 13.1 Login/register pages with form validation and auth error display; profile and credential update pages

  _Requirements: 2.1–2.5, 11.3, 11.4_

- [ ] 14. Pharmacy dashboard frontend
  - [ ] 14.1 Dashboard shell with verification status display and pharmacy info editing
  - [ ] 14.2 Listings manager: create from catalog search, edit price/availability, deactivate
  - [ ] 14.3 Employees manager: create, list, deactivate employees

  _Requirements: 3.2, 3.3, 4.1, 5.3–5.5, 11.3_

- [ ] 15. Admin dashboard frontend
  - [ ] 15.1 Verification queue: review submissions/documents, approve/reject with reason
  - [ ] 15.2 Catalog manager, accounts manager, reports manager, audit log view

  _Requirements: 6.1–6.3, 7.1–7.4, 8.2, 8.3_

- [ ] 16. Frontend component and end-to-end tests
  - [ ] 16.1 Component tests for forms, validation messages, and loading/empty/error states
  - [ ] 16.2 E2E smoke covering the MVP acceptance scenarios of Requirement 12 (search without account, owner registers → admin approves → listing public, employee management, report submission and resolution)

  _Requirements: 11.2–11.4, 12.1–12.5_

- [ ] 17.1 Optional: seed demo data script and README run instructions for local development

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3"] },
    { "id": 2, "tasks": ["3.1", "3.2", "3.3", "3.4"] },
    { "id": 3, "tasks": ["4.1", "4.2", "5.1", "5.2"] },
    { "id": 4, "tasks": ["6.1", "6.2", "6.3", "6.4", "7.1", "7.2", "7.3"] },
    { "id": 5, "tasks": ["8.1", "8.2", "9.1", "9.2", "9.3"] },
    { "id": 6, "tasks": ["10.1", "11.1", "11.2"] },
    { "id": 7, "tasks": ["12.1", "12.2", "12.3", "13.1"] },
    { "id": 8, "tasks": ["14.1", "14.2", "14.3", "15.1", "15.2"] },
    { "id": 9, "tasks": ["16.1", "16.2", "17.1"] }
  ]
}
```
