# RelayOps

RelayOps is a cold-start B2B service site for AI automation and workflow implementation. The repository now includes:

- a production-ready landing page with booking and waitlist CTAs
- a waitlist system that runs on PostgreSQL in production and SQLite locally
- a protected internal dashboard with CSV export
- a reusable prospecting workflow with deduplication, scoring, tags, and notes
- a dry-run-first outreach pipeline for email and optional SMS
- a reply review workflow for turning inbox activity into an operator queue

## Positioning

RelayOps launches as an AI automation service first because it is easier to sell on measurable business outcomes: faster follow-up, lower admin load, better lead handling, and smoother internal operations. Video automation remains available as a secondary offer and sales angle inside the project assets.

## Stack

- Frontend: Next.js App Router, TypeScript, Tailwind CSS
- Backend: Next.js Route Handlers
- Production persistence: PostgreSQL via `pg`
- Local persistence: SQLite via Node built-in `node:sqlite`
- Automation scripts: Python 3.9+ in a local `.venv`
- Deployment target: Railway with Docker + Railway PostgreSQL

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
|   |-- production-env.md
|   |-- railway-deployment.md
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

1. Copy `.env.example` to `.env.local` for Next.js and optionally `.env` for Python:

   ```bash
   cp .env.example .env.local
   cp .env.example .env
   ```

2. Install Node dependencies:

   ```bash
   npm install
   ```

3. Create and populate the Python virtual environment:

   ```bash
   python3 -m venv .venv
   ./.venv/bin/pip install -r requirements.txt
   ```

4. Start the web app locally with SQLite:

   ```bash
   npm run dev
   ```

5. Or run a production-like local stack with Postgres:

   ```bash
   docker compose up --build
   ```

## Production Storage Strategy

- Railway production: `WAITLIST_STORAGE_DRIVER=postgres`
- Local development: `WAITLIST_STORAGE_DRIVER=sqlite`
- Railway PostgreSQL injects `DATABASE_URL`
- SQLite remains a local fallback at `./data/relayops.sqlite`

The storage layer lives in [src/lib/waitlist-repository.ts](/Users/alan/ai思想技能大爆炸/src/lib/waitlist-repository.ts). The public route contract stays stable whether the store is PostgreSQL or SQLite.

## Internal Operations

- Internal dashboard: `/internal`
- CSV export: `/api/internal/waitlist/export`
- Prospect export: `/api/internal/prospects/export`
- Reply review export: `/api/internal/replies/export`
- Access control: HTTP Basic Auth via `ADMIN_USERNAME` and `ADMIN_PASSWORD`

## Prospecting Workflow

Generate prospects from a configurable source file:

```bash
./.venv/bin/python automation/leads_collector.py \
  --source-file automation/sample_public_urls.csv \
  --output automation/output/prospects.csv \
  --min-score 40
```

Useful options:

- `--keywords "ai automation,lead routing"`
- `--region "Singapore"`
- `--niche "ai automation"`
- `--existing-file automation/output/prospects.csv`
- `--limit 20`

Output fields now include:

- `dedupe_key`
- `tags`
- `lead_score`
- `lead_tier`
- `score_reason`
- `status`
- `notes`

## Outreach Workflow

Initial dry-run campaign:

```bash
./.venv/bin/python automation/outreach_sender.py \
  --leads-file automation/output/prospects.csv \
  --template-file sales_scripts/ai-automation-email-short.md \
  --channel email \
  --stage initial \
  --campaign-id prospecting-initial
```

Follow-up dry-run campaign:

```bash
./.venv/bin/python automation/outreach_sender.py \
  --leads-file automation/output/prospects.csv \
  --template-file sales_scripts/ai-automation-email-followup.md \
  --channel email \
  --stage followup \
  --campaign-id prospecting-followup
```

Real sends only occur when:

```bash
SEND_ENABLED=true
```

Reports are written to `automation/output/send_report_<campaign>.csv`.

## Reply Review Workflow

Generate an operator reply queue from inbox reply CSV data:

```bash
./.venv/bin/python automation/reply_tracker.py \
  --replies-file automation/sample_replies.csv \
  --send-report automation/output/send_report_prospecting-initial.csv \
  --output automation/output/reply_review.csv \
  --followup-output automation/output/reply_followup_queue.csv
```

The protected internal dashboard will surface the resulting reply review file.

## Verification Commands

```bash
npm run lint
npm run typecheck
npm run build
./.venv/bin/python automation/leads_collector.py --source-file automation/sample_public_urls.csv --output automation/output/prospects.csv --min-score 40
./.venv/bin/python automation/outreach_sender.py --leads-file automation/output/prospects.csv --template-file sales_scripts/ai-automation-email-short.md --channel email --stage initial --campaign-id prospecting-initial
./.venv/bin/python automation/reply_tracker.py --replies-file automation/sample_replies.csv --send-report automation/output/send_report_prospecting-initial.csv
```

## Railway Deployment

Primary docs:

- [Production Environment Variables](/Users/alan/ai思想技能大爆炸/docs/production-env.md)
- [Railway Deployment](/Users/alan/ai思想技能大爆炸/docs/railway-deployment.md)
- [Runbook](/Users/alan/ai思想技能大爆炸/docs/runbook.md)

Short version:

1. Deploy the repo to Railway using the `Dockerfile`
2. Add Railway PostgreSQL
3. Set:
   - `WAITLIST_STORAGE_DRIVER=postgres`
   - `DATABASE_SSL_MODE=require`
   - `ADMIN_USERNAME`
   - `ADMIN_PASSWORD`
   - `NEXT_PUBLIC_SITE_URL`
   - `NEXT_PUBLIC_BOOKING_URL`
4. Verify `/api/health`, submit the waitlist form, then open `/internal`

## Git Workflow

Current remote flow:

```bash
git add .
git commit -m "Describe the change"
git push origin main
```

If you need CLI auth:

```bash
export GITHUB_TOKEN="<REPLACE_WITH_GITHUB_TOKEN_IN_ENV>"
printf '%s' "$GITHUB_TOKEN" | gh auth login --with-token
```

## Missing Real Credentials For A Fully Live Setup

- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_BOOKING_URL`
- `ADMIN_USERNAME`
- `ADMIN_PASSWORD`
- SMTP or SendGrid credentials
- Twilio credentials
- `SERPAPI_KEY` for keyword search discovery
