# Migration from Base44 — working plan

For the current local setup, technology assessment, limitations and offline
manifest reconciliation procedure, see [isolated development](isolated-development.md).
Progress is tracked in [CHECKLIST.md](CHECKLIST.md).

## Safety boundary

This repository is an isolated working copy created from the on-disk state of
`checklist-pro`. It must not be linked to, published through, or pointed at the
current Base44 production app. No customer export, media export, production
secret, or production credential belongs in this repository.

The copied `base44/` directory is a read-only functional reference until each
feature has a replacement. `base44/.app.jsonc` was deliberately excluded, so
this copy has no local Base44 app linkage.

## What was copied

- React 18/Vite/Tailwind source, tests, public assets and lockfile.
- Base44 entity, auth, server-function and workflow definitions for analysis.
- Existing project documentation and the source's uncommitted change to
  `src/pages/superadmin/Dashboard.jsx`.

Excluded: `.git`, installed packages, build/test artefacts, local agent/browser
artefacts, logs, `.env.local`, and the Base44 app-link file. The copy contains
no production export or credential supplied by this migration.

## Current Base44 dependency inventory

### Source update: 95ef47a

The source was synchronized through commit `95ef47a` while preserving the
source's local `src/pages/superadmin/Dashboard.jsx` change. Seven MFA template
files and the updated package manifest and lockfile were copied. The SDK is
now `^0.8.65` and the Vite plugin `^1.0.56`. The new MFA templates include
authenticator app, SMS and recovery flows using Base44-specific endpoints;
the current `App.jsx`, login and registration files do not reference these
templates. Their presence therefore does not establish that MFA is enabled or
functional in this app. Check the production configuration read-only when
authorized, and test equivalent enrollment, recovery and login behavior in an
isolated target before migration. No MFA secrets should be exported to Git.

### Data model (12 entities)

`Organization` is the tenant root. Tenant-scoped records carry
`organization_id` (often also a denormalized organization name):

- `ChecklistTemplate` owns versioned embedded checklist items.
- `Execution` snapshots template items and holds assignment, lifecycle,
  geo-coordinates, approval state and photo URL arrays per item.
- `ExecutionRoutine` supplies recurring execution generation.
- `Cliente`, `Location`, `Funcionario` and `Produto` are tenant registries.
- `Subscription` links an organization and plan and stores Stripe session,
  customer and subscription identifiers.
- `User` holds app role and organization membership; it is distinct from the
  Base44 identity user.
- `Plan` is platform-wide; `AuditLog` records actions and optional coordinates.

Important logical links are currently stored as string IDs rather than database
foreign keys: organization links across tenant records; template/location/
executor/approver/routine links on executions; and organization on subscriptions.
`Location.client` is a string, not a confirmed client ID; `Subscription.plan`
is a billing-period value, not a confirmed Plan ID. Investigate these before
introducing foreign keys. Preserve legacy IDs and index tenant keys.

### Authorization and tenant isolation

Most tenant entities have Base44 RLS allowing records where
`data.organization_id == user.data.organization_id`, plus the platform
`admin` role. `AuditLog` is admin-readable but has unrestricted create;
`Plan` is intended as admin-managed. Server functions use a service role for
privileged user and billing work. The replacement must enforce tenant filtering
in PostgreSQL RLS, derive tenant and role from JWT claims/profiles rather than
client input, and use narrowly scoped server functions for cross-tenant admin
actions.

### Identity and authentication

The app uses email/password registration and OTP verification, password reset
and change, invitation/activation/deactivation flows, plus Google, Microsoft
and Apple sign-in in UI/configuration (Facebook is enabled in the copied
Base44 auth config too). Tokens are currently stored in browser local storage.
Password hashes cannot be assumed exportable or portable; plan a forced reset
or a time-limited parallel-login migration unless Base44 confirms a supported
secure identity migration.

### Files, device and external services

- Photos are converted/compressed client-side (including HEIC/HEIF), uploaded
  through `Core.UploadFile`, and their returned URLs are embedded in execution
  items. An export must preserve the mapping from every legacy URL to a new
  object-storage key and validate byte counts/checksums.
- Browser geolocation is used at execution start/item completion; Leaflet uses
  OpenStreetMap tiles and Nominatim geocoding. Mobile builds need native
  permission strings and a production tile/geocoding usage policy/provider.
- Email is sent through `Core.SendEmail` for reminders and a change-password
  component. A transactional email provider and delivery/audit policy are
  required.
- Stripe Checkout is created server-side; webhook handling updates
  subscriptions/organizations for checkout completion, invoice failure and
  subscription lifecycle events. Exact event coverage and current Stripe
  account configuration still require confirmation.

### Functions and scheduled work

The copied functions are: `activate-user`, `check-organization-exists`,
`create-checkout`, `deactivate-user`, `generate-recurring-executions`,
`get-session`, `reset-user-password`, `send-execution-reminders`,
`set-user-role`, and `stripe-webhook`.

The `Execution Reminders` Base44 workflow invokes `send-execution-reminders`
every five minutes in `America/Sao_Paulo`. That function also creates missing
recurring executions before processing reminders. During cutover, exactly one
scheduler must be active. The new job needs database uniqueness constraints
for routine/date and a durable notification ledger/idempotency key; booleans
alone are unsafe under concurrent retries.

## Proposed target architecture — to validate

Keep the React/Vite frontend initially. Use Supabase Auth, PostgreSQL RLS,
Storage and Edge Functions (or a small dedicated backend where job/runtime
requirements demand it), with Capacitor after the web flows pass acceptance.
This minimizes the first rewrite, but is not yet a decision: compare Supabase
costs/egress/job limits, Brazilian privacy and data-residency needs, email
deliverability, Stripe webhook runtime, media volume, and offline requirements.

For mobile, Capacitor needs Android/iOS projects, application IDs, signing,
privacy manifests, native camera/filesystem/geolocation permission handling,
OAuth redirect/deep-link setup, and store-compliant privacy disclosures. There
is a PWA manifest and responsive UI, but no Capacitor configuration and no
confirmed offline mode. Offline execution must be a separately specified
feature (local queue, conflict policy, encrypted local media and retry rules).

## Migration phases and acceptance gates

1. **Discovery and decisions.** Obtain non-production/staging access, export
   capabilities, record counts/media volume, auth portability, Stripe setup and
   the business definition of offline. Approve target architecture and privacy
   requirements.
2. **Isolated foundation.** Create separate Supabase project and Stripe test
   configuration; model schema, RLS policies, storage paths, audit logs and
   server-only secrets. No production credentials.
3. **Feature parity.** Replace Base44 client calls behind a repository/API
   boundary; implement auth, tenant roles, CRUD, execution/approval, photos,
   email and jobs. Preserve the Base44 definitions as comparison fixtures.
4. **Import rehearsal.** Export to encrypted local storage outside Git; import
   into staging with legacy ID maps. Reconcile row counts, required fields,
   sample tenant isolation, photo manifest/checksums and subscription mappings.
5. **Payments and automations.** Use Stripe test mode first; verify signed
   webhook idempotency and reconcile existing Stripe customer/subscription IDs.
   Do not create Checkout sessions or subscriptions during import. Test job
   replay and prove one reminder per intended event.
6. **Parallel validation.** Keep Base44 authoritative; run the new stack with
   synthetic/staging data or read-only reconciliations. Test roles, tenant
   escape attempts, resets/OAuth callbacks, photos, location denial, schedule
   boundaries and recurring execution uniqueness.
7. **Approved cutover.** Announce window; take final incremental export;
   quiesce new writes and disable only the old scheduler/webhook after new
   import validation. Enable the new scheduler once, point Stripe webhooks
   once, and monitor reconciliation/error dashboards.
8. **Rollback window.** Keep the old application and its data unchanged and
   retain backups/ID maps. If acceptance fails, stop new jobs/webhooks before
   reopening old writes. Do not blindly replay payments or reminders; reconcile
   event IDs and notification ledger first.

Acceptance requires: correct role/tenant access; all approved data counts and
sample content; retrievable photos; functioning reset/OAuth flows; Stripe test
and production-event reconciliation without duplicate charges; recurring jobs
and reminders exactly once; mobile permission/deep-link smoke tests; and an
approved rollback exercise.

## Open decisions and information needed

1. Base44 export options for all entities, identities and media, plus record
   counts and total file volume; do not send exports or secrets in chat.
2. Whether Base44 can migrate password hashes/identities securely; otherwise,
   approval for a reset/parallel-login communication plan.
3. Stripe account ownership, existing webhook endpoints/events, prices and
   whether subscriptions stay on the same Stripe account.
4. Desired backend region, budget, LGPD/privacy requirements, retention and
   backups; and whether Supabase is acceptable after cost/limit review.
5. Required mobile scope: online-only first versus offline execution, target
   app names/bundle IDs and developer-account ownership.

