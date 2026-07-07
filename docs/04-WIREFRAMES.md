# Wireframes — AI in Odia

Structural (low-fidelity) wireframes: section order and content per page.
Visual direction (motion, color, glass/aurora treatment) is specified in
Phase 2 (Design System), not here — this document fixes **layout and
information hierarchy** only, so Phase 2/3 have a stable contract to build
against. A visual mockup of the three highest-stakes screens (Language
Gate, Landing, Course Player) is rendered separately as an HTML artifact.

---

## 0. Language Gate (pre-app interstitial)
```
┌──────────────────────────────────────────────┐
│              [ambient particle bg]           │
│                                               │
│            AI in Odia — logo mark            │
│                                               │
│         "Choose Your Learning Language"       │
│                                               │
│      ┌───────────────┐  ┌───────────────┐     │
│      │  🇮🇳  ଓଡ଼ିଆ      │  │  🇬🇧  English   │     │
│      └───────────────┘  └───────────────┘     │
│                                               │
│         (small print: change anytime)         │
└──────────────────────────────────────────────┘
```
Full-viewport, blocks interaction with the rest of the app until a choice
is made (or a stored preference exists). Selection writes locale cookie →
redirects into `/or` or `/en`.

## 1. Landing Page (`/[locale]`)
1. **Header** — logo, nav (Courses / Live Workshops / AI Events / AI Tools /
   Blog / Community / Pricing), locale toggle, Login/Register (or avatar
   menu if authenticated).
2. **Hero** — animated headline (2 lines, word-by-word reveal), subhead,
   primary CTA ("Explore Courses") + secondary ("Watch Intro"), R3F
   particle/neural background, mouse-parallax.
3. **Feature Highlights** — 4–6 animated cards (Odia-first, Live Classes,
   Certification, Community, AI Tools, College Partnerships).
4. **Why Learn AI** — interactive horizontal timeline/scrollytelling
   section.
5. **Popular Courses** — horizontally scrollable card rail, drag + snap,
   "View all" link to catalog.
6. **Animated Statistics** — counters (students, courses, colleges,
   certificates issued).
7. **Student Success Stories** — testimonial carousel incl. video
   testimonials.
8. **Upcoming Live Classes** — next 3 sessions, countdown, "Reserve seat"
   CTA.
9. **Partner Colleges** — logo marquee.
10. **AI Tools Showcase** — curated grid teaser, link to full directory.
11. **Pricing Plans** — 3-tier summary (Single Course / Bundle /
    Subscription), link to full Pricing page.
12. **FAQ** — accordion.
13. **Footer** — sitemap columns, social, language toggle, legal links.

## 2. About
Mission/story, timeline of the platform, team grid, impact stats, CTA band.

## 3. Courses Catalog (`/courses`)
Sticky filter bar (difficulty, category, price, language track) + search →
responsive grid of `CourseCard` (thumbnail, title, instructor, rating,
price, difficulty badge, free-preview badge) → pagination/infinite scroll.

## 4. Course Details (`/courses/[slug]`)
1. Header: title, instructor, rating, enrolled count, price, "Enroll" /
   "Continue Learning" CTA (state-dependent).
2. Sticky video preview player (free lesson).
3. Tabs: **Curriculum** (module/lesson accordion with lock icons),
   **Overview** (description), **Instructor**, **Reviews**.
4. Resources list (locked until enrolled).
5. Related courses rail.
6. Sticky purchase card (desktop) / sticky bottom CTA bar (mobile).

## 5. Pricing
Toggle: One-time / Monthly / Annual. 3-column comparison table. Bundle
callouts. FAQ specific to billing/refunds.

## 6. Live Workshops
Calendar/list view toggle, filter by upcoming/past, per-session card
(title, date/time, provider badge, seats left, join/register CTA).

## 7. AI Events
Event grid (banner, date, location/online badge), event detail page with
registration form.

## 8. AI Tools Directory
Search + category filter sidebar, tool card grid (logo, name, one-line
description, category chip), external "Visit tool" CTA.

## 9. Blog
List: category filter, search, featured post banner, card grid
(cover image, title, excerpt, author, read time). Post page: rich content,
table of contents (sticky), author bio, related posts, comments.

## 10. Community
Tabs: Discussions / Leaderboard / Badges. Discussion list (title, author,
reply count, last activity) → thread view (post + threaded replies +
reply composer).

## 11. Partner Colleges
Program overview, packages (curriculum licensing / faculty training /
student training / placement), registration/demo-request form, success
stories from partner institutions.

## 12. Become an Instructor
Value prop, requirements, application form (expertise, portfolio link),
FAQ.

## 13. Contact / Careers / Privacy / Terms / Refund Policy
Standard content templates: hero band + prose/legal content + (Contact
only) form; Careers adds open-roles list.

## 14. Auth (Login / Register / Forgot / Reset Password)
Centered card over ambient background, split-screen on desktop (form left,
animated visual right), social login buttons, locale-aware copy, inline
validation.

## 15. Certificate Verification (`/verify/[certificateId]`)
Minimal page: certificate preview image, learner name, course title, issue
date, certificate ID, "Verified ✓" badge — no other learner data exposed.

## 16. Student Dashboard
Persistent sidebar (Overview / My Courses / Certificates / Progress /
Bookmarks / Notes / Downloads / Assignments / Community / Achievements /
Settings). Overview: continue-watching rail, progress ring per course,
recent certificates, recommended courses, upcoming live classes.

## 17. Course Player (`/learn/[courseSlug]/[lessonSlug]`)
Three-column: left = curriculum tree (current lesson highlighted, lock
icons), center = video/article/quiz/assignment surface + tabs (Notes /
Resources / Discussion for this lesson), right (optional, collapsible) =
notes panel. Bottom progress bar + "Mark complete" / "Next lesson".

## 18. Instructor Dashboard
Sidebar: Overview / My Courses / Course Editor / Students / Earnings /
Live Classes. Course Editor: module/lesson tree builder with drag-reorder,
video upload dropzone, quiz/assignment builders.

## 19. Admin Dashboard
Sidebar grouped by domain: Content (Courses, Blog, AI Tools), Commerce
(Pricing, Coupons, Payments), People (Students, Instructors, Partner
Colleges), Engagement (Live Classes, Community, Notifications,
Announcements, Email Marketing), Certificates, Analytics/Reports. Every
list view = filterable table with bulk actions; every entity has a
detail/edit drawer or page.

---

## Wireframe Conventions Used Above
- **Sticky purchase/CTA elements** are called out explicitly because they
  drive conversion and must survive scroll.
- **Lock icons** on curriculum items are the visual language for the
  free-preview access rule (PRD §6, §6/DB §2) — consistent across catalog,
  course detail, and player.
- **Sidebar-driven layouts** for all three dashboards share one shell
  component (`components/dashboard`) with role-specific nav config, not
  three separate shells.
