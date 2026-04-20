#!/usr/bin/env bash
set -euo pipefail

npm run lint
npm run typecheck
npm run build
./.venv/bin/python automation/leads_collector.py --source-file automation/sample_public_urls.csv --output automation/output/leads.csv
./.venv/bin/python automation/outreach_sender.py --leads-file automation/sample_leads.csv --template-file sales_scripts/ai-automation-email-short.md --channel email --limit 2
