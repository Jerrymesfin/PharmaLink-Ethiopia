# Requirements Document

## Introduction

PharmaLink Ethiopia is a web-based medicine discovery and pharmacy availability platform connecting customers with pharmacies in Ethiopia. Customers can search medicines, discover listing pharmacies, compare prices, and contact pharmacies to confirm availability. Pharmacies manage profiles, medicine listings, prices, and availability; administrators oversee pharmacy verification and platform operations.

This document specifies the MVP of PharmaLink Ethiopia, derived from the product requirements and system architecture documents in `docs/`. The platform is a modular monolith: a React frontend, a Node.js/Express REST backend, and a MySQL database.

## Glossary

- **System / Platform**: The PharmaLink Ethiopia web application (frontend + backend + database).
- **Customer**: An end user searching for medicines; may optionally hold a customer account.
- **Pharmacy Owner**: A registered user who owns a pharmacy account and manages its information, listings, and employees.
- **Pharmacy Employee**: A user authorized by a pharmacy owner to access permitted pharmacy management functionality.
- **Administrator**: An authorized platform user who manages users, the medicine catalog, verification, and reports.
- **Medicine Catalog**: The central platform-maintained list of medicine entries (name, description, strength, dosage form).
- **Listing**: A pharmacy's record of a catalog medicine, containing price, availability status, quantity, and last-update time.
- **Verification Status**: A pharmacy's approval state: Pending, Approved, or Rejected.
- **Report**: A submission about incorrect information, suspicious listings, or other platform issues.
- **JWT**: JSON Web Token used for authentication.

## Requirements

### Requirement 1: Public Medicine Discovery

**User Story:** As a Customer, I want to search for medicines and see which pharmacies list them, so that I can find where to buy a medicine without visiting pharmacies in person.

#### Acceptance Criteria

- WHEN a visitor accesses medicine search, THEN THE System SHALL allow searching by medicine name or keyword without authentication.
- WHEN a search is performed, THEN THE System SHALL return matching catalog medicines with name, description, strength, and dosage form when available.
- WHEN a search is performed, THEN THE System SHALL apply location filtering to the results when a location filter is supplied.
- WHEN a Customer selects a medicine, THEN THE System SHALL display the pharmacies listing it together with each listing's price.
- WHEN a listing is displayed, THEN THE System SHALL show when its availability information was last updated.
- WHEN a Customer views a pharmacy, THEN THE System SHALL display the pharmacy name, address, contact information, operating hours, and verification status.
- WHEN a Customer chooses to contact a pharmacy, THEN THE System SHALL present the pharmacy's contact information for confirming availability.
- IF a search matches no medicines, THEN THE System SHALL display an empty-state result indicating no matches.

_Requirements: 1.1–1.8 cover docs/requirements.md §5.1._

### Requirement 2: Customer Accounts

**User Story:** As a Customer, I want to optionally create and manage an account, so that my information is saved while search remains open to everyone.

#### Acceptance Criteria

- WHEN a visitor registers with a valid unique email and password, THEN THE System SHALL create a Customer account with the password securely hashed with bcrypt.
- WHEN a registered user submits correct credentials, THEN THE System SHALL authenticate the user and issue a session via secure HTTP-only cookies.
- WHEN an authenticated user requests logout, THEN THE System SHALL invalidate the session.
- WHEN an authenticated customer updates basic account information, THEN THE System SHALL persist the change after validation.
- WHEN a customer updates credentials, THEN THE System SHALL apply the update securely (re-hash new password, require current password).
- WHILE a user is not authenticated, THE System SHALL CONTINUE TO permit public medicine search and discovery.

_Requirements: 2.1–2.6 cover docs/requirements.md §5.2._

### Requirement 3: Pharmacy Registration and Verification

**User Story:** As a Pharmacy Owner, I want to register my pharmacy and submit verification documents, so that my pharmacy can be trusted and publish listings.

#### Acceptance Criteria

- WHEN a Pharmacy Owner registers a pharmacy with required information and documents, THEN THE System SHALL create the pharmacy with verification status Pending.
- WHEN a pharmacy owner submits updated pharmacy information, THEN THE System SHALL persist it after validation.
- WHEN a pharmacy owner views their pharmacy, THEN THE System SHALL display its current verification status.
- WHEN an Administrator approves a pharmacy, THEN THE System SHALL set its verification status to Approved.
- WHEN an Administrator rejects a pharmacy, THEN THE System SHALL set the status to Rejected and require a recorded rejection reason.
- IF a pharmacy is not Approved, THEN THE System SHALL NOT publish its listings publicly.
- WHEN verification documents are stored, THEN THE System SHALL restrict access to them to authorized Administrators and the owning pharmacy.

_Requirements: 3.1–3.7 cover docs/requirements.md §5.3 (owner-side) and §5.5._

### Requirement 4: Pharmacy Dashboard and Employee Access

**User Story:** As a Pharmacy Owner, I want a dashboard where I and authorized employees manage the pharmacy, so that listing information stays current.

#### Acceptance Criteria

- WHEN an approved pharmacy's owner or authorized employee signs in, THEN THE System SHALL present the pharmacy dashboard scoped to that pharmacy.
- WHEN a pharmacy owner creates an employee account, THEN THE System SHALL create it linked to the pharmacy with the permissions the owner assigns.
- WHEN a pharmacy owner deactivates an employee, THEN THE System SHALL revoke that employee's access to the pharmacy dashboard.
- IF a user is not the owning pharmacy's owner or an authorized employee, THEN THE System SHALL deny access to that pharmacy's management functionality.
- WHEN an employee performs a permitted action, THEN THE System SHALL enforce the action within the employee's assigned permissions.

_Requirements: 4.1–4.5 cover docs/requirements.md §5.3 (dashboard/employee)._

### Requirement 5: Medicine Listings

**User Story:** As a Pharmacy Owner or Employee, I want to create and update listings from the central catalog, so that customers see accurate prices and availability.

#### Acceptance Criteria

- WHEN a pharmacy user creates a listing, THEN THE System SHALL require selection of an existing catalog medicine and a price and availability status.
- WHEN a listing references a medicine, THEN THE System SHALL reference the central catalog entry via foreign key rather than creating a duplicate medicine record.
- WHEN a pharmacy user updates a listing's price, THEN THE System SHALL persist the new price.
- WHEN a pharmacy user updates availability status or quantity, THEN THE System SHALL persist the update and record the last-availability-update timestamp.
- WHEN a pharmacy user deactivates or removes a listing, THEN THE System SHALL stop showing it publicly.
- IF a listing's required fields are missing or invalid, THEN THE System SHALL reject the update with a validation error.
- WHEN a listing is displayed publicly, THEN THE System SHALL include a disclaimer-equivalent behavior by showing its last update time (availability is not a stock guarantee).

_Requirements: 5.1–5.7 cover docs/requirements.md §5.4 and business rules 4–8._

### Requirement 6: Central Medicine Catalog Administration

**User Story:** As an Administrator, I want to manage the medicine catalog, so that pharmacies list medicines against accurate, deduplicated entries.

#### Acceptance Criteria

- WHEN an Administrator creates a catalog medicine, THEN THE System SHALL store its name, description, strength, and dosage form and enforce uniqueness of catalog entries.
- WHEN an Administrator updates a catalog medicine, THEN THE System SHALL persist the change and keep existing listings referencing the entry.
- WHEN an Administrator deactivates a catalog medicine, THEN THE System SHALL prevent new listings of it while retaining existing references.
- IF a non-administrator attempts catalog management, THEN THE System SHALL deny the operation.

_Requirements: 6.1–6.4 cover docs/requirements.md §5.6 (catalog)._

### Requirement 7: Administration

**User Story:** As an Administrator, I want an administration dashboard, so that I can manage accounts, verification, and reports.

#### Acceptance Criteria

- WHEN an Administrator signs in, THEN THE System SHALL present the administration dashboard restricted to administrator functions.
- WHEN an Administrator manages a customer or pharmacy account, THEN THE System SHALL apply the change with proper authorization.
- WHEN an Administrator reviews a verification request, THEN THE System SHALL show the submitted registration information and documents.
- WHEN an Administrator takes an administrative action, THEN THE System SHALL record an audit record of the action, actor, and time.
- IF a non-administrator attempts administrative operations, THEN THE System SHALL deny access with an appropriate response.

_Requirements: 7.1–7.5 cover docs/requirements.md §5.6._

### Requirement 8: Platform Reporting

**User Story:** As a user, I want to report incorrect or suspicious information, so that platform quality is maintained.

#### Acceptance Criteria

- WHEN a customer or authorized user submits a report, THEN THE System SHALL record it with the reporting user (when authenticated), target, description, and time.
- WHEN an Administrator views reports, THEN THE System SHALL list submitted reports with their details.
- WHEN an Administrator updates a report's status or action taken, THEN THE System SHALL persist the update.

_Requirements: 8.1–8.3 cover docs/requirements.md §5.7._

### Requirement 9: Authentication and Authorization

**User Story:** As the platform, I want secure authentication and role-based authorization, so that users only access resources they own or are permitted.

#### Acceptance Criteria

- THE System SHALL hash all user passwords with bcrypt and never store plaintext passwords.
- THE System SHALL validate JWT authentication on every protected request.
- WHEN an unauthenticated user requests a protected resource, THEN THE System SHALL return an authentication error response.
- WHEN a user requests a resource belonging to another user's pharmacy without permission, THEN THE System SHALL deny the request.
- WHILE processing any request, THE System SHALL enforce authorization on the backend regardless of frontend checks.
- WHEN authentication fails, THEN THE System SHALL return an appropriate error without revealing whether the email or password was wrong.

_Requirements: 9.1–9.6 cover docs/requirements.md §7.3 and docs/architecture.md §9._

### Requirement 10: Validation, Error Handling, and Security

**User Story:** As the platform, I want consistent validation and safe error handling, so that bad input and failures never corrupt data or leak information.

#### Acceptance Criteria

- WHEN a request contains invalid input, THEN THE System SHALL validate it on the backend and return a descriptive validation error.
- WHEN a database operation is needed, THEN THE System SHALL use parameterized SQL queries.
- WHEN an operation involves multiple related database changes, THEN THE System SHALL apply them within a transaction.
- WHEN an error occurs, THEN THE System SHALL return an appropriate HTTP status and understandable message without stack traces in production.
- THE System SHALL store secrets in environment variables and never commit them to version control.
- THE System SHALL restrict file uploads (verification documents) by type and size.
- THE System SHALL apply appropriate CORS configuration and security headers.

_Requirements: 10.1–10.7 cover docs/architecture.md §10–§11._

### Requirement 11: Responsive and Usable Interface

**User Story:** As a user on any device, I want a responsive interface, so that I can use the platform on desktop, tablet, and mobile.

#### Acceptance Criteria

- THE System SHALL render a responsive interface that works on desktop, tablet, and mobile screen sizes.
- WHEN a page is loading or an operation is in progress, THEN THE System SHALL display loading states.
- WHEN an operation fails, THEN THE System SHALL display an understandable message rather than a raw server error.
- WHEN a list or result set is empty, THEN THE System SHALL display an empty state.

_Requirements: 11.1–11.4 cover docs/requirements.md §7.1 and §7.4 (UI side)._

### Requirement 12: MVP Completion Acceptance

**User Story:** As the product owner, I want the MVP acceptance scenarios verifiable, so that I know the release is functionally complete.

#### Acceptance Criteria

- WHEN a customer searches for a medicine without registering, THEN THE System SHALL return relevant medicines and the pharmacies listing them with prices and update times.
- WHEN a pharmacy owner registers, is approved, and manages listings, THEN THE System SHALL publish those listings publicly.
- WHEN a pharmacy owner manages employees, THEN THE System SHALL reflect created and deactivated access immediately.
- WHEN an administrator manages the catalog and accounts, THEN THE System SHALL apply the changes with audit records.
- WHEN a user submits a report and an administrator manages it, THEN THE System SHALL track the report to resolution.
