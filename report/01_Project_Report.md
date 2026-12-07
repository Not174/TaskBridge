# CSE 3206 – Software Engineering Sessional (22 Series)
## Project Report: TaskBridge

**Institution:** Rajshahi University of Engineering & Technology (RUET)  
**Department:** Department of Computer Science & Engineering  
**Course:** CSE 3206 – Software Engineering Sessional (22 Series)  
**Project Title:** TaskBridge — Local Gig Work & Task Marketplace Platform  
**Repository:** https://github.com/Not174/TaskBridge.git  

---

## 1. Executive Summary & System Overview

**TaskBridge** is a full-stack web application built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **Drizzle ORM**, and **PostgreSQL** (`pg`). It connects **Task Posters** (clients who need household chores, errands, or skilled local tasks done) with **Task Seekers** (gig workers in Bangladesh) under **Admin** oversight.

### Functional Modules (7 Core Modules)
The application satisfies the requirement of having at least five persistent, extensible functional modules:

1. **Authentication & Email OTP Verification Module**
   - Multi-step signup (`app/signup/page.tsx`) with Zod validation (`lib/validators/signup.ts`), 6-digit `crypto.randomInt` OTP generation and `bcrypt` hashing (`lib/email/otp.ts`), and dual-provider email delivery (`lib/email/mailer.ts` via Resend or Nodemailer SMTP, plus dev mock fallback).
   - Role-based login (`app/api/auth/login/route.ts`) issuing `HS256` JWT access (`15m`) and refresh (`7d`) HTTP-only cookies (`lib/auth/jose.ts`).
2. **RBAC & Profile Gatekeeper Middleware**
   - `middleware.ts` enforces authentication and role authorization across `/poster/*`, `/seeker/*`, `/admin/*`, and `/api/*`, redirects incomplete profiles via `tb_profile_complete`, and injects `x-user-id`, `x-user-role`, and `x-user-phone` headers.
3. **Task Posting & Marketplace Discovery Module**
   - Posters create and manage tasks (`app/poster/post-task/page.tsx`, `app/poster/my-tasks/page.tsx`, `app/api/tasks/route.ts`) with deterministic user IDs (`PO#####`, `SE#####`, `AD#####`) and random task IDs (`TXXXXX`) from `lib/auth/id.ts`.
   - Seekers browse and filter `OPEN` tasks by category, location, and budget (`app/seeker/jobs/page.tsx`, `app/api/tasks/route.ts`).
4. **Application, Assignment & 9-Stage Progress Tracking Module**
   - Seekers apply to tasks (`applications` table in `lib/db/schema.ts`), admins assign seekers with a max-2-active-jobs guard (`app/api/admin/tasks/[id]/route.ts`), and tasks advance through ordered `progressStep` stages (`POSTED` → `REVIEWING` → `ACCEPTED` → `CONTACT_COORDINATION` → `WORK_IN_PROGRESS` → `TASK_COMPLETED` → `PAYMENT_PROCESSING` → `FINISHED` → `FEEDBACK`) via `app/api/tasks/[id]/route.ts` and `components/ProgressBar.tsx`.
5. **Notifications & Budget-Change Alert Module**
   - Real-time notification feed (`notifications` table, `app/api/notifications/route.ts`, `components/NotificationBell.tsx`) supporting read/unread tracking and alerts for budget updates or task cancellations.
6. **GPS Telemetry & Tracking Module**
   - Seekers and Posters report coordinates (`POST /api/gps`) and retrieve latest location telemetry (`GET /api/gps`, `app/api/gps/route.ts`), visualized via `components/TrackingMap.tsx`.
7. **Admin Governance & Profile/Media Module**
   - Admin dashboard (`app/admin/dashboard/page.tsx`, `app/admin/tasks/page.tsx`, `app/admin/users/page.tsx`) with stats, user activation/banning (`isActive`), and 3-tab task management.
   - Profile management and avatar upload (`app/api/profile/route.ts`, `app/api/profile/upload-image/route.ts`) using Cloudinary with base64 fallback.

---

## 2. Requirements & Process Model

### 2.1 Functional Requirements (with User Stories)

| ID | User Story | Acceptance Criteria |
|----|-----------|---------------------|
| **FR-1** | *As a new user, I want to verify my email with a 6-digit OTP and register as a Poster or Seeker using a Bangladeshi phone number.* | OTP expires in 5 min, is bcrypt-hashed (`email_otps`), phone matches `^01[3-9]\d{8}$`, password ≥ 8 chars with uppercase & digit. |
| **FR-2** | *As a Poster, I want to post a task with title, category, location, budget (BDT), payment method, and deadline.* | Task stored in `tasks` with unique `TXXXXX` ID, initial `status = OPEN`, `progressStep = POSTED`. |
| **FR-3** | *As a Seeker, I want to filter open jobs by category, location, and budget range, and apply for tasks.* | `GET /api/tasks` filters `OPEN` tasks; `PATCH /api/tasks/[id]` (`APPLY`) inserts into `applications`. |
| **FR-4** | *As an Admin, I want to assign an applicant to an open task while preventing worker overload.* | `PATCH /api/admin/tasks/[id]` (`ASSIGN_SEEKER`) blocks assignment if seeker already has ≥ 2 `IN_PROGRESS` tasks. |
| **FR-5** | *As a Poster/Seeker, I want to track task progress step-by-step and receive notifications on budget or status changes.* | `progressStep` transitions sequentially; `notifications` records created and polled via `NotificationBell`. |
| **FR-6** | *As a Poster/Seeker, I want to share and view GPS coordinates during active work.* | `POST /api/gps` persists `latitude`/`longitude` in `gps_logs`; `GET /api/gps` returns latest point. |
| **FR-7** | *As an Admin, I want to view platform statistics, deactivate abusive users, and cancel/delete tasks.* | `/api/admin/stats`, `/api/admin/users/[id]`, and `DELETE /api/admin/tasks/[id]` enforce `ADMIN` role. |

### 2.2 Non-Functional Requirements

- **Security:** Passwords and OTPs are hashed with `bcryptjs` (salt rounds: 12 for OTPs); JWTs use `HS256` (`jose`) in `httpOnly`, `sameSite: 'lax'` cookies; `middleware.ts` enforces RBAC on all protected routes.
- **Reliability & Graceful Degradation:** Email delivery (`lib/email/mailer.ts`) falls back from Resend → Nodemailer SMTP → console mock; image upload (`app/api/profile/upload-image/route.ts`) falls back from Cloudinary → base64 DB storage.
- **Maintainability & Extensibility:** Strict TypeScript, centralized Drizzle schema (`lib/db/schema.ts`), and modular App Router API routes allow new task categories, payment gateways, or notification types with minimal coupling.
- **Usability:** Responsive Tailwind CSS v4 UI with role-specific dashboards (`/poster/*`, `/seeker/*`, `/admin/*`) and a profile completion gate (`/poster/profile?setup=1`).

### 2.3 UI Prototype / Wireframe Overview

```text
+-------------------------------------------------------------------+
| Navbar: [TaskBridge]   [Jobs / My Tasks]   [Bell (3)]   [Profile] |
+-------------------------------------------------------------------+
| Multi-Step Signup (/signup)                                       |
|  (1) Email + Role [POSTER | SEEKER]  -->  POST /api/auth/email-otp/send
|  (2) 6-Digit OTP Verification        -->  POST /api/auth/email-otp/verify
|  (3) Phone (01XXXXXXXXX) + Password  -->  POST /api/auth/signup
+-------------------------------------------------------------------+
| Admin Tasks (/admin/tasks)                                        |
|  Tabs: [ Unassigned (OPEN) | Running (IN_PROGRESS) | Completed ]  |
|  +-------------------------------------------------------------+  |
|  | T8K2M1 | Plumbing Repair | 1500 BDT | Applicants: [SE12A..] |  |
|  |        [View Details]  [Assign Seeker]  [Force Cancel]      |  |
|  +-------------------------------------------------------------+  |
+-------------------------------------------------------------------+
```

### 2.4 Chosen Process Model: Iterative & Incremental (Agile-Inspired)

- **Justification:** TaskBridge spans multiple independent user roles (Poster, Seeker, Admin) and external integrations (PostgreSQL, Resend/SMTP, Cloudinary, GPS). An **Iterative & Incremental** model allowed delivering core authentication and task CRUD first, followed by incremental feature drops (email OTP verification, admin 3-tab assignment workflow, notification bell, and GPS tracking) as seen in the Git commit history (`860d0f3`, `a67fff3`), without blocking earlier modules.

---

## 3. Design Patterns & Architecture

### 3.1 Patterns Applied (3 Patterns across 2+ Categories)

| Pattern | Category | Where in Codebase | Problem Solved | Alternative Rejected |
|---------|----------|-------------------|----------------|----------------------|
| **Singleton (Module-Scoped Instance)** | Creational | `lib/db/index.ts` | Shares a single `pg.Pool` and Drizzle `db` instance across all Next.js API routes, preventing PostgreSQL connection exhaustion under concurrent requests. | Creating a new `Pool` per API request or a Factory returning unpooled connections (causes socket/connection leaks). |
| **Proxy / Gatekeeper** | Structural | `middleware.ts` | Intercepts `/poster/*`, `/seeker/*`, `/admin/*`, and `/api/*` to verify `tb_access_token` JWTs, enforce RBAC, gate incomplete profiles, and inject `x-user-*` headers before handlers run. | Duplicating JWT parsing and role checks inside every API route handler (error-prone and violates DRY). |
| **Strategy (with Fallback Chain)** | Behavioral | `lib/email/mailer.ts` (`sendOtpEmail`), `app/api/profile/upload-image/route.ts` | Dynamically selects the delivery/storage strategy at runtime (`Resend` → `Nodemailer SMTP` → `Console Mock`; `Cloudinary` → `Base64 DB`) based on environment config. | Hardcoding a single provider (e.g., SMTP-only), which breaks local development and lacks resilience. |

*(Additional architectural pattern present: **Facade** in `lib/auth/jose.ts` and `lib/email/otp.ts`, wrapping `jose`, `crypto`, and `bcryptjs` behind simple domain functions.)*

### 3.2 UML Class / Domain Diagram

```mermaid
classDiagram
    class User {
        +string id
        +string phone
        +string email
        +Role role
        +string name
        +boolean isActive
    }
    class Task {
        +string id
        +string title
        +string category
        +float budget
        +TaskStatus status
        +ProgressStep progressStep
        +PaymentMethod paymentMethod
    }
    class Application {
        +string id
        +datetime createdAt
    }
    class Notification {
        +string id
        +string type
        +string message
        +boolean isRead
    }
    class GpsLog {
        +string id
        +float latitude
        +float longitude
        +datetime recordedAt
    }
    class EmailOtp {
        +string id
        +string email
        +string otpHash
        +int attemptCount
        +boolean verified
    }

    User "1" --> "0..*" Task : posts (posterId)
    User "0..1" --> "0..*" Task : assigned (seekerId)
    User "1" --> "0..*" Application : submits
    Task "1" --> "0..*" Application : receives
    User "1" --> "0..*" Notification : receives
    Task "0..1" --> "0..*" Notification : triggers
    User "1" --> "0..*" GpsLog : records
```

---

## 4. Software Testing & Verification Status

### 4.1 Current Repository State (Honest Audit)
- **Linting & Type Safety:** Configured via `eslint.config.mjs` (`npm run lint`) and `tsconfig.json` (`typescript ^5`).
- **Built-in Test Doubles / Mocks:**
  - `lib/email/mailer.ts` includes a built-in **mock email mode** when `RESEND_API_KEY` and `SMTP_*` are unset, logging OTPs to stdout for local/test runs.
  - `app/api/profile/upload-image/route.ts` falls back to local base64 storage when Cloudinary credentials are absent.
- **Gaps Identified in Current Repo:**
  - Automated **unit tests (TDD)** (e.g., Vitest/Jest), **Selenium/E2E tests**, and **GitHub Actions CI** (`.github/workflows/`) are **not yet present** in `package.json` or the repository tree.

### 4.2 Recommended Unit Test & Mock Plan (for TDD & Viva)

| Target Module | Unit Tests to Implement | Dependency Mocked |
|---------------|------------------------|-------------------|
| `lib/validators/signup.ts` | Valid/invalid BD phone (`01XXXXXXXXX`), password strength, confirmPassword mismatch | None (pure Zod schemas) |
| `lib/auth/id.ts` | Deterministic `PO`/`SE`/`AD` prefixing for `generateUserUniqueId`; 6-char `TXXXXX` format for `generateTaskId` | `crypto.randomBytes` (for deterministic ID test) |
| `lib/email/otp.ts` | 6-digit range (`100000`–`999999`), `hashOtp` ≠ plain OTP, `verifyOtpHash` true/false | `bcryptjs` (optional speed mock) |
| `app/api/tasks/[id]/route.ts` | Role guards (401/403), sequential `PROGRESS_STEPS` transitions, budget update notifications | Drizzle `db` client (`vi.mock('@/lib/db')`) |
| `app/api/admin/tasks/[id]/route.ts` | Reject `ASSIGN_SEEKER` when seeker has ≥ 2 `IN_PROGRESS` tasks | Drizzle `db` client |

---

## 5. Configuration Management (Git / GitHub)

Observed in the local Git repository (`git branch -a`, `git log`):
- **Remote:** `origin` → `https://github.com/Not174/TaskBridge.git`
- **Branching Convention:**
  - `main` (production baseline)
  - `dev/new-features` (integration branch)
  - `feature/taskbridge-updates` (active feature branch)
- **Commit History Highlights:**
  - `e7ca57a` / `c353c73` — `Initial commit`
  - `a1b5daa` — `Merge branch 'main' of https://github.com/Not174/TaskBridge` (merge integration point)
  - `3368e60` — `Install dependencies and update package-lock.json`
  - `860d0f3` — `feat: admin task management restructure with 3-tab layout (Unassigned/Running/Completed), seeker apply & assignment system, notification bell, budget edit with seeker notification, job details modal with applicants panel, ID copy buttons, fixed layout header`
  - `a67fff3` — `docs: add comprehensive project report and complete taskbridge feature updates`
- **Submission Action Items for GitHub Evidence:**
  - Capture screenshots on GitHub of: (1) branch list, (2) at least one accepted PR and one revised/rejected PR with review comments, and (3) a resolved merge conflict diff.
  - Expand `README.md` with setup instructions (`npm install`, `.env.local`, `npm run db:push`, `npm run db:seed`, `npm run dev`).

---

## 6. New Tool / Technique (Self-Directed Learning)

- **Selected Technique:** **Schema-First End-to-End Validation & Type-Safe ORM (`Zod` + `React Hook Form` + `Drizzle ORM`)** alongside **AI-Assisted Development** (`AGENTS.md` / `CLAUDE.md` workspace rules).
- **Why Chosen:** Next.js 16 App Router spans client forms, Edge/Node middleware, and PostgreSQL queries. Using Zod (`lib/validators/signup.ts`) as a single source of truth for both client form validation (`@hookform/resolvers`) and server API validation eliminates duplicated validation logic, while Drizzle ORM (`lib/db/schema.ts`) provides compile-time SQL type safety without heavy runtime overhead.
- **Alternative Compared:** **Prisma ORM + manual `if/else` validation**. Drizzle + Zod was chosen because Drizzle has zero binary engine overhead in Next.js, keeps SQL semantics transparent, and pairs directly with Zod for request validation.

---

## 7. AI Tool Usage Disclosure (Per Course Policy)

Per the *Note to Students* in the CSE 3206 specification:
- AI coding assistants were used during development and report structuring (as reflected by `AGENTS.md` and `CLAUDE.md` in the repository root).
- All architecture decisions, database schemas (`lib/db/schema.ts`), authentication/OTP flows (`lib/auth/jose.ts`, `lib/email/otp.ts`, `lib/email/mailer.ts`), and API routes were reviewed and can be explained in detail during the viva.
