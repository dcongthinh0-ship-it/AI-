#!/usr/bin/env bash
set -euo pipefail

rm -f automation/output/growth-prospects.csv automation/output/send_report_growth-dry-run.csv
./.venv/bin/python automation/leads_collector.py --source-file automation/sample_public_urls.csv --output automation/output/growth-prospects.csv --existing-file automation/output/growth-existing.csv --min-score 40
./.venv/bin/python automation/outreach_sender.py --leads-file automation/output/growth-prospects.csv --template-file sales_scripts/ai-automation-email-short.md --channel email --stage initial --campaign-id growth-dry-run --limit 5
