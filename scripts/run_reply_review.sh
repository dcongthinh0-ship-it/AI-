#!/usr/bin/env bash
set -euo pipefail

./.venv/bin/python automation/reply_tracker.py \
  --replies-file automation/sample_replies.csv \
  --send-report automation/output/send_report_verify-initial.csv \
  --output automation/output/reply_review.csv \
  --followup-output automation/output/reply_followup_queue.csv
