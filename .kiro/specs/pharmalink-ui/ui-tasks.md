# Implementation Plan: PharmaLink UI (all screens, desktop + mobile)

## Overview

Implement the complete PharmaLink frontend from the approved mockups in `docs/designs/`, on top of the completed Express API (MVP spec tasks 1–10). Every screen gets one responsive implementation: desktop classes from its desktop mockup, mobile adaptation from its mobile mockup where one exists, and from the established mobile patterns otherwise. Decisions and component contracts live in `.kiro/specs/pharmalink-ui/design.md`; requirements in `.kiro/specs/pharmalink-ui/requirements.md`.

## Notes

- Each task's visual contract is the named mockup folder(s) in `docs/designs/`; "responsive adaptation" means applying the established mobile patterns (stacked forms, drawer navigation, full-width buttons, collapsed tables) because no mobile mockup exists for that screen.
- Backend tasks are already complete; this plan touches only `client/` (plus a pointer update in the MVP spec's tasks.md at the end).
- Screens are grouped by role so each role's experience becomes usable at its checkpoint.

## Tasks

- [ ] 1. Styling and app foundation
  - [ ] 1.1 Install Tailwind v4 in `client/`, port the shared design tokens (colors, type scale, gutters, radii, motion) from the mockup config into `src/styles.css`, and remove the old placeholder styles
  - [ ] 1.2 Add Inter, JetBrains Mono, and Material Symbols to `index.html`; create the `Icon` wrapper component
  - [ ] 1.3 Install `react-router-dom`; set up the router, route table, and `App` shell
  - [ ] 1.4 Implement `services/api.js` (`apiFetch`, `ApiError`), `useApi`, `useDebounce`, and `useForm` hooks
  - [ ] 1.5 Implement `AuthContext` with session bootstrap, login/logout, and role helpers
  - [ ] 1.6 Build shared primitives: `Button`, `Input`, `Select`, `Textarea`, `Badge`, `Card`, `StatCard`, `Table`, `Modal`/`Drawer`, `Pagination`, `StateView`
  - [ ] 1.7 Implement `RequireRole` route guard and 404/redirect handling

  _Requirements: 1.1–1.3, 2.2, 18.1–18.2, 19.1, 20.1_

- [ ] 2. Public screens (desktop + mobile)
  - [ ] 2.1 Implement `PublicLayout` (top nav, account menu, mobile hamburger drawer, footer) per `customer_home_page` / `customer_home_mobile`
  - [ ] 2.2 Implement `HomePage` (hero, search form, popular chips, value sections) and search navigation with debounced inputs
  - [ ] 2.3 Implement `SearchResultsPage` per `medicine_search_results` (+ mobile): URL-driven `q`/`location`, result cards, location filter chips, pagination, empty state
  - [ ] 2.4 Implement `MedicineDetailsPage` per `medicine_details` with responsive adaptation: catalog header, listings table (price, verified badge, last-updated), empty state
  - [ ] 2.5 Implement `PharmacyDetailsPage` per `pharmacy_details_contact` / `pharmacy_details_mobile`: profile card, contact action, listed medicines, not-found state

  _Requirements: 2.1, 2.4, 3.1–3.2, 4.1–4.4, 5.1–5.3, 6.1–6.3_

- [ ] 3. Authentication and registration screens
  - [ ] 3.1 Implement `LoginPage` per `customer_login` (responsive adaptation): validation, generic 401 message, redirect with return path
  - [ ] 3.2 Implement `RegisterPage` per `customer_registration` (responsive adaptation): field validation, inline errors, session on success
  - [ ] 3.3 Implement `PharmacyRegisterPage` per `pharmacy_registration` (responsive adaptation): sections, document upload with client-side type/size checks, pending-verification success state

  _Requirements: 7.1–7.4, 8.1–8.3_

- [ ] 4. Pharmacy dashboard screens
  - [ ] 4.1 Implement `PharmacyLayout` (sidebar desktop, drawer/bottom-nav mobile, permission-filtered menu, verification pill)
  - [ ] 4.2 Implement `PharmacyDashboardPage` per `pharmacy_dashboard` (+ mobile): stat cards, verification status panel with rejection reason, pending-approval listing block
  - [ ] 4.3 Implement `ListingsManagerPage` per `pharmacy_medicine_listings` (+ mobile): catalog-search create flow, inline price/quantity edit with rollback, deactivate confirm
  - [ ] 4.4 Implement `EmployeesPage` per `pharmacy_employee_management` (responsive adaptation): owner-guarded table, create modal with permission checkboxes, deactivation
  - [ ] 4.5 Implement `PharmacyProfilePage` per `pharmacy_profile_management` (responsive adaptation): prefilled editor with save confirmation

  _Requirements: 2.2–2.4, 9.1–9.3, 10.1–10.3, 11.1–11.3, 12.1–12.2_

- [ ] 5. Admin screens
  - [ ] 5.1 Implement `AdminLayout` (sidebar nav, mobile drawer)
  - [ ] 5.2 Implement `AdminDashboardPage` per `admin_dashboard` (+ mobile): stat cards, recent activity, quick links
  - [ ] 5.3 Implement `VerificationsPage` per `admin_pharmacy_verification` (+ mobile): queue, detail with document access, approve/reject modals with required reason
  - [ ] 5.4 Implement `CatalogPage` per `admin_medicine_catalog` (responsive adaptation): searchable table, create/edit, deactivation with guard message
  - [ ] 5.5 Implement `AccountsPage` per `admin_users_pharmacies` (responsive adaptation): customers/pharmacies tabs, search/filter, status actions
  - [ ] 5.6 Implement `ReportsPage` per `admin_platform_reports` (responsive adaptation): status filter, detail view, resolution with note
  - [ ] 5.7 Implement `AuditLogPage` using the admin table patterns: timestamped admin action list

  _Requirements: 2.1–2.4, 13.1, 14.1–14.3, 15.1–15.2, 16.1, 17.1–17.2_

- [ ] 6. Verification, tests, and spec wiring
  - [ ] 6.1 Component tests (Vitest + Testing Library): form validation messages, `Table` mobile collapse, `StateView` branches, route guards, `Badge` tones
  - [ ] 6.2 API-layer tests for `apiFetch` error normalization and query serialization
  - [ ] 6.3 Playwright smoke per role: anonymous search flow, customer login, pharmacy registration → listing, admin approval visibility
  - [ ] 6.4 Responsive and accessibility sweep at 375/768/1280px across all screens (focus rings, labels, icon aria, contrast)
  - [ ] 6.5 Update `.kiro/specs/pharmalink-mvp/tasks.md`: replace placeholder tasks 11–16 with a pointer to this spec's `ui-tasks.md`

  _Requirements: 18.1–18.3, 19.1–19.2, 20.2_

## Checkpoints

- After task 1: app runs with tokens, router, and primitives; visual smoke of the shell.
- After tasks 2–3: full public and auth flows usable against the local API.
- After tasks 4–5: all three role experiences complete.
- After task 6: tests and sweeps green; MVP tasks.md points here.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3", "1.4", "1.5", "1.6", "1.7"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3", "2.4", "2.5", "3.1", "3.2", "3.3"] },
    { "id": 2, "tasks": ["4.1", "4.2", "4.3", "4.4", "4.5", "5.1", "5.2", "5.3", "5.4", "5.5", "5.6", "5.7"] },
    { "id": 3, "tasks": ["6.1", "6.2", "6.3", "6.4", "6.5"] }
  ]
}
```
