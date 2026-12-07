# Requirements Document

## Introduction

This document defines the requirements for implementing the PharmaLink Ethiopia frontend UI, screen by screen, from the approved mockups in `docs/designs/`. It covers the styling foundation, routing and layouts, every public/customer/pharmacy/admin screen for desktop and mobile, data-state handling, accessibility, and API integration. The Express REST API from the MVP spec is already implemented; this spec consumes it.

## Glossary

- **System**: the PharmaLink React client (`client/`).
- **Mockup**: an approved HTML design file in `docs/designs/<screen>/code.html`.
- **Design tokens**: the shared Tailwind color, typography, spacing, radius, and motion configuration embedded in every mockup.
- **Screen**: a single application route and its page component (desktop and mobile variants of the same view).
- **Anonymous user**: a visitor with no session.
- **Customer**: an authenticated user with the customer role.
- **Pharmacy owner**: an authenticated user who owns a pharmacy record.
- **Pharmacy employee**: an authenticated user linked to a pharmacy with permission flags.
- **Admin**: an authenticated platform administrator.
- **API**: the Express REST backend under `/api`.

## Requirements

### Requirement 1: Design token foundation

**User Story:** As a developer, I want a single styling foundation ported from the mockups so every screen is visually consistent.

#### Acceptance Criteria

1.1 THE System SHALL implement the mockup's design tokens (colors, typography scale, gutters, radii, motion durations) as a single Tailwind configuration used by all screens.

1.2 THE System SHALL load the Inter and JetBrains Mono fonts and the Material Symbols Outlined icon set as production assets without the Tailwind CDN.

1.3 WHEN Tailwind classes from a mockup are used in a component, THEN THE System SHALL render with visually equivalent results without style rewrites.

### Requirement 2: Routing, layouts, and guards

**User Story:** As any user, I want the right layout and navigation for my role so I can reach the screens available to me.

#### Acceptance Criteria

2.1 THE System SHALL provide public, pharmacy, and admin layouts with the navigation structure of their mockups (top nav for public; sidebar desktop and drawer/bottom-nav mobile for pharmacy and admin).

2.2 WHEN an anonymous or wrong-role user opens a protected route, THEN THE System SHALL redirect them to login with a return path, or to the home page for authenticated non-admins on admin routes.

2.3 WHEN an employee's permission flags exclude a feature, THEN THE System SHALL hide that feature's navigation entry.

2.4 WHEN the viewport is 768px or narrower, THEN THE System SHALL render each screen's mobile adaptation matching its mobile mockup (stacked forms, drawer navigation, full-width actions).

### Requirement 3: Customer home screen

**User Story:** As an anonymous user, I want the home screen so I can start a medicine search without an account.

#### Acceptance Criteria

3.1 THE System SHALL render the home screen per `customer_home_page` / `customer_home_mobile`: hero, medicine name search, location filter, popular search chips, and value sections.

3.2 WHEN a search is submitted, THEN THE System SHALL navigate to the search results screen with query and location parameters.

### Requirement 4: Medicine search results screen

**User Story:** As a customer, I want search results so I can find medicines and see which pharmacies list them.

#### Acceptance Criteria

4.1 WHEN a search runs, THEN THE System SHALL display result cards (medicine name, strength, dosage form, number of listing pharmacies) per the mockup.

4.2 THE System SHALL keep the search keyword and location filter in the URL as shareable parameters and apply the location filter to results.

4.3 WHEN a search returns no results, THEN THE System SHALL show the mockup's empty state with suggestion chips.

4.4 THE System SHALL paginate search results.

### Requirement 5: Medicine details screen

**User Story:** As a customer, I want medicine details so I can compare listing pharmacies, prices, and freshness.

#### Acceptance Criteria

5.1 THE System SHALL display catalog information (name, strength, dosage form, description) and a listings table with pharmacy, verification badge, price, and availability last-updated time.

5.2 THE System SHALL show only listings from approved pharmacies and active listings as returned by the API.

5.3 WHEN the medicine has no listings, THEN THE System SHALL show the empty-state panel.

### Requirement 6: Pharmacy details screen

**User Story:** As a customer, I want pharmacy details so I can contact or visit the pharmacy.

#### Acceptance Criteria

6.1 THE System SHALL display the pharmacy profile (name, address, phone, operating hours, verification status badge) per `pharmacy_details_contact` / `pharmacy_details_mobile`.

6.2 THE System SHALL provide a contact action and list the pharmacy's listed medicines.

6.3 WHEN the pharmacy is not found, THEN THE System SHALL show a not-found state with a return-to-search link.

### Requirement 7: Customer authentication screens

**User Story:** As a customer, I want login and registration so I can manage my account.

#### Acceptance Criteria

7.1 THE System SHALL render login and registration per `customer_login` / `customer_registration` mockups with client-side validation and inline field errors.

7.2 WHEN credentials are invalid, THEN THE System SHALL display a generic invalid-credentials message without revealing which field failed.

7.3 WHEN registration succeeds, THEN THE System SHALL establish the session and route the user to their original destination or home.

7.4 WHEN a logged-in user logs out, THEN THE System SHALL clear the session and return to the public state.

### Requirement 8: Pharmacy registration screen

**User Story:** As a pharmacy owner, I want to register my pharmacy so it can enter verification.

#### Acceptance Criteria

8.1 THE System SHALL render the multi-section registration form per `pharmacy_registration` (pharmacy info, address, contact, license number, verification document upload).

8.2 WHEN the document is missing or exceeds type/size limits, THEN THE System SHALL show inline validation before submission.

8.3 WHEN registration succeeds, THEN THE System SHALL show the pending-verification state and route the owner to the pharmacy dashboard.

### Requirement 9: Pharmacy dashboard screen

**User Story:** As a pharmacy owner or employee, I want a dashboard so I can see verification status and manage the pharmacy.

#### Acceptance Criteria

9.1 THE System SHALL render the dashboard per `pharmacy_dashboard` (+ mobile): stat cards (active listings, out-of-stock, employees), verification status panel, and quick actions.

9.2 WHEN verification is rejected, THEN THE System SHALL display the rejection reason.

9.3 WHILE the pharmacy is not approved, THEN THE System SHALL block listings creation and communicate that listing goes live after approval.

### Requirement 10: Pharmacy listings manager

**User Story:** As a pharmacy owner or permitted employee, I want to manage listings so customers see current stock and prices.

#### Acceptance Criteria

10.1 THE System SHALL render the listings manager per `pharmacy_medicine_listings` (+ mobile): listing table, create-listing flow from catalog search, price/quantity editing, and deactivation.

10.2 WHEN a listing's price or availability changes, THEN THE System SHALL update the row in place and show the new last-updated time.

10.3 WHEN a create or update fails validation, THEN THE System SHALL display field-level errors and keep entered values.

### Requirement 11: Employee management screen

**User Story:** As a pharmacy owner, I want to manage employees so my staff can help with limited permissions.

#### Acceptance Criteria

11.1 THE System SHALL render the employees screen per `pharmacy_employee_management`: employee table, create modal with permission checkboxes, and deactivation with confirmation.

11.2 WHEN an employee is deactivated, THEN THE System SHALL immediately reflect removed access in the table state.

11.3 WHILE an employee user views this screen, THEN THE System SHALL deny access (owner-only).

### Requirement 12: Pharmacy profile management screen

**User Story:** As a pharmacy owner, I want to edit my pharmacy profile so customers see current information.

#### Acceptance Criteria

12.1 THE System SHALL render the profile editor per `pharmacy_profile_management` with the same fields as registration, prefilled from the API.

12.2 WHEN profile updates are saved, THEN THE System SHALL show a success confirmation and updated values.

### Requirement 13: Admin dashboard screen

**User Story:** As an admin, I want a dashboard so I can monitor platform activity.

#### Acceptance Criteria

13.1 THE System SHALL render the admin dashboard per `admin_dashboard` (+ mobile): stat cards (pending verifications, approved pharmacies, customers, open reports), recent activity, and quick links to queues.

### Requirement 14: Admin pharmacy verification screen

**User Story:** As an admin, I want a verification queue so I can review and approve or reject pharmacies.

#### Acceptance Criteria

14.1 THE System SHALL render the queue per `admin_pharmacy_verification` (+ mobile) with pending submissions and a detail view showing submitted info and documents.

14.2 WHEN an admin rejects a pharmacy, THEN THE System SHALL require a reason before submission.

14.3 WHEN a decision completes, THEN THE System SHALL remove the pharmacy from the queue and show a confirmation.

### Requirement 15: Admin medicine catalog screen

**User Story:** As an admin, I want to manage the medicine catalog so listings reference verified entries.

#### Acceptance Criteria

15.1 THE System SHALL render the catalog manager per `admin_medicine_catalog`: searchable table, create/edit medicine (name, strength, dosage form, description), and deactivation with guard.

15.2 WHEN an admin deactivates a catalog medicine, THEN THE System SHALL show the guard message that new listings for it are blocked.

### Requirement 16: Admin users & pharmacies screen

**User Story:** As an admin, I want to manage accounts so I can administer customers and pharmacies.

#### Acceptance Criteria

16.1 THE System SHALL render the accounts manager per `admin_users_pharmacies`: customers and pharmacies tabs with search, filter, and account status actions.

### Requirement 17: Admin reports and audit screens

**User Story:** As an admin, I want to handle reports and review the audit log so platform decisions are traceable.

#### Acceptance Criteria

17.1 THE System SHALL render the reports manager per `admin_platform_reports`: report list with status filter, detail view, and resolution action with note.

17.2 THE System SHALL provide an audit log view (admin layout table patterns) of recorded admin actions.

### Requirement 18: Data states

**User Story:** As any user, I want clear feedback while data loads, fails, or is absent.

#### Acceptance Criteria

18.1 WHILE data for a screen loads, THEN THE System SHALL show loading indicators per the mockup patterns (skeletons/spinners).

18.2 WHEN an API request fails, THEN THE System SHALL show an error card with a retry action and never a blank screen.

18.3 WHEN a list is empty, THEN THE System SHALL show the screen's empty state with guidance.

### Requirement 19: Accessibility and responsiveness

**User Story:** As any user, I want keyboard- and screen-reader-usable, responsive screens.

#### Acceptance Criteria

19.1 THE System SHALL provide labels for all inputs, focus-visible rings per the token config, `aria-hidden` decorative icons, and icon-only buttons with accessible names.

19.2 THE System SHALL remain operable by keyboard for navigation, modals, and tables.

### Requirement 20: API integration

**User Story:** As a developer, I want one API layer so screens consume the backend consistently.

#### Acceptance Criteria

20.1 THE System SHALL send all requests with cookies included and normalize errors into a common shape (`status`, `message`, `fieldErrors`).

20.2 WHEN the session is lost during use, THEN THE System SHALL redirect to login and preserve the intended destination.
