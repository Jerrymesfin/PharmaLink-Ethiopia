# PharmaLink Ethiopia — System Architecture

**Document:** architecture.md  
**Version:** 1.0  
**Status:** Initial Draft

---

## 1. Architecture Overview

PharmaLink Ethiopia will use a modular monolithic architecture.

The application will consist of:

- A React frontend.
- A Node.js and Express backend.
- A MySQL relational database.
- A REST API connecting the frontend and backend.

The frontend, backend, and database will be organized as separate application layers within one project.

The backend will be organized into feature-based modules to keep responsibilities clear without introducing unnecessary architectural complexity.

### Architecture Goals

- Keep the system simple and maintainable.
- Separate frontend, backend, and database responsibilities.
- Organize backend functionality by business domain.
- Maintain secure authentication and authorization.
- Avoid unnecessary abstractions and dependencies.
- Support future growth without premature complexity.

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js |
| Language | JavaScript |
| Frontend tooling | Vite |
| Styling | CSS |
| Backend | Node.js |
| Backend framework | Express.js |
| API style | REST API |
| Database | MySQL |
| Database driver | mysql2 |
| Authentication | JWT |
| Password hashing | bcrypt |
| Version control | Git |
| Repository hosting | GitHub |

Additional dependencies should only be introduced when they solve a real project requirement.

## 3. High-Level System Architecture

The application follows a three-layer structure.

### Presentation Layer

Responsible for:

- Displaying the user interface.
- Handling user interactions.
- Managing frontend state.
- Sending API requests.
- Displaying API responses and errors.

Technology: React.js.

### Application Layer

Responsible for:

- Processing incoming API requests.
- Authentication and authorization.
- Validating input.
- Executing business rules.
- Communicating with the database.
- Returning appropriate responses.

Technology: Node.js and Express.js.

### Data Layer

Responsible for:

- Storing application data.
- Maintaining relationships between records.
- Enforcing database constraints.
- Supporting database queries and transactions.

Technology: MySQL.

### Request Flow

1. A user interacts with the React interface.
2. React sends an HTTP request to the Express API.
3. Express validates the request and checks authorization.
4. The backend executes the required business logic.
5. The database is queried or updated when necessary.
6. The backend returns a JSON response.
7. React updates the interface.

## 4. Project Structure

The project should follow this initial organization:

```text
pharmalink/
│
├── AGENTS.md
│
├── docs/
│   ├── requirements.md
│   ├── architecture.md
│   └── adr/
│
├── ui/
│   ├── design.md
│   ├── designs/
│   └── assets/
│
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── context/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── modules/
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   └── package.json
│
├── .gitignore
└── README.md
```

This is the intended starting structure, not a requirement to create every folder immediately.

Folders and files should be added when actual implementation needs them.

## 5. Frontend Architecture

The frontend will use React with functional components and hooks.

### Responsibilities

- Render customer-facing pages.
- Render pharmacy dashboards.
- Render administration interfaces.
- Handle form submissions and validation.
- Communicate with backend APIs.
- Manage authentication state.
- Display loading, success, empty, and error states.

### Organization

**components/**

Reusable interface components such as buttons, inputs, navigation, cards, and modals.

**pages/**

Application pages organized around user-facing functionality.

**layouts/**

Shared layouts for public pages, pharmacy dashboards, and administration pages.

**hooks/**

Reusable custom React hooks when needed.

**services/**

Centralized API communication functions.

**context/**

Shared application state when genuinely necessary, including authentication state.

**utils/**

Small reusable helper functions.

### Frontend Rules

- Use reusable components where they provide clear value.
- Keep components focused on their responsibilities.
- Avoid unnecessarily large components.
- Keep API communication outside presentation components where practical.
- Do not duplicate business rules in the frontend.
- Use the Google Stitch designs as the visual reference.
- Maintain responsive layouts.

## 6. Backend Architecture

The backend will use Express.js with a feature-based modular structure.

### Responsibilities

- Provide REST API endpoints.
- Authenticate users.
- Enforce role-based permissions.
- Validate incoming requests.
- Execute application business logic.
- Manage database operations.
- Handle errors consistently.

### Backend Organization

**config/**

Database configuration and environment setup.

**middleware/**

Authentication, authorization, request validation, and error-handling middleware.

**modules/**

Business functionality organized into independent feature modules.

Initial modules:

- auth
- users
- pharmacies
- employees
- medicines
- listings
- reports
- admin

A module should only be introduced when its functionality is implemented.

Each module may contain:

- Routes: API endpoint definitions.
- Controller: Request and response handling.
- Service: Business logic.
- Validation: Request validation schemas when needed.

Database queries can be kept in the service layer initially. Introduce a separate repository layer only if the application develops a genuine need for it.

**utils/**

Shared helper functions.

### Backend Rules

- Keep controllers lightweight.
- Keep business logic in services.
- Validate incoming data.
- Use parameterized SQL queries.
- Handle errors centrally.
- Avoid duplicated business logic.
- Never trust frontend authorization checks alone.

## 7. Database Architecture

MySQL will be the primary relational database.

The database will use relational tables with appropriate primary keys, foreign keys, unique constraints, and indexes.

### Initial Database Domains

- Users and authentication.
- Pharmacies.
- Pharmacy employees and permissions.
- Medicine catalog.
- Pharmacy medicine listings.
- Pharmacy verification.
- Platform reports.
- Administrative activity.

### Important Database Principles

1. Use a central medicine catalog.
2. Pharmacy listings must reference existing catalog medicines.
3. Each listing must belong to a pharmacy.
4. Store medicine prices and availability in pharmacy listings.
5. Record when availability information was last updated.
6. Enforce relationships using foreign keys.
7. Use transactions for operations involving multiple related database changes.
8. Avoid unnecessary duplicated data.
9. Use appropriate indexes for frequently searched fields.
10. Store timestamps consistently.

The detailed database schema should be maintained through the actual database implementation rather than duplicated throughout multiple documentation files.

## 8. API Architecture

The frontend and backend will communicate through RESTful HTTP endpoints.

### API Conventions

- Use `/api` as the API base prefix.
- Use resource-oriented endpoint names.
- Use HTTP methods according to their intended operations.
- Exchange data using JSON.
- Return appropriate HTTP status codes.
- Validate incoming requests.
- Return consistent error responses.

### Initial API Resource Groups

| Resource | Responsibility |
|---|---|
| /api/auth | Authentication |
| /api/users | User accounts |
| /api/pharmacies | Pharmacy information |
| /api/employees | Pharmacy employee management |
| /api/medicines | Medicine catalog |
| /api/listings | Pharmacy medicine listings |
| /api/reports | Platform reports |
| /api/admin | Administrative operations |

Exact endpoints should be introduced alongside their corresponding features.

## 9. Authentication and Authorization

Authentication will use JSON Web Tokens (JWT).

### Authentication

- Users must authenticate before accessing protected resources.
- Passwords must be hashed using bcrypt.
- Authentication tokens must be validated on protected requests.
- Tokens must not be stored in insecure locations.
- Authentication failures must return appropriate responses.

For browser-based authentication, prefer secure, HTTP-only cookies with appropriate SameSite and Secure settings.

### User Roles

Initial roles:

- Customer
- Pharmacy Owner
- Pharmacy Employee
- Administrator

### Authorization Rules

- Customers must not access pharmacy management functionality.
- Pharmacy owners can manage their own pharmacy.
- Pharmacy employees can only access authorized pharmacy functionality.
- Administrators can access authorized administrative functionality.
- Users must not access another user's private resources without permission.
- Pharmacy employee permissions use `view_listings` and `manage_listings`; owners bypass employee permission checks.
- Deactivating an employee also invalidates their existing sessions by incrementing their user token version.
- Reports accept anonymous submissions; a supplied session cookie is still validated and linked to the report.
- Administrators cannot modify administrator accounts or their own account through account management; account status changes invalidate existing sessions.
- Report status changes and account updates are committed with their audit records in one transaction.

Authorization must be enforced on the backend.

## 10. Security Principles

Security must be considered throughout development.

- Store secrets in environment variables.
- Never commit `.env` files.
- Hash passwords securely.
- Use parameterized SQL queries.
- Validate and sanitize untrusted input.
- Implement role-based access control.
- Protect sensitive pharmacy verification documents.
- Restrict file uploads by type and size.
- Apply appropriate CORS configuration.
- Protect authentication endpoints against abuse.
- Avoid exposing internal errors or sensitive information.
- Apply appropriate security headers.
- Avoid storing unnecessary sensitive customer information.

## 11. Error Handling and Validation

The backend must provide centralized error handling.

Errors should:

- Return appropriate HTTP status codes.
- Include understandable error messages.
- Avoid exposing stack traces in production.
- Be logged appropriately on the server.

Validate important data at the backend even when frontend validation exists.

The frontend should display understandable messages rather than raw server errors.

## 12. Testing Strategy

Testing should be introduced alongside implementation.

### Frontend

- Test important user interactions.
- Test forms and validation.
- Test important component behavior.

### Backend

- Test API endpoints.
- Test authentication and authorization.
- Test business rules.
- Test invalid inputs and failure scenarios.

### Integration

- Verify frontend and backend communication.
- Verify database operations.
- Test important end-to-end user workflows.

Prioritize tests around authentication, pharmacy verification, medicine listings, and permissions.

## 13. Development and Deployment

### Development Environment

- Node.js for the application runtime.
- npm for package management.
- MySQL for local database development.
- Vite for frontend development.
- Express for backend development.
- Git for version control.

### Environment Configuration

Use separate environment configurations for development and production.

Environment variables should be used for:

- Database credentials.
- Database connection settings.
- JWT secrets.
- Application ports.
- Frontend and backend URLs.
- Other sensitive configuration.

Provide an `.env.example` containing placeholder values, never actual secrets.

### Deployment Direction

The frontend and backend may be deployed separately while continuing to operate as one modular monolithic application.

MySQL will be hosted using a managed or appropriately secured database environment.

Production deployment must use HTTPS and secure environment configuration.

The exact hosting providers will be selected when deployment becomes relevant.

## 14. Architectural Constraints

- Use a modular monolithic architecture.
- Do not introduce microservices for the initial MVP.
- Avoid unnecessary design patterns.
- Avoid excessive abstraction layers.
- Do not introduce technologies without a clear requirement.
- Keep the API and database responsibilities clear.
- Do not duplicate business logic between frontend and backend.
- Prioritize working functionality and maintainability over architectural complexity.

## 15. Architecture Decision Records

Important architectural decisions must be documented in `docs/adr/`.

An ADR should be created when a significant decision affects the system's structure, technology, security, data management, or long-term maintainability.

Each ADR should include:

- Title and decision number.
- Date.
- Status.
- Context.
- Decision.
- Alternatives considered.
- Consequences.

Do not create ADRs for routine implementation details.

---

**End of Document**