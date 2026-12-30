# 02 — Design System: "Fintech Precision + Architectural Warmth"

PropertyOS must feel **distinctive, trustworthy, and connected**—not generic SaaS boilerplate.
We pair **Stripe/Linear-grade operational precision** inside the workspaces with **warm architectural editorial craft** on public marketing and white-label property showcases.

---

## 1. Visual Identity & Color Tokens

### Core Palette (PropertyOS Default)
| Token | Hex | Usage |
|---|---|---|
| `--bg-canvas` | `#F8F7F4` | Warm Alabaster — main workspace & public page canvas (replaces sterile `#FFFFFF` / `#F3F4F6`) |
| `--bg-surface` | `#FFFFFF` | Elevated cards, tables, modals, drawers |
| `--bg-subtle` | `#F1EFEA` | Warm Sand — secondary panels, table headers, input backgrounds |
| `--ink-primary` | `#0F172A` | Deep Obsidian Slate — primary headings, body text, high-contrast numbers |
| `--ink-secondary` | `#475569` | Muted Slate — labels, metadata, secondary copy |
| `--ink-muted` | `#94A3B8` | Placeholders, disabled states |
| `--border-hairline` | `#E5E2DC` | Warm 1px structural borders |
| `--brand-primary` | `#0F3D2E` | Deep Architectural Pine — primary CTAs, active nav, brand authority |
| `--brand-primary-hover` | `#0A2B20` | Hover state for primary actions |
| `--brand-accent` | `#C2593F` | Warm Terracotta — editorial highlights, key badges, featured property tags |
| `--status-success` | `#15803D` / `#DCFCE7` | Paid rent, active lease, reconciled, occupied |
| `--status-warning` | `#B45309` / `#FEF3C7` | Pending approval, lease expiring soon, partial payment |
| `--status-danger` | `#B91C1C` / `#FEE2E2` | Overdue rent, emergency maintenance, failed ACH, adverse action |
| `--status-info` | `#1D4ED8` / `#DBEAFE` | In review, scheduled inspection, screening in progress |

---

## 2. Typography

| Role | Font Family | Weights | Usage |
|---|---|---|---|
| **UI & Workspace Headings** | `Plus Jakarta Sans` | 500, 600, 700 | Dashboards, navigation, forms, buttons, SaaS UI |
| **Editorial / Property Titles** | `Instrument Serif` (or `Newsreader`) | 400, 500 | Hero headlines on SaaS public site & white-label property pages |
| **Financial & IDs** | `JetBrains Mono` | 400, 500, 600 | Currency amounts, ledger debits/credits, unit numbers, property IDs, timestamps (always `tabular-nums`) |

---

## 3. White-Label Theming Engine

Every `Organization` has a `branding` configuration that dynamically overrides CSS variables on white-label routes (`*.propertyos.com` and custom domains):
- `--brand-primary`: Company primary color (with automatic WCAG AA contrast calculation for button text: `#FFFFFF` vs `#0F172A`)
- `--brand-accent`: Company secondary accent
- `logo_light_url` / `logo_dark_url` / `favicon_url`
- `company_display_name`, `support_email`, `support_phone`
- **"Powered by PropertyOS" footer badge:** Visible on `STARTER`, optional on `GROWTH`, removable on `ENTERPRISE`.

---

## 4. Layout Shells (Connected Across All Portals)

1. **Public Editorial Shell** (SaaS Public Site & White-Label Company Sites):
   - Sticky translucent glass header (`backdrop-blur-md`, 1px `--border-hairline`), max-width `1280px` container, generous vertical rhythm (`py-20`), asymmetric bento grids, interactive calculators (e.g., 6-step Free Rent Analysis).
2. **Company Admin Workspace Shell** (`/app/*`):
   - Fixed `248px` left sidebar (collapsible to `68px` icon rail) in Deep Obsidian (`#0F172A`) or Warm Sand (`#F1EFEA`) + sticky `56px` top command bar (global search `Cmd+K`, quick "+ Add" menu, notifications, active org & role switcher).
   - **Master-Detail Slide-Over Drawers:** Clicking a property, lease, maintenance ticket, or transaction opens a `520px–680px` slide-over drawer so managers never lose list context.
3. **Owner, Tenant & Vendor Portal Shells** (`/owner/*`, `/tenant/*`, `/vendor/*`):
   - Clean, mobile-first responsive shell (bottom tab bar on mobile `<768px`, left rail on desktop), PWA-installable (`manifest.json` + service worker), focused on 1-click primary actions (Owner: *Approve Expense / Download Statement*; Tenant: *Pay Rent / Submit Repair*; Vendor: *Accept Job / Submit Invoice*).
4. **SaaS Super-Admin Shell** (`/super-admin/*`):
   - High-density telemetry layout with an unmistakable **Support Session Banner** (amber/red top bar showing active `SupportAccessGrant` company name, countdown timer, and "End Session" button) whenever support access is active.

---

## 5. Signature UX Patterns

- **Financial Ledger Tables:** Right-aligned `JetBrains Mono` `tabular-nums`, green/red semantic polarity, inline expandable journal lines showing exact debit/credit legs, and immutable "Reversed by #JE-..." badges.
- **6-Step Interactive Wizards:** Used for **Free Rent Analysis** (Royal Gate-inspired) and **New Company Onboarding** — progress bar, instant step validation, save-and-resume state, and automatic CRM lead creation.
- **Status Timelines:** Vertical step timelines for Maintenance Work Orders (`Submitted → Assigned → Estimated → Owner Approved → Completed → Invoiced → Paid`) and Rental Applications (`Submitted → Fee Paid → Consent Signed → Screening → Decision`).
- **Accessibility & States:** Every view must define **Loading** (matched skeleton), **Empty** (illustrative + primary CTA), **Error** (actionable retry), and **WCAG 2.2 AA** keyboard/focus-ring support.
