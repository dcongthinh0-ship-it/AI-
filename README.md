# RelayOps

RelayOps is a cold-start B2B service site for AI automation and workflow implementation. The repository includes a production-minded landing page, a working waitlist system backed by SQLite, deployment assets, lead generation utilities, and safe-by-default outreach tooling.

## Positioning

RelayOps launches as an AI automation service first because it is easier to sell on measurable business outcomes: faster follow-up, lower admin load, better lead handling, and smoother internal operations. Video automation remains available as a secondary offer and sales angle inside the project assets.

## Stack

- Frontend: Next.js App Router, TypeScript, Tailwind CSS
- Backend: Next.js Route Handlers
- Persistence: SQLite via Node built-in `node:sqlite`
- Automation scripts: Python 3.9+ in a local `.venv`
- Deployment: Docker multi-stage image, optimized for Railway first and Vercel later after migrating the waitlist to a hosted database

## Project Structure

```text
.
|-- automation/
|   |-- common.py
|   |-- leads_collector.py
|   |-- outreach_sender.py
|   |-- sample_public_urls.csv
|   `-- output/
|-- data/
|-- docs/
|   |-- plans/
|   |-- runbook.md
|   `-- troubleshooting.md
|-- sales_scripts/
|-- scripts/
|-- src/
|   |-- app/
|   |-- components/
|   `-- lib/
|-- .env.example
|-- Dockerfile
|-- docker-compose.yml
|-- requirements.txt
`-- README.md
```

## Local Setup

1. Copy `.env.example` to `.env.local` for the Next.js app and to `.env` if you want the Python scripts to load the same values.
2. Install Node dependencies locally:

   ```bash
   npm install
   ```

3. Create and populate the Python virtual environment:

   ```bash
   python3 -m venv .venv
   ./.venv/bin/pip install -r requirements.txt
   ```

4. Start the web app:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000).

## Verification Commands

```bash
npm run lint
npm run typecheck
npm run build
python3 -m venv .venv
./.venv/bin/pip install -r requirements.txt
./.venv/bin/python automation/leads_collector.py --source-file automation/sample_public_urls.csv --output automation/output/leads.csv
./.venv/bin/python automation/outreach_sender.py --leads-file automation/sample_leads.csv --template-file sales_scripts/ai-automation-email-short.md --channel email --limit 2
```

## Waitlist Storage

- Default database path: `./data/relayops.sqlite`
- The storage layer lives in `src/lib/waitlist-repository.ts`
- To migrate later:
  - keep the route handler contract unchanged
  - replace the SQLite repository implementation with a Supabase or PostgreSQL adapter
  - reuse the same exported validation and response helpers

## Git Workflow

Initialize and commit locally:

```bash
git init
git add .
git commit -m "Launch RelayOps MVP"
```

Set the remote and push when the repository URL is ready:

```bash
export GITHUB_REPO_URL="<REPLACE_WITH_GITHUB_REPO_URL>"
git remote add origin "$GITHUB_REPO_URL"
git branch -M main
git push -u origin main
```

If you prefer token-based GitHub CLI auth:

```bash
export GITHUB_TOKEN="<REPLACE_WITH_GITHUB_TOKEN_IN_ENV>"
printf '%s' "$GITHUB_TOKEN" | gh auth login --with-token
git push -u origin main
```

## Docker

Build and run locally:

```bash
docker build -t relayops .
docker run --rm -p 3000:3000 --env-file .env.example relayops
```

Or with Compose:

```bash
docker compose up --build
```

## Deployment Recommendation

Railway is the best first deployment target for this MVP because it runs Docker cleanly, supports ARM-friendly build pipelines, and can keep SQLite on a persistent volume without forcing an immediate database migration. Vercel becomes a better fit after moving waitlist data to Supabase or PostgreSQL.

## Sales Scripts And Outreach

- Human-facing sales copy lives in `sales_scripts/`
- Lead collection and outreach automation lives in `automation/`
- Dry-run mode is the default; real sends only happen when `SEND_ENABLED=true`

## Missing Real Credentials For A Fully Live Setup

- `GITHUB_REPO_URL`
- `GITHUB_TOKEN` if you want non-interactive GitHub auth
- SMTP or SendGrid credentials
- Twilio credentials
- `SERPAPI_KEY` for keyword-based lead discovery at scale
