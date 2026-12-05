# Design Document

## Overview

PharmaLink Ethiopia is implemented as a modular monolith: a React (Vite) frontend, a Node.js/Express REST backend, and a MySQL database, following `docs/architecture.md`. This design covers the MVP features defined in the requirements: public medicine discovery, customer accounts, pharmacy registration/verification, pharmacy dashboard with employee access, medicine listings, catalog administration, administration dashboard, and platform reporting.

## Key Decisions

1. **Modular monolith** — one repository, three layers (client/, server/, MySQL). No microservices for the MVP.
2. **Feature-based backend modules** — auth, users, pharmacies, employees, medicines, listings, reports, admin; each with routes, controller, service, and validation.
3. **Central medicine catalog** — pharmacies reference catalog entries via foreign keys; listings never create medicine records.
4. **JWT in HTTP-only cookies** — secure, SameSite cookies; tokens validated on every protected request.
5. **Service-layer SQL** — parameterized mysql2 queries in services; a repository layer is introduced only if a genuine need emerges.
6. **No property-based testing** — the behavior is CRUD, UI rendering, and role-gated flows; the suitable strategies are example-based API tests, an authorization test matrix, and end-to-end integration tests.

## Architecture

```mermaid
flowchart TD
  subgraph Client[React Frontend - Vite]
    P[pages] --> C[components / layouts]
    P --> S[services - API calls]
    S --> CTX[context - auth state]
  end
  subgraph Server[Express Backend]
    MW[middleware: auth, rbac, validation, errors] --> M[modules: auth, users, pharmacies, employees, medicines, listings, reports, admin]
    M --> SV[services - business logic + parameterized SQL]
  end
  DB[(MySQL)]
  Client -->|REST /api| MW
  SV --> DB
```

Request flow: React sends HTTP → Express middleware authenticates/authorizes and validates → module service executes business rules → MySQL queried transactionally → JSON response → React updates UI (loading/success/empty/error states).

## Project Structure

As defined in `docs/architecture.md` §4: `client/src/` (components, pages, layouts, hooks, services, context, utils) and `server/src/` (config, middleware, modules, utils, app.js, server.js).

## Components and Interfaces

### Backend Components

Each module follows: `routes.js` (endpoint definitions), `controller.js` (request/response handling), `service.js` (business logic, SQL), `validation.js` (schemas). Controllers stay lightweight; business logic lives in services.

### Module Interfaces (REST API)

| Module | Endpoints (base) | Notes |
|---|---|---|
| auth | `/api/auth` | register, login, logout, session; bcrypt hashing; JWT cookie |
| users | `/api/users` | customer account self-management |
| pharmacies | `/api/pharmacies` | public pharmacy details; owner pharmacy info; verification documents |
| employees | `/api/employees` | owner-scoped employee CRUD and deactivation |
| medicines | `/api/medicines` | public catalog search (name/keyword, location filter); admin catalog CRUD |
| listings | `/api/listings` | public listings per medicine/pharmacy; pharmacy-scoped CRUD, price/availability updates |
| reports | `/api/reports` | submit report; admin list and status updates |
| admin | `/api/admin` | account management, verification review/approve/reject, audit log |

### Middleware

- `authenticate` — verifies JWT cookie, attaches user to request.
- `authorize(role | ownership)` — role check plus pharmacy-ownership check (owner or active employee of that pharmacy).
- `validate(schema)` — request body/query validation per route.
- `errorHandler` — central error handler: appropriate status codes, safe messages, logging; no stack traces in production.

## Data Models

```mermaid
erDiagram
  users ||--o{ pharmacy_employees : "works at"
  pharmacies ||--o{ pharmacy_employees : "employs"
  pharmacies ||--o{ listings : "publishes"
  medicines ||--o{ listings : "listed as"
  users ||--o{ reports : "submits"
  admins ||--o{ audit_logs : "records"
  admins }o--o{ pharmacies : "verifies"

  users {
    bigint id PK
    varchar email UK
    varchar password_hash
    enum role "customer|pharmacy_owner|pharmacy_employee|admin"
    boolean is_active
    int token_version
    timestamps created_at updated_at
  }
  pharmacies {
    bigint id PK
    bigint owner_user_id FK
    varchar name
    varchar address
    varchar city
    varchar phone
    varchar operating_hours
    enum verification_status "pending|approved|rejected"
    varchar rejection_reason
    timestamps
  }
  verification_documents {
    bigint id PK
    bigint pharmacy_id FK
    varchar file_path
    varchar original_name
    timestamps
  }
  pharmacy_employees {
    bigint id PK
    bigint user_id FK
    bigint pharmacy_id FK
    varchar permissions
    boolean is_active
    timestamps
  }
  medicines {
    bigint id PK
    varchar name
    text description
    varchar strength
    varchar dosage_form
    boolean is_active
    timestamps
  }
  listings {
    bigint id PK
    bigint pharmacy_id FK
    bigint medicine_id FK
    decimal price
    enum availability_status
    int available_quantity
    datetime availability_updated_at
    boolean is_active
    timestamps
  }
  reports {
    bigint id PK
    bigint reporter_user_id FK
    text description
    varchar target_type
    bigint target_id
    enum status
    text action_taken
    timestamps
  }
  audit_logs {
    bigint id PK
    bigint admin_user_id FK
    varchar action
    varchar entity_type
    bigint entity_id
    json details
    timestamps
  }
```

Key constraints: `listings(pharmacy_id, medicine_id)` uniqueness; foreign keys on all relations; indexes on `medicines(name)`, `listings(medicine_id)`, `pharmacies(city, verification_status)`, `users(email)`. A database trigger rejects listing inserts for inactive catalog medicines.

### Frontend Components

- **layouts/**: `PublicLayout` (search, results, pharmacy pages), `PharmacyLayout` (dashboard shell), `AdminLayout` (admin dashboard shell).
- **pages/**: Search/Results, MedicineDetail (with listing pharmacies), PharmacyDetail, Login/Register, PharmacyDashboard (info, verification status), ListingsManager, EmployeesManager, AdminDashboard (accounts, catalog, verification queue, reports, audit).
- **services/**: one API module per backend resource, using fetch with credentials.
- **context/**: `AuthContext` for session state; guard components redirect unauthenticated/unauthorized users.
- **states**: every data view implements loading, success, empty, and error states (Requirement 11).

## Error Handling

Central Express error handler maps service errors to responses: 400 validation, 401 unauthenticated, 403 forbidden, 404 not found, 409 conflict (duplicate email/catalog entry), 500 internal. The frontend maps response codes to understandable messages; no stack traces or internal details reach the client in production.

## Security Design

- bcrypt password hashing; JWT in HTTP-only, SameSite=Strict cookies (Secure in production). Each token carries the user's `token_version`; logout and credential changes increment it to invalidate existing sessions for that user.
- Parameterized queries only; transactions for multi-statement operations (e.g., pharmacy + employee creation, verification status + audit).
- Verification documents stored outside public paths with type/size restrictions; served only to authorized admins and the owning pharmacy.
- Secrets via `.env` (gitignored) with a committed `.env.example` of placeholders.
- CORS restricted to the frontend origin; helmet-style security headers; rate limiting on auth endpoints.

## Testing Strategy

This feature set consists of CRUD operations, UI rendering, and role-gated side effects, so correctness is covered by the strategies below rather than generative property tests.

- **Backend example-based API tests** (supertest): each requirement's acceptance criteria as request/response examples, covering happy paths and invalid inputs.
- **Authorization test matrix**: for each protected endpoint, test every role (anonymous, customer, foreign pharmacy owner, own pharmacy employee, admin) and assert allow/deny — covers Requirements 4.4, 6.4, 7.5, 9.3–9.5.
- **Service/database integration tests** (MySQL test database): verification status gating (3.6), catalog-referential integrity of listings (5.2), transaction behavior (10.3), audit recording (7.4).
- **Frontend component tests**: forms, validation messages, loading/empty/error states, responsive layout.
- **End-to-end smoke**: MVP acceptance scenarios from Requirement 12.
