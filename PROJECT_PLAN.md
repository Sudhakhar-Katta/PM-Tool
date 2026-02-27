# OpsCopilot - Project Plan

## Overview
OpsCopilot is a modern, multi-tenant B2B SaaS web application that provides PM/operations management with AI-powered insights.

## Project Checklist

### Phase 1: Foundation
- [x] Create project plan
- [ ] Initialize Next.js 14 with App Router
- [ ] Configure TypeScript, Tailwind, shadcn/ui
- [ ] Set up Prisma with PostgreSQL
- [ ] Create complete data model schema
- [ ] Set up environment variables

### Phase 2: Authentication & Multi-tenancy
- [ ] Configure NextAuth with Credentials provider
- [ ] Add optional Google OAuth
- [ ] Implement organization-based multi-tenancy
- [ ] Set up RBAC (Admin, Manager, Member)
- [ ] Create auth middleware

### Phase 3: Core Layout
- [ ] Build app shell (sidebar + topbar)
- [ ] Create organization switcher
- [ ] Add search functionality
- [ ] Build notification system
- [ ] Create responsive navigation

### Phase 4: CRUD Modules
- [ ] Teams module (list, detail, create, edit)
- [ ] Employees module
- [ ] Projects module with updates
- [ ] Incidents module (Production Downtime)
- [ ] Support Tickets module (Production Support)
- [ ] Monthly Goals module
- [ ] Timesheets module
- [ ] Reports module (Power BI links)

### Phase 5: Components Library
- [ ] DataTable with sorting/filtering
- [ ] StatusBadge and PriorityPill
- [ ] EmptyState component
- [ ] ConfirmDialog
- [ ] Loading skeletons
- [ ] Form components with validation

### Phase 6: AI Features
- [ ] Set up AI infrastructure (prompts, validators)
- [ ] Project Risk Score + Explanation
- [ ] Incident Summary + Pattern Detection
- [ ] Support Triage Helper
- [ ] Goal Alignment Insight
- [ ] AI runs logging and rate limiting

### Phase 7: Dashboard & Insights
- [ ] Projects at risk widget
- [ ] Incidents metrics (7/30 days, MTTR)
- [ ] Support backlog widget
- [ ] Team capacity widget
- [ ] Goals at risk widget
- [ ] Global Insights page

### Phase 8: Polish & Deploy
- [ ] Marketing landing page
- [ ] Onboarding flow
- [ ] Activity logging
- [ ] Seed script with demo data
- [ ] Unit tests
- [ ] README with setup instructions
- [ ] Environment configuration for Vercel

## Tech Stack
- **Frontend**: Next.js 14 (App Router) + TypeScript + Tailwind + shadcn/ui
- **Backend**: Next.js server actions + API routes
- **Database**: PostgreSQL with Prisma ORM
- **Auth**: NextAuth (Credentials + Google OAuth)
- **AI**: Ollama API (server-side)
- **Charts**: Recharts
- **Hosting**: Vercel + Neon/Supabase PostgreSQL

## Folder Structure
```
/
├── app/
│   ├── (marketing)/           # Public pages
│   │   └── page.tsx           # Landing page
│   ├── auth/
│   │   └── login/page.tsx
│   ├── app/                   # Protected app routes
│   │   ├── layout.tsx         # App shell
│   │   ├── dashboard/
│   │   ├── teams/
│   │   ├── employees/
│   │   ├── projects/
│   │   ├── incidents/
│   │   ├── support/
│   │   ├── goals/
│   │   ├── timesheets/
│   │   ├── reports/
│   │   └── insights/
│   ├── api/
│   │   ├── auth/
│   │   └── ai/
│   └── layout.tsx
├── components/
│   ├── ui/                    # shadcn components
│   ├── layout/                # App shell components
│   ├── data-table/
│   └── modules/               # Module-specific components
├── lib/
│   ├── db.ts                  # Prisma client
│   ├── auth.ts                # NextAuth config
│   ├── utils.ts
│   └── validations/           # Zod schemas
├── ai/
│   ├── prompts/               # Prompt templates
│   ├── schemas/               # Response validators
│   └── features/              # AI feature implementations
├── actions/                   # Server actions
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
└── tests/
```
