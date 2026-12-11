# Aplikasi Kas Sederhana Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a responsive Nuxt/Vue cash ledger with MySQL persistence, treasurer login, personnel attribution, income/expense management, and revocable read-only share links.

**Architecture:** Nuxt 4 runs both the Vue interface and server API routes. Server routes use Drizzle ORM with MySQL and Nuxt Auth Utils sealed cookie sessions; the share page reads the current ledger through a random token whose hash is stored in MySQL. The UI uses Vue components and scoped CSS with no additional component framework.

**Tech Stack:** Nuxt 4.6+, Vue 3, TypeScript, Node.js 22.22.3+, MySQL, Drizzle ORM with `mysql2`, `nuxt-auth-utils`, CSS.

**Spec:** `docs/superpowers/specs/2026-12-07-aplikasi-kas-design.md`

## Global Constraints

- Stack: Nuxt and Vue for the application/UI, MySQL for the database.
- One treasurer account manages one shared ledger; public share links are read-only and do not require login.
- Use Rupiah (IDR), with Indonesian date and amount formatting.
- Keep `NUXT_DATABASE_URL` server-side; validate writes in server routes and parameterize database access.
- Transactions can have a nullable personnel reference and nullable description/category.
- Evidence upload is out of scope for the first phase, following the spec's explicit non-goal.
- The shared report shows the full current ledger; one active link exists at a time and can be revoked.
- Cash balance may be negative.

## Review Focus

- Invalid credentials and unauthenticated mutation requests must not reveal or change ledger data (Task 3–4).
- Unknown, revoked, or replaced share tokens must not reveal the ledger (Task 5).
- Archived personnel remain visible on historical transactions and cannot be selected for new ones (Task 4 and Task 6).
- Backdated transactions and edits must preserve the correct signed IDR balance and date ordering, including negative balances (Task 4).
- Public report responses must not expose account credentials, session data, or the stored share-token hash (Task 5).

---

## File Structure

- `nuxt.config.ts`, `.nvmrc` — Nuxt modules, Node runtime floor, session loading, and share-page cache headers.
- `app/app.vue`, `app/layouts/default.vue`, `app/assets/css/main.css` — app shell, navigation, and responsive visual system.
- `app/pages/login.vue`, `app/pages/index.vue` — treasurer login and dashboard.
- `app/pages/transactions/index.vue`, `app/pages/transactions/new.vue`, `app/pages/transactions/[id].vue` — ledger list and transaction create/edit.
- `app/pages/personnel.vue`, `app/pages/sharing.vue`, `app/pages/share/[token].vue` — personnel, link management, public ledger.
- `app/components/AppNav.vue`, `app/components/TransactionForm.vue`, `app/components/TransactionTable.vue`, `app/components/MetricCard.vue`, `app/types/transaction.ts` — shared Vue UI pieces and transaction types.
- `server/database/schema.ts`, `server/database/mysql.ts`, `server/database/index.ts`, `drizzle.config.ts`, `drizzle/` — schema, MySQL connection mode, single-account constraint, and migrations.
- `server/utils/auth.ts`, `server/utils/validation.ts`, `server/utils/money.ts`, `server/utils/share-token.ts` — server-only shared logic.
- `server/api/auth/login.post.ts`, `server/api/auth/logout.post.ts`, `server/api/auth/session.get.ts` — login/session endpoints.
- `server/api/dashboard.get.ts`, `server/api/transactions/index.get.ts`, `server/api/transactions/index.post.ts`, `server/api/transactions/[id].get.ts`, `server/api/transactions/[id].put.ts`, `server/api/transactions/[id].delete.ts` — authenticated dashboard and ledger operations.
- `server/api/personnel/index.get.ts`, `server/api/personnel/index.post.ts`, `server/api/personnel/[id].put.ts`, `server/api/personnel/[id].delete.ts` — authenticated personnel management; delete archives a person.
- `server/api/sharing.get.ts`, `server/api/sharing.post.ts`, `server/api/sharing.delete.ts`, `server/api/public/[token].get.ts` — link lifecycle and public read-only report.
- `scripts/create-admin.ts`, `.env.example`, `README.md` — first-account creation and local setup instructions.

## Task 1: Scaffold the Nuxt application and MySQL tooling

**Files:** `package.json`, `nuxt.config.ts`, `app/app.vue`, `app/assets/css/main.css`, `drizzle.config.ts`, `.env.example`, `README.md`

- [x] Create a Nuxt 4 TypeScript application in the empty project root.
- [x] Require Node.js 22.22.3+ to match the installed Nuxt and auth-utils engine declarations.
- [x] Add Drizzle ORM, Drizzle Kit, `mysql2`, and `nuxt-auth-utils`; register the auth-utils module in Nuxt configuration.
- [x] Add scripts for Nuxt development/build, migration generation/application, and admin creation.
- [x] Define server-only runtime variables for `NUXT_DATABASE_URL` and `NUXT_APP_SECRET`; document local setup and the requirement to run Nuxt as a server application.
- [x] Add base CSS tokens, typography, focus styles, and responsive page/container primitives.

## Task 2: Define the MySQL data model and migrations

**Files:** `server/database/schema.ts`, `server/database/index.ts`, `drizzle.config.ts`, `drizzle/`

- [x] Define `users` with unique email and password hash fields, and a unique manager key enforcing one treasurer.
- [x] Define `personnel` with name, optional contact note, created timestamp, and nullable `archivedAt`.
- [x] Define `transactions` with `type` (`income` or `expense`), integer IDR amount, transaction date, nullable `personnelId`, nullable description and category, and created/updated timestamps.
- [x] Define one `share_links` record for the ledger with unique token hash, active/revoked state, and lifecycle timestamps.
- [x] Create the Drizzle MySQL connection from `NUXT_DATABASE_URL` and generate the initial SQL migration.

## Task 3: Add treasurer login and first-account provisioning

**Files:** `server/utils/auth.ts`, `server/api/auth/login.post.ts`, `server/api/auth/logout.post.ts`, `server/api/auth/session.get.ts`, `scripts/create-admin.ts`, `app/pages/login.vue`, `nuxt.config.ts`

- [x] Implement server-side credential lookup and password verification using the auth-utils supported password hashing helpers.
- [x] Create a sealed-cookie session on successful login; return a generic login error for missing user or wrong password.
- [x] Add logout and session-inspection routes and a server helper that rejects unauthenticated protected requests.
- [x] Add a CLI command to create the first treasurer account from prompted credentials and persist only its password hash.
- [x] Build the responsive login form and connect it to the login/session endpoints.

## Task 4: Implement dashboard, personnel, and transaction operations

**Files:** `server/utils/validation.ts`, `server/utils/money.ts`, `server/api/dashboard.get.ts`, `server/api/transactions/*`, `server/api/personnel/*`, `app/pages/index.vue`, `app/pages/transactions/*`, `app/pages/personnel.vue`, `app/components/MetricCard.vue`, `app/components/TransactionForm.vue`, `app/components/TransactionTable.vue`

- [x] Define shared server input validation for ISO transaction dates, positive integer IDR amounts, valid transaction type, description length, and optional category.
- [x] Implement personnel list/create/update/archive routes; archived personnel are omitted from new-entry choices but remain resolvable for older transactions.
- [x] Implement authenticated transaction list/create/read/update/delete routes with optional personnel reference; lock personnel rows while assigning them, reject new references to archived or unknown personnel, retain unchanged historical references, and return all matching rows.
- [x] Implement dashboard totals from stored transactions and period filters; expenses subtract from income and the computed balance may be negative.
- [x] Build the dashboard cards and recent activity list.
- [x] Build transaction history with type/person/date filters, and create/edit forms with optional category where the selected person is labeled as payer for income and recipient for expense.
- [x] Build the personnel management screen with add, rename, and archive actions.

## Task 5: Implement revocable public share links

**Files:** `server/utils/share-token.ts`, `server/api/sharing.get.ts`, `server/api/sharing.post.ts`, `server/api/sharing.delete.ts`, `server/api/public/[token].get.ts`, `app/pages/sharing.vue`, `app/pages/share/[token].vue`

- [x] Generate a cryptographically random share token, store only its hash, and replace any previous active token when a new one is created.
- [x] Implement authenticated link-status, create/rotate, and revoke endpoints.
- [x] Implement public token lookup that rejects missing, replaced, or revoked links and returns only the current ledger summary and transaction fields needed for the report.
- [x] Ensure public responses do not include user/session data or share-token hashes and are not served from stale caches; disable automatic session hydration and set private/no-store headers on report pages.
- [x] Build the treasurer sharing screen with copy-link, rotate-link, and revoke controls.
- [x] Build a responsive public report page that shows IDR balance and the complete current transaction history without an edit path.

## Task 6: Complete responsive flows and setup handoff

**Files:** `app/layouts/default.vue`, `app/components/AppNav.vue`, `app/assets/css/main.css`, `README.md`, applicable pages/components

- [x] Add authenticated app navigation for dashboard, transactions, personnel, sharing, and logout; wrap pages in the default layout and adapt navigation for narrow screens.
- [x] Add loading, empty, form-error, and server-error states to each screen, with Indonesian copy and IDR/date formatting.
- [x] Ensure the archived-personnel rule is visible in transaction history while archived names stay unavailable in entry forms.
- [x] Finish README instructions for MySQL database creation, environment variables, migration commands, initial treasurer creation, and server deployment requirements.
