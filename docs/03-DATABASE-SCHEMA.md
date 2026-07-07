# Database Schema — AI in Odia

Full schema lives in [`prisma/schema.prisma`](../prisma/schema.prisma). This
document is the ERD narrative — read it alongside the schema file.

## 1. Identity & Auth
`User` is the root identity, role-gated (`STUDENT` / `INSTRUCTOR` / `ADMIN` /
`COLLEGE_ADMIN`) with a `preferredLocale`. `Account` / `Session` /
`VerificationToken` are the standard NextAuth Prisma adapter tables —
required as-is for the adapter to work, not custom.

## 2. Curriculum
`Course` → `Module` (ordered) → `Lesson` (ordered, typed: `VIDEO` /
`ARTICLE` / `QUIZ` / `ASSIGNMENT`). A `Lesson.isFreePreview` flag implements
the "first lesson free" rule — enforced again server-side at the
`learn/[courseSlug]/[lessonSlug]` route, never trusted from the client.
`Quiz`/`QuizQuestion`/`QuizAttempt` and `Assignment`/`AssignmentSubmission`
hang off a `Lesson` 1:1 when `type` warrants it.

## 3. Access Control
`Enrollment` is the single source of truth for "can this user open this
course." It records `source` (`PURCHASE` / `BUNDLE` / `SUBSCRIPTION` /
`COUPON` / `ADMIN_GRANT`) so support/analytics can distinguish how access
was granted without a separate audit table. All content-gating queries join
through `Enrollment`, not through `Order` directly, because subscriptions
and admin grants create access without an order.

## 4. Commerce
`Order` → `OrderItem` (course or bundle) → `Payment` (webhook-verified,
stores the raw provider payload + signature for audit/dispute handling).
`Coupon` attaches to an `Order` at checkout time. `Bundle`/`BundleCourse` is
a many-to-many for multi-course packages. `Subscription` is independent of
`Order` (recurring billing is managed by the provider; we store the
provider subscription id and mirror status via webhook).

**Money is always stored as the smallest currency unit** (paise for INR,
cents for USD) to avoid floating-point rounding bugs — this is the reason
`Course.priceInr`/`priceUsd` and all amount fields are `Int`, not `Decimal`
or `Float`.

## 5. Certification
`Certificate` is 1:1 per `(userId, courseId)`, generated once on course
completion (all lessons in all modules marked complete). `certificateNo` is
the human-readable ID printed on the PDF; `id` (cuid) is the internal key.
The public `/verify/[certificateId]` route looks up by `certificateNo` and
returns only non-sensitive fields (name, course, date) — see PRD §10.

## 6. Live Classes
`LiveClass` optionally links to a `Course` (standalone workshops have
`courseId = null`). `LiveClassAttendance` is a join table keyed by
`(liveClassId, userId)` used both for attendance reporting and to gate
"recording available" access to those who registered.

## 7. Community
`ForumPost`/`ForumReply` is a flat two-level forum (post → replies, no
nested threads at v1 — matches the PRD's "Discussion Forums" scope without
over-building). `Badge`/`UserBadge` powers achievements; the leaderboard is
a **computed view**, not a stored table (derived from `LessonProgress` +
`QuizAttempt` + `Badge` counts) to avoid a second source of truth that can
drift.

## 8. Content
`BlogPost` belongs to one `BlogCategory` and one author `User`
(instructor/admin). `AiTool` is a flat directory table — no separate
category table since categories are a small fixed taxonomy managed as an
enum-like string, not user-generated.

## 9. Growth & Ops
`PartnerCollege` and `InstructorApplication` are intake tables feeding the
admin panel's approval workflows (`CollegeRequestStatus` /
`InstructorApplicationStatus`). `Notification` is per-user, channel-tagged
(`IN_APP` / `EMAIL` / `PUSH`); `Announcement` is broadcast, optionally
audience-scoped by `Role[]`. `ContactMessage` and `Event`/
`EventRegistration` back the Contact page and AI Events page respectively.

## 10. Indexing & Integrity Notes
- Every join table uses a composite `@@id` or `@@unique` to make
  duplicate-prevention a database constraint, not application logic
  (`Enrollment`, `Bookmark`, `Review`, `UserBadge`, `BundleCourse`,
  `LiveClassAttendance`, `EventRegistration`).
- `Order.providerOrderId` and `Payment.providerPaymentId` are `@unique` so a
  replayed webhook cannot double-credit an enrollment — the webhook handler
  upserts on these keys.
- `Course.status` and `Course.instructorId` are indexed since the catalog
  page and instructor dashboard both filter on them at scale.

## 11. Migration & Seed
`prisma/seed.ts` (Phase 4) will seed: the 15 launch courses (PRD §6.1) with
one free-preview lesson each, a starter `BlogCategory` set, the initial
`Badge` set, and an admin `User`. No seed data is fabricated as "final
content" — it exists to make local dev and staging usable, and is clearly
separated from real content authored by instructors.
