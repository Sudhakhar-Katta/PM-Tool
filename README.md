# OpsCopilot

A modern, AI-powered B2B SaaS web application for PM and operations management. Built with Next.js 14, TypeScript, Tailwind CSS, and PostgreSQL.

## Features

### Core Modules
- **Dashboard** - Overview of operations with key metrics and at-risk items
- **Teams** - Organize your organization's teams
- **Employees** - Manage team members and track capacity
- **Projects** - Track projects with status, priority, and deadlines
- **Incidents** - Log and analyze production downtime events
- **Support Tickets** - Manage production support requests
- **Monthly Goals** - Set and track team objectives
- **Timesheets** - Track time spent on projects
- **Reports** - Link to Power BI and external dashboards

### AI Features
- **Project Risk Score** - Heuristic + AI-powered risk analysis with explanations
- **Incident Summary** - AI-generated summaries with pattern detection
- **Support Triage** - AI-suggested categorization and response drafts
- **Goal Alignment** - AI analysis of goal progress based on project data

### Platform Features
- Multi-tenant architecture with organization isolation
- Role-based access control (Admin, Manager, Member)
- Activity logging for all CRUD operations
- Responsive design with modern UI
- Optimistic updates and loading states

## Tech Stack

- **Frontend**: Next.js 14 (App Router) + TypeScript + Tailwind CSS + shadcn/ui
- **Backend**: Next.js Server Actions + API Routes
- **Database**: PostgreSQL with Prisma ORM
- **Auth**: NextAuth.js (Credentials + Google OAuth)
- **AI**: OpenAI API (GPT-4 Turbo)
- **Charts**: Recharts
- **Hosting**: Vercel + Neon/Supabase PostgreSQL

## Getting Started

### Prerequisites

- Node.js 18+ 
- PostgreSQL database (local or hosted like Neon/Supabase)
- OpenAI API key (for AI features)

### Installation

1. **Clone and install dependencies:**

```bash
cd "PM Tool"
npm install
```

2. **Set up environment variables:**

Copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

Required variables:
```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/opscopilot"

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key-here"

# OpenAI (for AI features)
OPENAI_API_KEY="sk-..."

# Optional: Google OAuth
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
```

3. **Set up the database:**

```bash
# Generate Prisma client
npm run db:generate

# Push schema to database
npm run db:push

# Seed with demo data
npm run db:seed
```

4. **Start the development server:**

```bash
npm run dev
```

5. **Open your browser:**

Navigate to [http://localhost:3000](http://localhost:3000)

### Demo Credentials

After seeding, you can log in with:
- **Email:** admin@acme.com
- **Password:** password123

Other demo users: manager@acme.com, member@acme.com (same password)

## Project Structure

```
/
├── app/                      # Next.js App Router
│   ├── (marketing)/          # Public marketing pages
│   ├── api/                   # API routes
│   ├── app/                   # Protected app routes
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
│   └── auth/                  # Authentication pages
├── actions/                   # Server actions for CRUD
├── ai/                        # AI features
│   ├── client.ts             # OpenAI client with caching
│   ├── features/             # AI feature implementations
│   ├── prompts/              # Prompt templates
│   └── schemas/              # Zod validators for AI responses
├── components/
│   ├── layout/               # App shell components
│   ├── shared/               # Reusable components
│   └── ui/                   # shadcn/ui components
├── lib/
│   ├── auth.ts              # NextAuth configuration
│   ├── db.ts                # Prisma client
│   ├── utils.ts             # Utility functions
│   └── validations/         # Zod schemas
├── prisma/
│   ├── schema.prisma        # Database schema
│   └── seed.ts              # Demo data seeder
└── tests/                    # Unit tests
```

## Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint
npm run db:generate  # Generate Prisma client
npm run db:push      # Push schema to database
npm run db:migrate   # Run migrations
npm run db:seed      # Seed demo data
npm run db:studio    # Open Prisma Studio
npm run test         # Run tests in watch mode
npm run test:run     # Run tests once
```

## Deployment

### Vercel

1. Push your code to GitHub
2. Import the repository in Vercel
3. Set environment variables in Vercel dashboard
4. Deploy

### Environment Variables for Production

Make sure to set these in your hosting platform:

```env
DATABASE_URL=your-production-db-url
NEXTAUTH_URL=https://your-domain.com
NEXTAUTH_SECRET=generated-secret
OPENAI_API_KEY=sk-...
```

## AI Features Configuration

### Rate Limiting

AI features are rate-limited per organization. Configure with:

```env
AI_RATE_LIMIT_PER_ORG_PER_HOUR=100
```

### Caching

AI responses are cached for 1 hour to reduce API costs. Results are stored in the `AiRun` table.

### Safety

- All AI calls are server-side only
- Prompts are not exposed to the client
- Responses are validated with Zod schemas
- Fallback behavior on validation failures

## Data Model

### Key Entities

- **Organization** - Multi-tenant isolation
- **User** - Auth and RBAC
- **Team** - Group of employees
- **Employee** - Team member
- **Project** - Work item with status/priority
- **Incident** - Production downtime event
- **SupportTicket** - Support request
- **MonthlyGoal** - Team objective
- **TimesheetEntry** - Time tracking
- **ActivityLog** - Audit trail
- **AiRun** - AI call logging

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests: `npm run test:run`
5. Submit a pull request

## License

MIT License - see LICENSE file for details.
