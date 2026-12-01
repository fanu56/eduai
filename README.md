# EduAI

EduAI is a learning platform for Cambridge O-Level students. The current milestone provides the public landing page and Supabase-backed account flows.

## Stack

- Next.js App Router and TypeScript
- Tailwind CSS
- Supabase Auth and PostgreSQL

## Local setup

1. Install Node.js and npm.
2. Install dependencies with `npm ci`.
3. Copy `.env.example` to `.env.local` and add the Supabase project URL and publishable key.
4. Start the development server with `npm run dev`.

The authentication pages are `/signup`, `/login`, `/forgot-password`, and `/update-password`. Email confirmation and password reset use `/auth/callback`. Configure those callback URLs in Supabase Auth URL settings for each environment you use. Keep `.env.local` out of version control.

The authenticated student area is under `/dashboard`. Student subject selection is backed by Supabase PostgreSQL and limited to two choices on the free plan. The migration in `supabase/migrations/202611290001_student_subjects.sql` has been applied to the connected EduAI project; apply it to any additional Supabase environment before enabling subject selection there. Until the migration exists in an environment, the catalog remains browseable and selection controls stay disabled. Other data-driven features remain explicit placeholders until their database or service integrations are implemented.

## Checks

- `npm run lint`
- `npx tsc --noEmit`
- `npm run build`

## Project notes

See [docs/DEVELOPMENT_LOG.md](docs/DEVELOPMENT_LOG.md) for implemented milestones and verification results. Student progress is not shown until it is backed by recorded student activity.
