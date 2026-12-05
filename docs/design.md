# PharmaLink Ethiopia — UI/UX Design Specification

**Document:** design.md  
**Version:** 1.0  
**Status:** Initial Design Specification  
**Design Tool:** Google Stitch

---

## 1. Project Overview

PharmaLink Ethiopia is a modern medicine discovery and pharmacy availability platform.

It connects customers looking for medicines with pharmacies that list those medicines.

The platform allows customers to search for medicines, discover nearby pharmacies, compare listed prices, check availability updates, and contact pharmacies.

Pharmacy owners and authorized employees use dedicated dashboards to manage pharmacy information and medicine listings. Administrators manage pharmacy verification and platform operations.

### Design Objective

Create a clean, modern, trustworthy, professional, and easy-to-use healthcare technology platform.

The interface should feel like a real commercial product, not a student project or generic dashboard template.

Prioritize usability, clarity, accessibility, and simplicity over decorative elements.

---

## 2. Target Users

Design for four primary user groups:

1. **Customers:** People searching for medicines and pharmacies.
2. **Pharmacy Owners:** People managing pharmacy profiles and employees.
3. **Pharmacy Employees:** Authorized staff managing medicine listings and availability.
4. **Administrators:** People managing pharmacy verification and platform operations.

Each user group must have an interface appropriate to its responsibilities.

---

## 3. Brand Identity

### Brand Name

PharmaLink

### Tagline

Find Medicines. Find Pharmacies.

### Brand Personality

- Trustworthy
- Professional
- Approachable
- Modern
- Simple
- Reliable

### Color Palette

Use a consistent healthcare-inspired color system.

| Purpose | Color |
|---|---|
| Primary | Deep healthcare green `#087F5B` |
| Primary dark | `#065F46` |
| Secondary | Soft teal `#14B8A6` |
| Background | `#F8FAFC` |
| Surface | `#FFFFFF` |
| Main text | `#172B24` |
| Secondary text | `#64748B` |
| Border | `#E2E8F0` |
| Success | `#16A34A` |
| Warning | `#D97706` |
| Error | `#DC2626` |

Use green as the primary brand color. Avoid excessive use of bright colors.

### Typography

Use Inter or a similar modern sans-serif font.

Typography should have:

- Clear visual hierarchy.
- Readable body text.
- Strong but restrained headings.
- Consistent font sizes and weights.

### Logo

Create a simple and recognizable PharmaLink logo combining a healthcare-related symbol with a connection or location concept.

The logo should work on both light and dark backgrounds.

Avoid complicated medical illustrations.

---

## 4. Global Design Principles

1. Keep the interface simple and intuitive.
2. Prioritize important information over decorative elements.
3. Use consistent spacing, typography, colors, and components.
4. Use rounded cards and subtle borders.
5. Avoid excessive shadows, gradients, and animations.
6. Use recognizable icons with clear meanings.
7. Make buttons and interactive elements visually distinguishable.
8. Provide clear loading, empty, success, and error states.
9. Ensure responsive layouts for desktop, tablet, and mobile.
10. Maintain consistent design across all pages.

### Layout Principles

- Use a centered content container with appropriate maximum width.
- Use consistent horizontal and vertical spacing.
- Keep navigation simple.
- Avoid overcrowded layouts.
- Use cards only when they improve information organization.
- Make primary actions visually prominent.

---

## 5. Customer-Facing Website

The public website must be accessible without requiring registration.

### 5.1 Home Page

**Purpose:** Introduce PharmaLink and help customers immediately search for medicines.

Required sections:

- Navigation bar with PharmaLink logo.
- Navigation links: Home, Find Medicines, About.
- Login and Register actions.
- Hero section with a clear headline.
- Supporting description explaining the platform.
- Prominent medicine search component.
- Medicine name input.
- Location input.
- Search button.
- Short explanation of how PharmaLink works.
- Key platform benefits.
- Footer with contact information and useful links.

The medicine search component should be the primary visual focus.

Suggested headline:

"Find the Medicines You Need, Near You."

Suggested supporting text:

"Discover pharmacies listing your medicines, compare prices, and contact pharmacies to confirm availability."

### 5.2 Medicine Search Results

**Purpose:** Display pharmacies listing the searched medicine.

Required elements:

- Search bar with the current medicine query.
- Location filter.
- Availability filter.
- Results count.
- Medicine information.
- Pharmacy result cards.

Each pharmacy result card should display:

- Pharmacy name.
- Verification status.
- Pharmacy location.
- Listed medicine price.
- Availability status.
- Last availability update.
- Contact action.
- View pharmacy details action.

Use clear availability indicators:

- In Stock
- Low Stock
- Out of Stock
- Availability Unknown

Do not make unavailable medicines appear available.

### 5.3 Medicine Details

**Purpose:** Display information about a selected medicine.

Include:

- Medicine name.
- Description.
- Strength.
- Dosage form.
- Other available catalog information.
- Pharmacies listing the medicine.
- Listed prices.
- Availability information.
- Last update timestamps.
- Pharmacy contact actions.

Keep medical information informational. Do not generate diagnosis or treatment recommendations.

### 5.4 Pharmacy Details

**Purpose:** Allow customers to learn more about a pharmacy.

Include:

- Pharmacy name.
- Verification badge.
- Address.
- Contact number.
- Operating hours.
- Location/map section.
- Listed medicines.
- Medicine prices and availability.
- Last availability updates.
- Contact pharmacy action.

### 5.5 Customer Login

Include:

- Email or phone input.
- Password input.
- Login button.
- Register link.
- Forgot password link.

Keep the form minimal and straightforward.

### 5.6 Customer Registration

Include:

- Full name.
- Email address.
- Phone number with Ethiopian country code (+251).
- Password.
- Confirm password.
- Registration button.
- Login link.
- Privacy notice.

---

## 6. Pharmacy Portal

The pharmacy portal must have a consistent dashboard layout.

### General Dashboard Layout

Include:

- Sidebar navigation.
- Top navigation bar.
- Pharmacy name and profile.
- Main content area.
- User profile menu.
- Logout action.

The sidebar should be simple and collapsible where appropriate.

### 6.1 Pharmacy Dashboard

Display:

- Total medicine listings.
- In-stock medicines.
- Low-stock medicines.
- Out-of-stock medicines.
- Pending verification status when applicable.
- Recent listing updates.
- Quick actions.

Avoid unnecessary charts and decorative statistics.

### 6.2 Pharmacy Registration

Create a clean registration and onboarding interface.

Include:

- Pharmacy name.
- Owner information.
- Contact information.
- Phone number.
- Email address.
- Physical address.
- City.
- Required verification document upload.
- Submission action.

Clearly communicate that pharmacy verification is required before public listings can be published.

### 6.3 Pharmacy Profile Management

Allow pharmacy owners to view and update:

- Pharmacy name.
- Address.
- Phone number.
- Email.
- Operating hours.
- Location information.

Display the pharmacy verification status prominently.

### 6.4 Medicine Listings

Display medicine listings in a searchable table.

Columns:

- Medicine name.
- Strength.
- Dosage form.
- Price.
- Availability.
- Quantity.
- Last updated.
- Actions.

Include:

- Add medicine listing.
- Edit listing.
- Update availability.
- Remove or deactivate listing.
- Search and filtering.

Use clear status labels and avoid overcrowding the table.

### 6.5 Add Medicine Listing

Include:

- Medicine search/select field connected conceptually to the central medicine catalog.
- Selected medicine information.
- Price input.
- Availability status.
- Available quantity.
- Save listing action.

Do not design the pharmacy as creating new medicine catalog records.

### 6.6 Employee Management

For pharmacy owners, include:

- Employee list.
- Employee name.
- Email or phone.
- Account status.
- Permissions.
- Add employee action.
- Edit permissions action.
- Deactivate employee action.

Employees should only access functions permitted by their assigned permissions.

---

## 7. Administration Portal

Create a separate professional administration dashboard.

### 7.1 Admin Dashboard

Display:

- Total customers.
- Total registered pharmacies.
- Approved pharmacies.
- Pending verification requests.
- Rejected pharmacies.
- Total medicine listings.
- Recent administrative activity.

### 7.2 Pharmacy Verification

Display pharmacy verification requests in a searchable table.

Include:

- Pharmacy name.
- Owner information.
- Submission date.
- Verification status.
- View details action.

The verification details page should include:

- Submitted pharmacy information.
- Uploaded documents.
- Approve action.
- Reject action.
- Rejection reason field.

### 7.3 Medicine Catalog Management

Include:

- Medicine catalog table.
- Medicine name.
- Strength.
- Dosage form.
- Description.
- Add medicine.
- Edit medicine.
- Remove or deactivate medicine.

### 7.4 User and Pharmacy Management

Include:

- Searchable user list.
- Searchable pharmacy list.
- Account status.
- User details.
- Account management actions.

### 7.5 Platform Reports

Include:

- Report list.
- Report type.
- Submitted by.
- Related pharmacy or listing.
- Submission date.
- Report status.
- View report details.
- Update report status.
- Record administrative action.

---

## 8. Reusable UI Components

Maintain consistency by designing reusable components.

Required components:

- Navigation bar.
- Footer.
- Search bar.
- Search filters.
- Primary and secondary buttons.
- Input fields.
- Select fields.
- Status badges.
- Pharmacy cards.
- Medicine cards.
- Data tables.
- Sidebar navigation.
- Dashboard statistic cards.
- Confirmation dialogs.
- Alert messages.
- Empty states.
- Loading states.
- Error states.

All components should follow the same design system.

---

## 9. Responsive Design

Design for three primary screen sizes:

### Desktop

- Full navigation.
- Multi-column layouts where appropriate.
- Complete dashboard sidebar.
- Tables with all important information visible.

### Tablet

- Adapted navigation.
- Reduced column layouts.
- Responsive dashboard navigation.

### Mobile

- Mobile-friendly navigation.
- Single-column content.
- Full-width search controls.
- Stacked pharmacy cards.
- Touch-friendly buttons.
- Responsive tables or card-based alternatives.

The mobile experience must remain fully functional, not simply a compressed desktop layout.

---

## 10. Important Design Constraints

- Do not add online payments.
- Do not add medicine delivery functionality.
- Do not add prescription management.
- Do not add medical diagnosis or treatment recommendations.
- Do not invent unnecessary features.
- Do not introduce unrelated dashboard modules.
- Do not use excessive animations.
- Do not use generic template-like layouts.
- Do not create inconsistent navigation between pages.
- Do not invent medicine availability or pharmacy verification information.

Follow the product requirements in `docs/requirements.md`.

---

## 11. Google Stitch Instructions

When generating designs:

1. Read this entire design specification.
2. Generate screens using a consistent PharmaLink design system.
3. Maintain the same colors, typography, spacing, navigation, and components across screens.
4. Design complete user interfaces rather than isolated decorative sections.
5. Use realistic but fictional sample data.
6. Ensure all visible buttons and controls have clear intended purposes.
7. Generate desktop and mobile variations.
8. Maintain consistent relationships between screens and navigation.
9. Do not introduce functionality outside the product requirements.
10. Prioritize a polished, realistic, production-oriented interface.

### Design Workflow

Generate designs in manageable groups rather than attempting to design the entire application in one prompt.

Recommended order:

1. Customer home page.
2. Medicine search results.
3. Medicine details.
4. Pharmacy details.
5. Customer authentication.
6. Pharmacy registration and onboarding.
7. Pharmacy dashboard.
8. Medicine listing management.
9. Employee management.
10. Administration dashboard.
11. Pharmacy verification.
12. Medicine catalog and reports.

Each generated screen should visually belong to the same product.

---

**End of Document**