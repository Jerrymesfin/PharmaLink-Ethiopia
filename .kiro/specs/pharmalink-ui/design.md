# UI Implementation Design — PharmaLink Frontend

## Overview

This design specifies the implementation of the PharmaLink Ethiopia customer-facing and internal web UI as a React (Vite) single-page application, built screen-by-screen from the approved Google Stitch mockups in `docs/designs/*/code.html`. It is a frontend-only design: all data comes from the completed Express REST API (MVP spec tasks 1–10). It covers the design-token/styling foundation, routing and role-based layouts, shared component library, every screen for desktop and mobile, state handling (loading/empty/error), accessibility, and the test strategy.

The backend is untouched by this spec; only `client/` changes, plus a pointer update in `.kiro/specs/pharmalink-mvp/tasks.md` so the coarse frontend placeholder tasks (11–16) delegate to this spec's `ui-tasks.md`.

## Key Decisions

1. **Tailwind CSS v4 as the styling system.** All mockups are authored in Tailwind with one shared token config (color palette, typography scale, radii, spacing gutters, motion). Porting that config into the client and reusing mockup class names directly is the fastest, most faithful path. No component library (MUI, shadcn, etc.) is introduced.
2. **Single responsive implementation per screen.** Desktop and mobile mockup variants of the same screen are one component with responsive Tailwind classes; the mobile variant defines the `<md` (768px) adaptation. Screens that have no mobile mockup (medicine details, customer login/registration, pharmacy registration, employee management, profile management, admin catalog, users & pharmacies, platform reports) adapt using the established mobile patterns: stacked forms, hamburger navigation, full-width actions.
3. **React Router v7 (library mode) for routing** with three role-based layout routes: `PublicLayout`, `PharmacyLayout`, `AdminLayout`. Route guards check the authenticated user's role from `AuthContext` and redirect with a target return path.
4. **Minimal client state.** `AuthContext` (session user, login/logout), URL search params as the source of truth for search/filter/pagination state, and local component state otherwise. No Redux/Zustand.
5. **A thin API service layer** (`src/services/api.js`) wrapping `fetch` with `credentials: 'include'`, JSON handling, query serialization, and error normalization to a `{ status, message, fieldErrors }` shape consumed by a shared `useApi` hook.
6. **Mockups are the visual contract.** Component composition, spacing, copy, and iconography (Material Symbols) are taken from the mockups; behavioral wiring (validation, API calls, states) follows the MVP requirements.

## Architecture

### Application structure

```mermaid
flowchart TD
  subgraph Client[client/src]
    Router[react-router-dom Router + guards] --> PUB[PublicLayout] & PHA[PharmacyLayout] & ADM[AdminLayout]
    PUB --> P1[HomePage, SearchResultsPage, MedicineDetailsPage, PharmacyDetailsPage, LoginPage, RegisterPage, PharmacyRegisterPage]
    PHA --> P2[PharmacyDashboardPage, ListingsManagerPage, EmployeesPage, PharmacyProfilePage]
    ADM --> P3[AdminDashboardPage, VerificationsPage, CatalogPage, AccountsPage, ReportsPage, AuditLogPage]
    PAGES[All pages] --> COMP[components/: shared UI]
    PAGES --> SVC[services/api.js]
    PAGES --> HOOKS[hooks/: useApi, useDebounce, useAuth]
    Router --> CTX[context/AuthContext]
    STYLES[styles.css + Tailwind tokens] --> ALL[all of the above]
  end
  SVC -->|REST /api| SERVER[Express API - existing]
```

### Routing table

| Route | Layout | Page component | Design source (docs/designs/) |
|---|---|---|---|
| `/` | Public | `HomePage` | customer_home_page, customer_home_mobile |
| `/search` | Public | `SearchResultsPage` | medicine_search_results (+ mobile) |
| `/medicines/:id` | Public | `MedicineDetailsPage` | medicine_details (responsive adaptation) |
| `/pharmacies/:id` | Public | `PharmacyDetailsPage` | pharmacy_details_contact, pharmacy_details_mobile |
| `/login` | Public | `LoginPage` | customer_login (responsive adaptation) |
| `/register` | Public | `RegisterPage` | customer_registration (responsive adaptation) |
| `/pharmacy/register` | Public | `PharmacyRegisterPage` | pharmacy_registration (responsive adaptation) |
| `/pharmacy` | Pharmacy (guard: owner or employee) | `PharmacyDashboardPage` | pharmacy_dashboard (+ mobile) |
| `/pharmacy/listings` | Pharmacy | `ListingsManagerPage` | pharmacy_medicine_listings (+ mobile) |
| `/pharmacy/employees` | Pharmacy (guard: owner) | `EmployeesPage` | pharmacy_employee_management (responsive adaptation) |
| `/pharmacy/profile` | Pharmacy (guard: owner) | `PharmacyProfilePage` | pharmacy_profile_management (responsive adaptation) |
| `/admin` | Admin (guard: admin) | `AdminDashboardPage` | admin_dashboard (+ mobile) |
| `/admin/verifications` | Admin | `VerificationsPage` | admin_pharmacy_verification (+ mobile) |
| `/admin/catalog` | Admin | `CatalogPage` | admin_medicine_catalog (responsive adaptation) |
| `/admin/accounts` | Admin | `AccountsPage` | admin_users_pharmacies (responsive adaptation) |
| `/admin/reports` | Admin | `ReportsPage` | admin_platform_reports (responsive adaptation) |
| `/admin/audit` | Admin | `AuditLogPage` | follows admin table patterns |

`/pharmacy` deep-links for pending pharmacies redirect to the dashboard verification-status card; rejected pharmacies see the rejection reason. Employee users with restricted permissions get menu entries hidden per permission flags from the employees API.

### Design token foundation (high-level)

All 20 mockups share one Tailwind config. It is ported once into `client/src/styles.css` using Tailwind v4 `@theme` variables:

- **Colors**: `primary #087F5B`, `primary-dark #065F46`, `secondary #14B8A6`, background/surface/border scale, and the semantic success/warning/error containers — exactly as in each mockup's `tailwind.config`.
- **Typography**: Inter (400/500/600/700) and JetBrains Mono, with the `display-lg`…`label-sm` scale mapped to `@theme` font-size tokens and utility classes (e.g. `text-display-lg`, `font-label`).
- **Spacing**: `gutter-xs…xl`, `section`, `page-margin`.
- **Radii**: `sm 4px` to `full`.
- **Motion**: `duration-state-change`, `surface-enter/exit` with their easing curves.
- **Icons**: Material Symbols Outlined font, used via a small `<Icon name="search" />` wrapper so names stay greppable.
- **Breakpoint**: `md` at 768px is the desktop/mobile boundary used by the mockups' mobile variants.

Fonts load via Google Fonts links in `index.html` (with `display=swap`), matching the mockup `<head>`. The CDN Tailwind script from the mockups is **not** used — Tailwind is a build-time dependency.

## Components and Interfaces

Shared UI library extracted from repeated mockup patterns; each accepts the mockup's utility classes as defaults with override props.

### Primitives (`src/components/`)

```jsx
// Button.jsx — variants: primary, secondary, outline, danger, ghost; sizes: sm, md, lg
export function Button({ variant = 'primary', size = 'md', icon, iconPosition = 'left', loading, children, ...rest })

// Input.jsx / Select.jsx / Textarea.jsx — label, icon, error, hint
export function Input({ label, icon, error, hint, ...rest })

// Badge.jsx — status badges (verified / pending / rejected / active / deactivated)
export function Badge({ tone = 'success' | 'warning' | 'error' | 'neutral', icon, children })

// Card.jsx — surface container with optional padding/border props
export function Card({ as = 'div', padding = 'md', children })

// Icon.jsx — Material Symbols wrapper
export function Icon({ name, size = 20 })

// StatCard.jsx — admin/pharmacy dashboard metric (label, value, delta, icon)
export function StatCard({ icon, label, value, hint })

// Table.jsx — responsive data table with column defs; collapses to stacked rows on mobile
export function Table({ columns, rows, empty, loading })

// Modal.jsx / Drawer.jsx — confirmations (approve/reject, deactivate) and mobile nav
export function Modal({ open, onClose, title, children, footer })

// Pagination.jsx — page navigation for search results and admin tables
export function Pagination({ page, pageCount, onChange })

// StateView.jsx — <StateView loading empty error retry /> rendering skeleton/spinner,
// empty illustration copy, or the error card per the mockup's state patterns
```

### Layouts (`src/layouts/`)

```jsx
// PublicLayout.jsx — top nav: logo, search entry, location, login/register or account menu.
// Mobile: hamburger opening a Drawer. Footer with disclaimer.
export function PublicLayout()

// PharmacyLayout.jsx — sidebar (desktop) / bottom-nav + drawer (mobile): Dashboard,
// Listings, Employees (owner only), Profile, verification status pill, logout.
export function PharmacyLayout()

// AdminLayout.jsx — sidebar admin nav (Overview, Verifications, Catalog, Accounts,
// Reports, Audit log), mobile drawer.
export function AdminLayout()
```

### Hooks and services (low-level)

```js
// services/api.js
export async function apiFetch(path, { method, body, query, signal })
// → resolves parsed JSON; rejects ApiError { status, message, fieldErrors }
// credentials: 'include' always; throws normalized errors on !res.ok

// hooks/useApi.js — declarative fetch: const { data, loading, error, refetch } = useApi(path, deps)
// hooks/useDebounce.js — search input debounce (300ms)
// hooks/useForm.js — form state, client-side validation, field errors, submit state
```

`context/AuthContext.jsx` exposes `{ user, role, loading, login, register, logout }`; on mount it calls `GET /api/auth/session` so refreshes keep the session. Route guards live in `components/RequireRole.jsx` (redirect to `/login?next=…` or `/`).

### Form validation rules (low-level)

Shared client-side validators in `utils/validation.js` mirroring backend rules (client validation is UX only; the API re-validates):

- `email`, `password` (min 8), `required`, `positivePrice`, `phone` (Ethiopian format, optional)
- Login: email + password required; generic "invalid credentials" display for 401.
- Pharmacy registration: name, city, sub-city/area, phone, license number, document file (PDF/JPG/PNG ≤ 5MB) required.
- Listing create: catalog medicine selected, price > 0, initial quantity ≥ 0.

### Screen-level behavior (selection of key flows)

- **SearchResultsPage**: `q` and `location` URL params, debounced input on the home hero navigates here; results list medicine card (name, strength, dosage form, listing count); pagination; location filter chip row; empty state with suggestions; anonymous access.
- **MedicineDetailsPage**: catalog info header + pharmacies-listings table (pharmacy name, verified badge, price ETB, distance/city, `availability_updated_at` as "Updated X ago") sorted by price; only approved pharmacies and active listings (API already enforces).
- **PharmacyDetailsPage**: profile card (address, phone, hours, verification badge), map placeholder, contact button (`tel:` link), medicines listed by that pharmacy.
- **VerificationsPage** (admin): queue table of pending pharmacies; detail drawer shows submitted info + verification documents (opens `GET` document URLs authorized via admin cookie); approve (modal) / reject (modal with required reason textarea).
- **ListingsManagerPage**: search from catalog with debounce, create-listing modal, inline price/quantity editing with optimistic update and rollback on error, deactivate toggle with confirmation.
- **EmployeesPage**: employee table, create employee modal (name, email, password, permission checkboxes: manage listings, manage employees), deactivate with confirm.
- **AdminDashboardPage**: stat cards (pharmacies pending/approved, customers, active listings, open reports), recent activity feed, quick links.
- **ReportsPage**: report list with status filter, detail view with resolution action and note.

## Data Models

The UI defines no database of its own; it consumes the API's JSON shapes. These are the client-side models (JSDoc-typed in `utils/models.js`) that screens and components depend on:

```js
SessionUser   { id, name, email, role: 'customer' | 'pharmacy_owner' | 'pharmacy_employee' | 'admin',
                pharmacyId?, permissions?: { manageListings, manageEmployees } }
Medicine      { id, name, strength, dosageForm, description, active }
Listing       { id, medicineId, medicineName, pharmacyId, pharmacyName, pharmacyVerified,
                priceEtb, quantity, available, availabilityUpdatedAt }
Pharmacy      { id, name, city, subCity, addressLine, phone, hours, licenseNumber,
                verificationStatus: 'pending' | 'approved' | 'rejected', rejectionReason?, ownerEmail }
Employee      { id, name, email, active, permissions: { manageListings, manageEmployees } }
Report        { id, subject, description, status: 'open' | 'resolved', submittedBy?, submittedAt, resolutionNote? }
AuditEntry    { id, actorEmail, action, target, timestamp, details }
ApiError      { status, message, fieldErrors?: Record<string, string> }
```

Search results pages use a paginated envelope `{ items: Medicine[], page, pageCount, total }`; listing tables sort client-side on already-fetched pages.

## Error Handling

- `useApi`/`apiFetch` normalize every failure into `ApiError { status, message, fieldErrors }`.
- Pages render `StateView` error card with a Retry action for 5xx/network; forms map `fieldErrors` to inline `<Input error>` messages; 401 during a session clears `AuthContext` and redirects to login; 403 renders the mockup's "not permitted" card rather than a crash.
- Route guards for unknown ids (404) reuse the empty-state pattern with a back-to-search link.

## Testing Strategy

No property-based testing: this is UI rendering and side-effect-wiring behavior, best covered by example and integration tests.

1. **Component tests (Vitest + Testing Library)**: forms (validation messages, disabled submit while loading), `Table` mobile collapse, `StateView` branches, route guards (anonymous → login redirect, customer blocked from `/admin`), `Badge` tones.
2. **API-layer tests**: `apiFetch` normalization (error shapes, query serialization) against a mocked `fetch`.
3. **Integration/E2E (single Playwright smoke per role)**: anonymous search → medicine details → pharmacy details; customer register/login; pharmacy register → listing created; admin approve → listing visible. E2E runs against the seeded local server.
4. **Responsive/a11y sweep (manual checklist per screen)**: 375px, 768px, 1280px; keyboard tab order, focus rings, labels, Material Symbols `aria-hidden`, color contrast of token pairs.

## Requirements Coverage

- Design token foundation, fonts, icons → Requirement 1
- Layouts, navigation, routing, guards, responsiveness → Requirements 2, 19
- Home / search / medicine details / pharmacy details → Requirements 3–6
- Customer login/registration, pharmacy registration → Requirements 7, 8
- Pharmacy dashboard, listings, employees, profile → Requirements 9–12
- Admin dashboard, verification, catalog, accounts, reports, audit → Requirements 13–17
- Loading/empty/error states and API error mapping → Requirement 18
- Accessibility → Requirement 19
- API service integration → Requirement 20
