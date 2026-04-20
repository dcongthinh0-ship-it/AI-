#!/usr/bin/env bash
set -euo pipefail

npm run lint
npm run typecheck
npm run build
rm -f automation/output/verify-prospects.csv automation/output/send_report_verify-initial.csv automation/output/send_report_verify-followup.csv
./.venv/bin/python automation/leads_collector.py --source-file automation/sample_public_urls.csv --output automation/output/verify-prospects.csv --existing-file automation/output/verify-existing.csv --min-score 40
./.venv/bin/python automation/outreach_sender.py --leads-file automation/output/verify-prospects.csv --template-file sales_scripts/ai-automation-email-short.md --channel email --stage initial --campaign-id verify-initial --limit 5
./.venv/bin/python automation/outreach_sender.py --leads-file automation/output/verify-prospects.csv --template-file sales_scripts/ai-automation-email-followup.md --channel email --stage followup --campaign-id verify-followup --limit 5
./.venv/bin/python automation/reply_tracker.py --replies-file automation/sample_replies.csv --send-report automation/output/send_report_verify-initial.csv --output automation/output/reply_review.csv --followup-output automation/output/reply_followup_queue.csv
