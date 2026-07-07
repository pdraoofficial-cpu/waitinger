# AI in Odia — Product Requirements Document

**Tagline:** Learn Artificial Intelligence in Your Mother Language.
**Status:** Phase 1 — Planning
**Owner:** Product / Engineering

---

## 1. Vision

AI in Odia is a premium, bilingual (Odia-first, English-toggle) AI education
ecosystem for Indian learners — not a bare LMS, but a full platform spanning
courses, live classes, certification, a college partnership program, a
community, a blog, and a curated AI tools directory. The bar for visual and
interaction quality is the top of the market (Apple / Stripe / Vercel /
Linear / Framer / MasterClass), while remaining fast (95+ Lighthouse) and
accessible.

## 2. Target Users

| Persona | Need |
|---|---|
| Odia-speaking student (school/college) | Learn AI concepts in mother tongue, low English fluency |
| English-comfortable working professional | Upskill in applied AI (ChatGPT, Copilot, automation) |
| College/University administrator | License AI curriculum + faculty training for their institution |
| Independent instructor | Publish and monetize a course |
| Platform admin | Operate content, pricing, payments, and community at scale |

## 3. Non-Goals (v1)

- No native mobile app (responsive web only).
- No live peer-to-peer video conferencing built in-house — Zoom/Meet are
  embedded/linked, not reimplemented.
- No in-house video transcoding pipeline — Cloudinary (or equivalent) handles
  ingestion; we do not build our own encoder.
- No multi-currency support beyond INR/USD at launch.

## 4. Information Architecture (Pages)

Public: Landing, About, Courses (catalog), Course Details, Pricing, Live
Workshops, AI Events, AI Tools Directory, Blog (+ post), Community, Partner
Colleges, Become an Instructor, Contact, Careers, Privacy, Terms, Refund
Policy.

Auth: Login, Register, Forgot/Reset Password, Language selection gate
(first-visit interstitial).

App (authenticated): Student Dashboard, Instructor Dashboard, Admin Dashboard
(each with sub-routes — see §7 and folder structure doc).

## 5. Core Experience Requirements

### 5.1 Language Gate
- On first visit (no stored preference), show a full-screen interstitial:
  "Choose Your Learning Language" with **ଓଡ଼ିଆ (Odia)** and **English**
  actions.
- Selection persists (cookie + user profile once authenticated) and drives
  `next-intl`/`i18n` routing (`/or/...` vs `/en/...`).
- Odia selection localizes navigation, UI strings, static content, and
  course metadata; course **video** tracks default to Odia-dubbed/subtitled
  where available.
- A persistent header toggle allows switching to English translation of UI
  strings at any time without losing course video language separately
  (video language is a per-course track selector, not tied to UI locale).
- Locale is a first-class route segment so every page is statically
  generated per-locale for SEO.

### 5.2 Design Language
Dark theme, glassmorphism, aurora gradients, neural-network/particle
backgrounds (Three.js / R3F), GSAP scroll storytelling, Framer Motion
micro-interactions, magnetic buttons, animated cursor, reduced-motion
fallbacks for all of the above (see Accessibility, §11).

### 5.3 Palette & Type
Deep black / midnight blue base, electric blue + neon cyan + purple accents,
glow shadows, gradient overlays. Large-scale display type for headings with
animated reveal; highly legible body type; strict AA contrast even against
gradient backgrounds (enforced via design tokens, not per-component
overrides).

## 6. Course System

Each course entity includes: title, slug, description (rich text),
difficulty (Beginner/Intermediate/Advanced), duration, instructor,
price (INR + USD), currency-aware display, free-preview lesson, ordered
modules → lessons, resources/downloads, assignments, quizzes, certificate
template, completion tracking, ratings/reviews.

**Access rule:** any authenticated user may view **lesson 1 of module 1**
of every course for free. All subsequent lessons are locked
(`ACCESS_DENIED` state in UI, upsell CTA) until the course (or a bundle/
subscription covering it) is purchased.

### 6.1 Launch Catalog (15 courses)
1. Master ChatGPT in Odia
2. Master Claude AI
3. Master Google Gemini
4. Master Microsoft Copilot
5. AI for Students
6. AI for Teachers
7. AI for Business
8. AI Automation
9. Prompt Engineering
10. AI Image Generation
11. AI Video Creation
12. AI Coding
13. Cloud AI
14. AI Agent Development
15. AI Productivity

Each ships with real (non-placeholder) syllabi before Phase 3 content
freeze — content authoring is tracked as a separate content-ops workstream,
not fabricated inline by engineering.

## 7. Dashboards

**Student:** purchased courses, progress, certificates, bookmarks, notes,
downloads, assignments, community activity, profile/settings, language
preference, achievements/badges.

**Instructor:** course authoring, video upload, students enrolled, earnings,
Q&A, live class scheduling.

**Admin:** courses, video upload pipeline, pricing, coupons/flash
sales/bundles, students, instructors, payments/payouts, analytics, blog CMS,
AI tools directory CMS, live classes, partner colleges, certificate
templates, email marketing, notifications, announcements, reports.

Role-based access (STUDENT / INSTRUCTOR / ADMIN / COLLEGE_ADMIN) gates every
route and API at the middleware + server-action layer, not just in the UI.

## 8. Payments

Gateways: Razorpay (primary, India: UPI/cards/netbanking/wallets), Stripe
(international cards). Server-side order creation, webhook-verified
payment confirmation (signature verification mandatory — no client-trusted
"payment succeeded" state), idempotent enrollment on webhook receipt.

Commerce primitives: one-off course purchase, bundles, monthly/annual
subscriptions, admin-defined coupons (percentage/flat, usage limits,
expiry), time-boxed flash sales.

## 9. Live Classes

Scheduled sessions linked to Zoom/Google Meet (external join URL, not
embedded conferencing). Calendar view, reminder emails/notifications,
recording playback post-session, attendance capture, completion
certificate issuance where applicable.

## 10. Certification

Auto-generated PDF certificate on course completion: learner name, course
title, completion date, unique certificate ID, QR code linking to a public
`/verify/[certificateId]` page that confirms authenticity without exposing
other learner data.

## 11. Community, Blog, AI Tools Directory
- **Community:** forum-style discussions per course/topic, comments,
  Q&A threads, badges/achievements, leaderboard.
- **Blog:** Markdown-authored posts, categories, AI news, tutorials,
  full-text search, SEO-optimized templates.
- **AI Tools Directory:** curated, filterable/searchable listing of AI
  tools with categories, descriptions, and outbound links.

Global search spans courses, blog posts, tools, and lesson video titles.

## 12. Partner Colleges
Dedicated portal: college registration, demo request intake, curriculum
licensing packages, faculty training tracks, student training tracks,
placement program info — routed to admin for approval/follow-up.

## 13. SEO
Per-locale static generation, structured data (Course, Article, FAQ,
Organization schemas), full meta tag + Open Graph + Twitter Card coverage,
generated sitemap.xml + robots.txt, optimized/lazy-loaded images
(`next/image`), canonical URLs per locale.

## 14. Performance Targets
Lighthouse 95+ across Performance/Accessibility/Best Practices/SEO, Core
Web Vitals in the "good" band on real mid-tier Indian mobile devices (this
platform's actual audience), static rendering for all marketing/content
pages, streaming SSR for dashboards, aggressive code-splitting so
Three.js/GSAP payloads never block the marketing above-the-fold render.

## 15. Security
NextAuth-based auth (credentials + OAuth), hashed passwords (argon2/bcrypt),
role-based authorization enforced server-side, CSRF protection on all
mutating routes, output-encoding/sanitization to prevent XSS on
user-generated content (community, comments, reviews), input validation
(zod) at every API/server-action boundary, rate limiting on auth and
payment endpoints, webhook signature verification for both payment
providers, secrets never exposed to the client bundle.

## 16. Tech Stack
Next.js (App Router) · React · TypeScript (strict) · TailwindCSS ·
Framer Motion · GSAP · Three.js / React Three Fiber · PostgreSQL · Prisma ·
NextAuth · Redis (caching/rate-limit/session) · Cloudinary (media) ·
Razorpay + Stripe · Docker · Vercel.

## 17. Phased Delivery Plan
1. PRD, folder structure, DB schema, wireframes *(this document + siblings)*
2. Design system, components, animation primitives, theming
3. Frontend (marketing + catalog + content pages)
4. Backend (API/server actions, data layer)
5. Authentication
6. Payments
7. Dashboards (student/instructor/admin)
8. Testing
9. Deployment
10. Production optimization

Each phase ships as real, working, reviewable increments — no phase is
skipped and no deliverable is a placeholder.

## 18. Success Metrics
Activation (free-preview → registration), conversion (preview → purchase),
completion rate per course, certificate issuance rate, Lighthouse scores in
CI, p75 Core Web Vitals in production telemetry, support-ticket volume on
payments as an inverse trust signal.
