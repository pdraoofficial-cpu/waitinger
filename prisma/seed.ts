import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const db = new PrismaClient({ adapter });

const DEMO_PASSWORD = "Password123";

interface OptionSpec {
  id: string;
  text: string;
}

interface QuestionSpec {
  category:
    | "APTITUDE"
    | "LOGICAL_REASONING"
    | "VERBAL_ABILITY"
    | "TECHNICAL"
    | "COMMUNICATION";
  difficulty: "EASY" | "MEDIUM" | "HARD";
  text: string;
  options: OptionSpec[];
  correctOptionId: string;
  roleSlug?: string;
}

function opts(...texts: string[]): OptionSpec[] {
  return texts.map((text, i) => ({ id: String.fromCharCode(97 + i), text }));
}

const APTITUDE_QUESTIONS: QuestionSpec[] = [
  { category: "APTITUDE", difficulty: "EASY", text: "If a train travels 60 km in 1.5 hours, what is its speed in km/h?", options: opts("30", "40", "45", "50"), correctOptionId: "c" },
  { category: "APTITUDE", difficulty: "EASY", text: "What is 15% of 200?", options: opts("20", "25", "30", "35"), correctOptionId: "c" },
  { category: "APTITUDE", difficulty: "MEDIUM", text: "Find the next number in the series: 2, 4, 8, 16, ?", options: opts("24", "30", "32", "36"), correctOptionId: "c" },
  { category: "APTITUDE", difficulty: "MEDIUM", text: "A shop sells an item at 20% profit. If the cost price is 500, what is the selling price?", options: opts("520", "560", "600", "650"), correctOptionId: "c" },
  { category: "APTITUDE", difficulty: "MEDIUM", text: "The ratio of two numbers is 3:5 and their sum is 96. What is the smaller number?", options: opts("32", "36", "40", "44"), correctOptionId: "b" },
  { category: "APTITUDE", difficulty: "HARD", text: "A can complete a job in 6 days, B in 8 days. Working together, how many days will they take?", options: opts("3.4", "3.43", "24/7", "3.5"), correctOptionId: "c" },
  { category: "APTITUDE", difficulty: "EASY", text: "What is the average of 10, 20, 30, and 40?", options: opts("20", "25", "30", "35"), correctOptionId: "b" },
  { category: "APTITUDE", difficulty: "MEDIUM", text: "If the probability of an event is 0.25, what are the odds against it?", options: opts("1:3", "1:4", "3:1", "4:1"), correctOptionId: "c" },
];

const LOGICAL_QUESTIONS: QuestionSpec[] = [
  { category: "LOGICAL_REASONING", difficulty: "EASY", text: "Pointing to a man, Riya said, 'He is the son of my grandfather's only son.' How is the man related to Riya?", options: opts("Father", "Brother", "Uncle", "Cousin"), correctOptionId: "b" },
  { category: "LOGICAL_REASONING", difficulty: "MEDIUM", text: "In a certain code, 'CAT' is written as 'DBU'. How is 'DOG' written in that code?", options: opts("EPH", "EPI", "FPH", "EOH"), correctOptionId: "a" },
  { category: "LOGICAL_REASONING", difficulty: "MEDIUM", text: "If South-East becomes North, North-East becomes West, what does South become?", options: opts("North-East", "North-West", "South-West", "East"), correctOptionId: "b" },
  { category: "LOGICAL_REASONING", difficulty: "EASY", text: "Which number should replace the question mark: 3, 6, 11, 18, 27, ?", options: opts("36", "38", "40", "42"), correctOptionId: "b" },
  { category: "LOGICAL_REASONING", difficulty: "HARD", text: "Five friends sit in a row. A is right of B but left of C. D is right of C but left of E. Who is in the middle?", options: opts("A", "B", "C", "D"), correctOptionId: "c" },
  { category: "LOGICAL_REASONING", difficulty: "MEDIUM", text: "All roses are flowers. Some flowers fade quickly. Which conclusion is valid?", options: opts("All roses fade quickly", "Some roses may fade quickly", "No roses fade quickly", "All flowers are roses"), correctOptionId: "b" },
];

const VERBAL_QUESTIONS: QuestionSpec[] = [
  { category: "VERBAL_ABILITY", difficulty: "EASY", text: "Choose the correct synonym for 'Meticulous'.", options: opts("Careless", "Thorough", "Rapid", "Vague"), correctOptionId: "b" },
  { category: "VERBAL_ABILITY", difficulty: "EASY", text: "Choose the correct antonym for 'Benevolent'.", options: opts("Kind", "Generous", "Malicious", "Gentle"), correctOptionId: "c" },
  { category: "VERBAL_ABILITY", difficulty: "MEDIUM", text: "Identify the grammatically correct sentence.", options: opts("Neither of the answers are correct.", "Neither of the answers is correct.", "Neither of the answer is correct.", "Neither of the answers were correct."), correctOptionId: "b" },
  { category: "VERBAL_ABILITY", difficulty: "MEDIUM", text: "Fill in the blank: 'The manager, along with his team, ___ attending the conference.'", options: opts("is", "are", "were", "have"), correctOptionId: "a" },
  { category: "VERBAL_ABILITY", difficulty: "EASY", text: "Which word is spelled correctly?", options: opts("Recieve", "Receive", "Receeve", "Receve"), correctOptionId: "b" },
  { category: "VERBAL_ABILITY", difficulty: "MEDIUM", text: "Choose the best word to complete: 'The report was ___ concise and informative.'", options: opts("both", "either", "neither", "nor"), correctOptionId: "a" },
];

const SOFTWARE_DEVELOPER_QUESTIONS: QuestionSpec[] = [
  { category: "TECHNICAL", difficulty: "EASY", text: "Which HTTP method is idempotent?", options: opts("POST", "PUT", "PATCH", "CONNECT"), correctOptionId: "b", roleSlug: "software-developer" },
  { category: "TECHNICAL", difficulty: "EASY", text: "What does REST stand for?", options: opts("Representational State Transfer", "Remote State Transfer", "Relational State Transfer", "Reactive State Transfer"), correctOptionId: "a", roleSlug: "software-developer" },
  { category: "TECHNICAL", difficulty: "MEDIUM", text: "In JavaScript, what does the === operator check?", options: opts("Value only", "Type only", "Value and type", "Reference only"), correctOptionId: "c", roleSlug: "software-developer" },
  { category: "TECHNICAL", difficulty: "EASY", text: "Which data structure uses FIFO order?", options: opts("Stack", "Queue", "Tree", "Graph"), correctOptionId: "b", roleSlug: "software-developer" },
  { category: "TECHNICAL", difficulty: "MEDIUM", text: "What is the time complexity of binary search on a sorted array of n elements?", options: opts("O(n)", "O(n log n)", "O(log n)", "O(1)"), correctOptionId: "c", roleSlug: "software-developer" },
  { category: "TECHNICAL", difficulty: "MEDIUM", text: "Which SQL clause is used to filter grouped rows?", options: opts("WHERE", "GROUP BY", "HAVING", "ORDER BY"), correctOptionId: "c", roleSlug: "software-developer" },
  { category: "TECHNICAL", difficulty: "HARD", text: "In object-oriented design, which principle states a class should have only one reason to change?", options: opts("Open/Closed", "Single Responsibility", "Liskov Substitution", "Dependency Inversion"), correctOptionId: "b", roleSlug: "software-developer" },
  { category: "TECHNICAL", difficulty: "MEDIUM", text: "What does a Git 'rebase' do differently from a 'merge'?", options: opts("Deletes commit history", "Rewrites commit history onto a new base", "Only works on remote branches", "Combines two repositories"), correctOptionId: "b", roleSlug: "software-developer" },
];

const FULLSTACK_QUESTIONS: QuestionSpec[] = [
  { category: "TECHNICAL", difficulty: "EASY", text: "In React, what hook is used to manage local component state?", options: opts("useEffect", "useState", "useMemo", "useRef"), correctOptionId: "b", roleSlug: "full-stack-developer" },
  { category: "TECHNICAL", difficulty: "MEDIUM", text: "What is the primary purpose of Next.js server components?", options: opts("Client-side animations", "Rendering on the server to reduce client JS", "Styling isolation", "State management"), correctOptionId: "b", roleSlug: "full-stack-developer" },
  { category: "TECHNICAL", difficulty: "MEDIUM", text: "Which HTTP status code indicates a successful resource creation?", options: opts("200", "201", "204", "301"), correctOptionId: "b", roleSlug: "full-stack-developer" },
  { category: "TECHNICAL", difficulty: "MEDIUM", text: "What does JWT stand for?", options: opts("Java Web Token", "JSON Web Token", "JavaScript Web Transfer", "Joint Web Token"), correctOptionId: "b", roleSlug: "full-stack-developer" },
  { category: "TECHNICAL", difficulty: "HARD", text: "In PostgreSQL, what does an index primarily improve?", options: opts("Write speed", "Read/query speed on indexed columns", "Data compression", "Backup speed"), correctOptionId: "b", roleSlug: "full-stack-developer" },
  { category: "TECHNICAL", difficulty: "MEDIUM", text: "What is the purpose of a Docker container?", options: opts("Virtualize an entire OS kernel per app", "Package an app with its dependencies for consistent runs", "Replace version control", "Manage DNS records"), correctOptionId: "b", roleSlug: "full-stack-developer" },
];

const UIUX_QUESTIONS: QuestionSpec[] = [
  { category: "TECHNICAL", difficulty: "EASY", text: "What is the primary goal of a wireframe?", options: opts("Final visual design", "Low-fidelity layout of structure and content", "Marketing copy", "Database schema"), correctOptionId: "b", roleSlug: "ui-ux-designer" },
  { category: "TECHNICAL", difficulty: "MEDIUM", text: "Which principle describes grouping related items visually close together?", options: opts("Contrast", "Proximity", "Alignment", "Repetition"), correctOptionId: "b", roleSlug: "ui-ux-designer" },
  { category: "TECHNICAL", difficulty: "MEDIUM", text: "What does WCAG primarily define standards for?", options: opts("Web performance", "Web accessibility", "Web security", "Web hosting"), correctOptionId: "b", roleSlug: "ui-ux-designer" },
  { category: "TECHNICAL", difficulty: "EASY", text: "In Figma, what is a 'component' used for?", options: opts("A one-off shape", "A reusable, linked design element", "A color palette", "An export setting"), correctOptionId: "b", roleSlug: "ui-ux-designer" },
  { category: "TECHNICAL", difficulty: "MEDIUM", text: "What is the purpose of a usability test?", options: opts("Test server load", "Observe real users completing tasks to find UX issues", "Check code for bugs", "Validate color contrast only"), correctOptionId: "b", roleSlug: "ui-ux-designer" },
  { category: "TECHNICAL", difficulty: "HARD", text: "Which color model is most relevant when designing for print rather than screens?", options: opts("RGB", "CMYK", "HSL", "HEX"), correctOptionId: "b", roleSlug: "ui-ux-designer" },
];

const MARKETING_QUESTIONS: QuestionSpec[] = [
  { category: "TECHNICAL", difficulty: "EASY", text: "What does SEO primarily aim to improve?", options: opts("Paid ad click rate", "Organic search visibility", "Email deliverability", "App store rating"), correctOptionId: "b", roleSlug: "digital-marketing" },
  { category: "TECHNICAL", difficulty: "MEDIUM", text: "In Google Ads, what does CPC stand for?", options: opts("Cost Per Click", "Cost Per Conversion", "Click Per Campaign", "Conversion Per Click"), correctOptionId: "a", roleSlug: "digital-marketing" },
  { category: "TECHNICAL", difficulty: "MEDIUM", text: "What is a 'bounce rate' in GA4?", options: opts("Percentage of returning users", "Percentage of single-page, no-engagement sessions", "Number of ad impressions", "Email open rate"), correctOptionId: "b", roleSlug: "digital-marketing" },
  { category: "TECHNICAL", difficulty: "EASY", text: "Which metric best measures email marketing engagement?", options: opts("Open rate", "Server uptime", "Page load time", "DNS latency"), correctOptionId: "a", roleSlug: "digital-marketing" },
  { category: "TECHNICAL", difficulty: "MEDIUM", text: "What does CRO stand for in marketing?", options: opts("Content Rank Optimization", "Conversion Rate Optimization", "Customer Retention Outreach", "Click Rate Order"), correctOptionId: "b", roleSlug: "digital-marketing" },
  { category: "TECHNICAL", difficulty: "HARD", text: "What is the main advantage of keyword clustering in SEO?", options: opts("Faster page load", "Targeting multiple related keywords with one piece of content", "Reducing hosting cost", "Increasing ad spend"), correctOptionId: "b", roleSlug: "digital-marketing" },
];

const COMPANIES = [
  {
    slug: "oditech",
    name: "Oditech Global",
    primaryColor: "#4f46e5",
    website: "https://oditechglobal.com",
    roles: [
      { title: "Software Developer", slug: "software-developer", department: "Engineering", questions: SOFTWARE_DEVELOPER_QUESTIONS, weight: { APTITUDE: 15, LOGICAL_REASONING: 10, VERBAL_ABILITY: 10, TECHNICAL: 65 }, counts: { APTITUDE: 4, LOGICAL_REASONING: 3, VERBAL_ABILITY: 2, TECHNICAL: 5 } },
      { title: "Full Stack Developer", slug: "full-stack-developer", department: "Engineering", questions: FULLSTACK_QUESTIONS, weight: { APTITUDE: 10, LOGICAL_REASONING: 10, VERBAL_ABILITY: 10, TECHNICAL: 70 }, counts: { APTITUDE: 3, LOGICAL_REASONING: 3, VERBAL_ABILITY: 2, TECHNICAL: 5 } },
      { title: "UI/UX Designer", slug: "ui-ux-designer", department: "Design", questions: UIUX_QUESTIONS, weight: { APTITUDE: 10, LOGICAL_REASONING: 10, VERBAL_ABILITY: 20, TECHNICAL: 60 }, counts: { APTITUDE: 3, LOGICAL_REASONING: 2, VERBAL_ABILITY: 3, TECHNICAL: 5 } },
      { title: "Digital Marketing", slug: "digital-marketing", department: "Marketing", questions: MARKETING_QUESTIONS, weight: { APTITUDE: 10, LOGICAL_REASONING: 10, VERBAL_ABILITY: 25, TECHNICAL: 55 }, counts: { APTITUDE: 3, LOGICAL_REASONING: 2, VERBAL_ABILITY: 3, TECHNICAL: 5 } },
    ],
  },
  {
    slug: "careervedas",
    name: "CareerVedas",
    primaryColor: "#0ea5a4",
    website: "https://careervedas.com",
    roles: [
      { title: "Content Writer", slug: "content-writer", department: "Content", questions: [] as QuestionSpec[], weight: { APTITUDE: 20, LOGICAL_REASONING: 20, VERBAL_ABILITY: 60 }, counts: { APTITUDE: 3, LOGICAL_REASONING: 3, VERBAL_ABILITY: 4 } },
    ],
  },
];

async function main() {
  console.log("Seeding global (shared) question bank...");
  const globalQuestionCount = await db.question.count({ where: { companyId: null, roleId: null } });
  if (globalQuestionCount === 0) {
    for (const q of [...APTITUDE_QUESTIONS, ...LOGICAL_QUESTIONS, ...VERBAL_QUESTIONS]) {
      await db.question.create({
        data: {
          category: q.category,
          difficulty: q.difficulty,
          text: q.text,
          options: q.options as unknown as Prisma.InputJsonValue,
          correctOptionId: q.correctOptionId,
          tags: [],
        },
      });
    }
  } else {
    console.log("Global question bank already present — skipping.");
  }

  for (const companySpec of COMPANIES) {
    console.log(`Seeding company ${companySpec.name}...`);
    const company = await db.company.upsert({
      where: { slug: companySpec.slug },
      update: {},
      create: {
        slug: companySpec.slug,
        name: companySpec.name,
        primaryColor: companySpec.primaryColor,
        website: companySpec.website,
      },
    });

    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
    await db.user.upsert({
      where: { email: `admin@${companySpec.slug}.example` },
      update: {},
      create: {
        email: `admin@${companySpec.slug}.example`,
        passwordHash,
        role: "ADMIN",
        companyId: company.id,
        emailVerifiedAt: new Date(),
      },
    });
    await db.user.upsert({
      where: { email: `hr@${companySpec.slug}.example` },
      update: {},
      create: {
        email: `hr@${companySpec.slug}.example`,
        passwordHash,
        role: "HR",
        companyId: company.id,
        emailVerifiedAt: new Date(),
      },
    });

    for (const roleSpec of companySpec.roles) {
      const role = await db.role.upsert({
        where: { companyId_slug: { companyId: company.id, slug: roleSpec.slug } },
        update: {},
        create: {
          companyId: company.id,
          title: roleSpec.title,
          slug: roleSpec.slug,
          department: roleSpec.department,
        },
      });

      const roleHasQuestions = await db.question.count({ where: { roleId: role.id } });
      if (roleHasQuestions === 0) {
        for (const q of roleSpec.questions) {
          await db.question.create({
            data: {
              companyId: company.id,
              roleId: role.id,
              category: q.category,
              difficulty: q.difficulty,
              text: q.text,
              options: q.options as unknown as Prisma.InputJsonValue,
              correctOptionId: q.correctOptionId,
              tags: [],
            },
          });
        }
      }

      const assessmentTitle = `${roleSpec.title} — First Round Assessment`;
      const assessmentExists = await db.assessment.findFirst({
        where: { companyId: company.id, roleId: role.id, title: assessmentTitle },
      });
      if (!assessmentExists) {
        const sections = Object.entries(roleSpec.weight).map(([category, weightPercent], order) => ({
          category: category as QuestionSpec["category"],
          order,
          questionCount: roleSpec.counts[category as keyof typeof roleSpec.counts],
          weightPercent,
        }));

        await db.assessment.create({
          data: {
            companyId: company.id,
            roleId: role.id,
            title: assessmentTitle,
            description: `Aptitude, reasoning, and role-specific screening for the ${roleSpec.title} role.`,
            durationMinutes: 45,
            isActive: true,
            sections: { create: sections },
          },
        });
      }
    }

    // A demo candidate with a complete profile, ready to take an assessment.
    const candidateUser = await db.user.upsert({
      where: { email: `candidate@${companySpec.slug}.example` },
      update: {},
      create: {
        email: `candidate@${companySpec.slug}.example`,
        passwordHash,
        role: "CANDIDATE",
        companyId: company.id,
        emailVerifiedAt: new Date(),
      },
    });
    const firstRole = companySpec.roles[0];
    const preferredRole = firstRole
      ? await db.role.findUnique({ where: { companyId_slug: { companyId: company.id, slug: firstRole.slug } } })
      : null;

    await db.candidate.upsert({
      where: { userId: candidateUser.id },
      update: {},
      create: {
        userId: candidateUser.id,
        companyId: company.id,
        fullName: "Demo Candidate",
        phone: "+910000000000",
        college: "Demo Institute of Technology",
        degree: "B.Tech",
        gradYear: 2024,
        currentLocation: "Remote",
        preferredRoleId: preferredRole?.id,
        declarationAccepted: true,
        consentAccepted: true,
        status: "IN_ASSESSMENT",
      },
    });
  }

  console.log("Seed complete.");
  console.log("Demo login password for all seeded accounts:", DEMO_PASSWORD);
}

main()
  .then(async () => {
    await db.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await db.$disconnect();
    process.exit(1);
  });
