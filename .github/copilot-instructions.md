# OpsCopilot - AI Agent Instructions

## Project Overview
OpsCopilot is a multi-tenant B2B SaaS for PM/operations management. Built with **Next.js 14 (App Router) + TypeScript + SQLite/PostgreSQL + OpenAI**.

**Key Principle**: Heuristic scoring (deterministic, explainable) + AI explanations (never AI for core computations).

---

## Architecture

### Multi-Tenancy & Auth
- **Isolation**: All queries filter by `organizationId` from session
- **Session Pattern**: `await requireAuth()` from `lib/auth.ts` returns session with `organizationId`
- **Auth Flow**: NextAuth (Credentials + Google OAuth) → JWT strategy → PrismaAdapter
- **Protection**: Middleware at `middleware.ts` redirects unauthenticated users to `/auth/login`

### Server Actions & Data Flow
- **Location**: `actions/*.ts` ("use server" directive)
- **Pattern**: Load data → Compute → Update DB → Return results
- **Parallelization**: Use `Promise.all()` for independent queries (see `actions/dashboard.ts`)
- **Example**: `getDashboardData()` fetches projects, incidents, employees in parallel

### Database
- **Provider**: SQLite locally (via `prisma/schema.prisma`), PostgreSQL in production
- **Organization Model**: Root tenant entity; all other models have `organizationId` foreign key
- **Initialization**: `npm run db:push` → `npm run db:seed` (demo data)
- **AI Logging**: `AiRun` model stores calls, cache, and rate limits
- **Schema**: Single declarative schema in `prisma/schema.prisma` supports both SQLite and PostgreSQL (change `provider` for environment)

### AI Integration
**Three-tier structure in `ai/` directory:**

1. **Prompts** (`ai/prompts/`): Functions that build contextualized prompts
   - Example: `buildProjectRiskPrompt(input)` embeds business logic context
   - Return: String to send to OpenAI

2. **Schemas** (`ai/schemas/`): Zod validators for structured AI responses
   - Example: `projectRiskOutputSchema` validates AI response structure
   - Export: `type` inference for TypeScript safety

3. **Features** (`ai/features/`): Orchestration layer
   - Fetch domain data → Build prompt → Call AI → Parse & validate → Store insights
   - Example: `analyzeProjectRisk()` combines heuristic score + AI explanation

**AI Client** (`ai/client.ts`):
- `callAi<T>()`: Wraps OpenAI with rate limiting, caching, logging
- Rate limit: 100 calls/org/hour (configurable via `AI_RATE_LIMIT_PER_ORG_PER_HOUR`)
- Cache: 1 hour per input hash
- Stores all calls in `AiRun` for audit

---

## Common Workflows

### 1. Adding a New Feature (e.g., Employee Load Scoring)
```typescript
// lib/scoring/employeeLoad.ts: Heuristic calculation
export function calculateEmployeeLoad(projects, timesheets): number
  
// ai/prompts/employee-load.ts: Prompt builder
export function buildEmployeeLoadPrompt(input): string

// ai/schemas/employee-load.ts: Response validator
export const employeeLoadOutputSchema = z.object(...)

// ai/features/employee-load.ts: Orchestrator
export async function analyzeEmployeeLoad(): Promise<{ score, aiInsight }>

// actions/employees.ts: Server action that calls feature
export async function updateEmployeeLoad(employeeId): Promise<Result>
```

### 2. Creating a New Module (e.g., Resources)
- **Page**: `app/app/resources/page.tsx` (protected, renders ResourcesClient)
- **Server Action**: `actions/resources.ts` (data queries + mutations)
- **Client Component**: `components/resources/ResourcesClient.tsx` (UI + handlers)
- **Validation**: `lib/validations/resource.ts` (Zod schemas)
- **Database**: Add model to `prisma/schema.prisma` → `npm run db:push`

### 3. Updating UI Components
- Use shadcn/ui components from `components/ui/`
- Shared patterns in `components/shared/` (StatusBadge, PriorityPill, EmptyState, ConfirmDialog)
- Styling: Tailwind CSS; responsive via `sm:`, `md:`, `lg:` breakpoints
- Forms: React Hook Form + validation schemas from `lib/validations/`

### 4. Testing Logic
- **Framework**: Vitest (config in `vitest.config.ts`)
- **Location**: `__tests__/` directory mirrors source
- **Run**: `npm test` (watch) or `npm run test:run` (once)
- **Pattern**: Test business logic independently (no DB mocking required for pure functions)
- **Example**: `__tests__/dashboard-logic.test.ts` tests scoring without DB

---

## Key Patterns

### Error Handling in Server Actions
```typescript
export async function updateProject(id, data) {
  try {
    const session = await requireAuth(); // Throws if not authenticated
    const input = updateProjectSchema.parse(data); // Throws if invalid
    const result = await db.project.update(...);
    return { success: true, data: result };
  } catch (error) {
    if (error instanceof z.ZodError) return { error: "Validation failed" };
    return { error: "Operation failed" };
  }
}
```

### Scoring Pattern (Heuristic + AI)
```typescript
// 1. Calculate deterministic score
const heuristicScore = calculateRiskScore(deadline, status, staleness, load);

// 2. Prepare input for AI explanation
const input: ProjectRiskInput = { ...scoringFactors };

// 3. Build & call AI
const prompt = buildProjectRiskPrompt(input);
const response = await callAi<ProjectRiskOutput>({ organizationId, feature, prompt, input });

// 4. Merge results
await db.project.update({ data: { riskScore: heuristicScore, riskExplanation: response.data.explanation } });
```

### Activity Logging
- All mutations logged via Prisma middleware (see `prisma/schema.prisma` → `ActivityLog` model)
- Fields: `userId`, `action`, `entityType`, `entityId`, `organizationId`, `timestamp`

---

## File Organization

```
actions/              → Server actions (data mutations & queries)
ai/                   → Prompt builders, schemas, feature orchestrators
lib/
  ├── db.ts          → Prisma singleton
  ├── auth.ts        → NextAuth config + requireAuth()
  ├── utils.ts       → Shared utilities (calculateRiskScore, calculateMTTR, etc.)
  ├── scoring/       → Domain scorers (projectRisk, employeeLoad)
  └── validations/   → Zod schemas per domain (project, employee, etc.)
components/
  ├── ui/            → shadcn primitives (Button, Dialog, Table)
  ├── shared/        → Reusable domain components (StatusBadge, EmptyState)
  └── insights/      → Dashboard/insights-specific (RiskInsightCard)
app/app/              → Protected routes (dashboard, projects, employees, etc.)
__tests__/            → Vitest unit tests
prisma/               → Schema + seed script
```

---

## Development Commands
```bash
npm run dev              # Start dev server (port 3000)
npm run build           # Production build
npm run lint            # Next.js lint
npm test                # Vitest watch mode
npm run test:run        # Vitest single run
npm run db:generate     # Generate Prisma client
npm run db:push         # Sync schema to DB
npm run db:seed         # Populate demo data
npm run db:studio       # Open Prisma Studio UI
```

---

## Before Implementing

1. **Check existing patterns**: Search codebase for similar features before writing new code
2. **Filter by organizationId**: Every query must isolate by organization
3. **Use server actions**: Data mutations go in `actions/`, never direct DB in components
4. **Validate input**: Use `lib/validations/` schemas with Zod
5. **Test scoring logic**: New heuristics belong in `lib/scoring/` with unit tests
6. **AI is for explanation**: Never use AI for core computations; always heuristic-first
7. **Rate limiting**: All AI calls go through `ai/client.ts` for automatic limits

---

## Common Gotchas

- **Session access**: Only in server actions/API routes; use `requireAuth()` not direct `getServerSession()`
- **Mutation isolation**: Update one resource at a time; avoid bulk updates without audit
- **AI caching**: Input must be serializable JSON; use `hashString()` for complex objects
- **TypeScript paths**: Use `@/` alias (configured in `tsconfig.json` and `vitest.config.ts`)
- **Prisma includes**: Nested includes can be expensive; use `take` to limit results
