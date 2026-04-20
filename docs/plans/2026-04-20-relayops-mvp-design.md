# RelayOps MVP Design

## Goal
Launch a service business website for AI automation and workflow implementation with a strong B2B landing page, a working waitlist flow, lead collection tooling, outreach templates, and deployment-ready engineering basics.

## Success Criteria
- A Next.js site runs locally and renders a complete landing page.
- A waitlist form validates input and persists submissions locally in a database that can later be swapped.
- Python tooling runs in an isolated `.venv` and supports lead collection plus dry-run outreach.
- Docker build and production startup paths are defined and verified as far as the local environment allows.
- Repository includes README, `.env.example`, `.gitignore`, scripts, sales assets, and Git guidance.

## Architecture
- Frontend: Next.js App Router, TypeScript, Tailwind CSS.
- Backend: Next.js Route Handlers for waitlist submission and health checks.
- Storage: SQLite for MVP durability with a thin repository layer to ease future migration to Supabase or PostgreSQL.
- Automation tooling: Python scripts under `automation/` using a dedicated virtual environment.

## Key Decisions
- Position the business as AI automation first because it is easier to quantify ROI and sell in a cold-start market.
- Keep the first release intentionally small and verifiable instead of introducing auth, dashboards, or third-party databases.
- Default all outreach tooling to safe dry-run mode so nothing sends until explicit credentials and `SEND_ENABLED=true` are provided.

## Verification Plan
- Run local Next.js dev server and hit the homepage and API routes.
- Submit a real waitlist payload and confirm it is stored.
- Run Python scripts in dry-run/sample mode and confirm outputs are written.
- Build the Next.js production bundle and attempt Docker build validation.
