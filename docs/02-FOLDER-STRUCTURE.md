# Folder Structure — AI in Odia

App Router, locale-prefixed (`/or`, `/en`), route groups separate public
marketing/content from the authenticated app shell and role dashboards.

```
waitinger/
├── prisma/
│   ├── schema.prisma
│   ├── seed.ts
│   └── migrations/
│
├── public/
│   ├── fonts/
│   ├── images/
│   └── models/                     # gltf/glb assets for R3F scenes
│
├── src/
│   ├── middleware.ts                # locale detection + auth/role gate
│   │
│   ├── app/
│   │   ├── [locale]/
│   │   │   ├── layout.tsx           # locale providers, fonts, theme
│   │   │   ├── page.tsx             # Landing
│   │   │   │
│   │   │   ├── (marketing)/
│   │   │   │   ├── about/page.tsx
│   │   │   │   ├── pricing/page.tsx
│   │   │   │   ├── partner-colleges/page.tsx
│   │   │   │   ├── become-instructor/page.tsx
│   │   │   │   ├── contact/page.tsx
│   │   │   │   ├── careers/page.tsx
│   │   │   │   ├── privacy/page.tsx
│   │   │   │   ├── terms/page.tsx
│   │   │   │   └── refund-policy/page.tsx
│   │   │   │
│   │   │   ├── (catalog)/
│   │   │   │   ├── courses/
│   │   │   │   │   ├── page.tsx             # catalog + filters
│   │   │   │   │   └── [courseSlug]/page.tsx
│   │   │   │   ├── live-workshops/page.tsx
│   │   │   │   ├── ai-events/page.tsx
│   │   │   │   ├── ai-tools/page.tsx
│   │   │   │   └── ai-tools/[toolSlug]/page.tsx
│   │   │   │
│   │   │   ├── (content)/
│   │   │   │   ├── blog/page.tsx
│   │   │   │   ├── blog/[postSlug]/page.tsx
│   │   │   │   └── community/page.tsx
│   │   │   │
│   │   │   ├── (auth)/
│   │   │   │   ├── login/page.tsx
│   │   │   │   ├── register/page.tsx
│   │   │   │   ├── forgot-password/page.tsx
│   │   │   │   └── reset-password/page.tsx
│   │   │   │
│   │   │   ├── verify/[certificateId]/page.tsx   # public cert verification
│   │   │   │
│   │   │   └── (app)/                            # authenticated shell
│   │   │       ├── layout.tsx                    # session guard
│   │   │       ├── dashboard/
│   │   │       │   ├── page.tsx
│   │   │       │   ├── courses/page.tsx
│   │   │       │   ├── certificates/page.tsx
│   │   │       │   ├── progress/page.tsx
│   │   │       │   ├── bookmarks/page.tsx
│   │   │       │   ├── notes/page.tsx
│   │   │       │   ├── downloads/page.tsx
│   │   │       │   ├── assignments/page.tsx
│   │   │       │   ├── community/page.tsx
│   │   │       │   ├── achievements/page.tsx
│   │   │       │   └── settings/page.tsx
│   │   │       │
│   │   │       ├── learn/[courseSlug]/[lessonSlug]/page.tsx  # player
│   │   │       │
│   │   │       ├── instructor/
│   │   │       │   ├── page.tsx
│   │   │       │   ├── courses/page.tsx
│   │   │       │   ├── courses/[courseId]/edit/page.tsx
│   │   │       │   ├── students/page.tsx
│   │   │       │   ├── earnings/page.tsx
│   │   │       │   └── live-classes/page.tsx
│   │   │       │
│   │   │       └── admin/
│   │   │           ├── page.tsx
│   │   │           ├── courses/page.tsx
│   │   │           ├── pricing/page.tsx
│   │   │           ├── coupons/page.tsx
│   │   │           ├── students/page.tsx
│   │   │           ├── instructors/page.tsx
│   │   │           ├── payments/page.tsx
│   │   │           ├── analytics/page.tsx
│   │   │           ├── blog/page.tsx
│   │   │           ├── ai-tools/page.tsx
│   │   │           ├── live-classes/page.tsx
│   │   │           ├── partner-colleges/page.tsx
│   │   │           ├── certificates/page.tsx
│   │   │           ├── email-marketing/page.tsx
│   │   │           ├── notifications/page.tsx
│   │   │           ├── announcements/page.tsx
│   │   │           └── reports/page.tsx
│   │   │
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/route.ts
│   │   │   ├── webhooks/razorpay/route.ts
│   │   │   ├── webhooks/stripe/route.ts
│   │   │   ├── certificates/[id]/route.ts        # PDF stream
│   │   │   └── search/route.ts
│   │   │
│   │   ├── sitemap.ts
│   │   ├── robots.ts
│   │   └── opengraph-image.tsx
│   │
│   ├── components/
│   │   ├── ui/                      # design-system primitives (button, card, dialog…)
│   │   ├── motion/                  # GSAP/Framer wrappers (reveal, magnetic, cursor)
│   │   ├── three/                   # R3F scenes (particles, neural-bg, hero)
│   │   ├── marketing/               # hero, feature-grid, testimonials, faq…
│   │   ├── course/                  # course card, curriculum tree, player, quiz
│   │   ├── dashboard/                # shared dashboard shell, nav, stat tiles
│   │   ├── admin/
│   │   ├── community/
│   │   └── blog/
│   │
│   ├── lib/
│   │   ├── auth.ts                  # NextAuth config
│   │   ├── db.ts                    # Prisma client singleton
│   │   ├── redis.ts
│   │   ├── payments/
│   │   │   ├── razorpay.ts
│   │   │   └── stripe.ts
│   │   ├── certificates/
│   │   │   ├── generate.ts          # PDF + QR generation
│   │   │   └── verify.ts
│   │   ├── media/cloudinary.ts
│   │   ├── email/                   # transactional + marketing senders
│   │   ├── i18n/                    # locale config, dictionaries loader
│   │   ├── validations/             # zod schemas per domain
│   │   └── utils.ts
│   │
│   ├── server/
│   │   └── actions/                 # "use server" mutations, one file per domain
│   │       ├── courses.ts
│   │       ├── enrollments.ts
│   │       ├── payments.ts
│   │       ├── certificates.ts
│   │       ├── community.ts
│   │       ├── blog.ts
│   │       └── admin.ts
│   │
│   ├── hooks/
│   ├── stores/                      # client state (zustand) — cart, player, locale
│   ├── styles/                      # tailwind config tokens, globals
│   ├── types/
│   └── messages/
│       ├── or.json                  # Odia UI strings
│       └── en.json                  # English UI strings
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/                         # Playwright
│
├── docker/
│   ├── Dockerfile
│   └── docker-compose.yml
│
└── docs/
    ├── 01-PRD.md
    ├── 02-FOLDER-STRUCTURE.md
    ├── 03-DATABASE-SCHEMA.md
    └── 04-WIREFRAMES.md
```

## Conventions
- Every route segment lives under `[locale]` so marketing/content pages are
  statically generated per language.
- `(groups)` split public marketing/catalog/content/auth from the
  session-guarded `(app)` shell without affecting URLs.
- Server Actions are grouped by domain in `src/server/actions`, never inlined
  ad hoc in components, so authorization checks live in one auditable place
  per domain.
- `components/three` and `components/motion` are isolated so heavy
  Three.js/GSAP bundles can be dynamically imported (`next/dynamic`,
  `ssr: false`) and never block first paint on marketing pages.
