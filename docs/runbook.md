# RelayOps Runbook

## 1. Deploy It

Railway is the primary deployment target.

1. Push the repository to GitHub
2. Create a Railway project from the repo
3. Add a Railway PostgreSQL service
4. Set:
   - `WAITLIST_STORAGE_DRIVER=postgres`
   - `DATABASE_SSL_MODE=require`
   - `NEXT_PUBLIC_SITE_URL`
   - `NEXT_PUBLIC_BOOKING_URL`
   - `ADMIN_USERNAME`
   - `ADMIN_PASSWORD`
5. Deploy and verify:
   - `/api/health`
   - homepage booking CTA
   - waitlist submission
   - `/internal`

## 2. Collect Leads

Use the prospecting script with a niche, region, and keywords:

```bash
./.venv/bin/python automation/leads_collector.py \
  --source-file automation/sample_public_urls.csv \
  --output automation/output/prospects.csv \
  --niche "ai automation" \
  --region "Singapore" \
  --keywords "ai automation,lead routing,workflow automation" \
  --min-score 40
```

If you have SerpAPI configured, you can also seed discovery with:

```bash
./.venv/bin/python automation/leads_collector.py \
  --keyword "ai automation agency" \
  --location "Singapore" \
  --output automation/output/prospects.csv
```

## 3. Review Leads

Open `automation/output/prospects.csv` and review:

- `lead_score`
- `lead_tier`
- `tags`
- `score_reason`
- `status`
- `notes`

The fastest workflow is:

1. keep `priority_review` and `review`
2. remove obvious poor fits
3. update `status` to `approved` for records you actually want to contact

## 4. Send Outreach

Dry-run first:

```bash
./.venv/bin/python automation/outreach_sender.py \
  --leads-file automation/output/prospects.csv \
  --template-file sales_scripts/ai-automation-email-short.md \
  --channel email \
  --stage initial \
  --campaign-id weekday-initial
```

That creates previews and a send report without sending anything.

Real send:

```bash
SEND_ENABLED=true ./.venv/bin/python automation/outreach_sender.py \
  --leads-file automation/output/prospects.csv \
  --template-file sales_scripts/ai-automation-email-short.md \
  --channel email \
  --stage initial \
  --campaign-id weekday-initial
```

Follow-up pass:

```bash
./.venv/bin/python automation/outreach_sender.py \
  --leads-file automation/output/prospects.csv \
  --template-file sales_scripts/ai-automation-email-followup.md \
  --channel email \
  --stage followup \
  --campaign-id weekday-followup
```

## 5. Monitor Replies

Run the reply review script after exporting or compiling reply data:

```bash
./.venv/bin/python automation/reply_tracker.py \
  --replies-file automation/sample_replies.csv \
  --send-report automation/output/send_report_weekday-initial.csv \
  --output automation/output/reply_review.csv \
  --followup-output automation/output/reply_followup_queue.csv
```

Operator workflow:

1. export replies from your inbox or paste them into a CSV with the same columns as `automation/sample_replies.csv`
2. run `reply_tracker.py`
3. open `/internal`
4. review the reply review section and export the CSV if needed
5. action anything marked `positive`, `out_of_office`, or `manual_review`

## 6. Book Calls

The site booking CTA uses `NEXT_PUBLIC_BOOKING_URL`.

Operator workflow:

1. set the real Calendly or Cal.com link in production
2. include the same scheduling link in outreach templates through `OUTREACH_BOOKING_LINK`
3. when a prospect replies positively, send the booking link or point them to the homepage CTA

## Daily Rhythm

1. Review new waitlist requests in `/internal`
2. Export the CSV if you want to hand it off
3. Run one prospecting batch
4. Review and approve leads
5. Generate outreach previews
6. Send only the approved batch
7. Run reply review and schedule follow-ups

## Suggested Cron Jobs

Keep `SEND_ENABLED=false` for automated preview jobs.

```cron
0 9 * * 1-5 cd /Users/alan/ai思想技能大爆炸 && ./.venv/bin/python automation/leads_collector.py --keyword "ai automation agency" --location "Singapore" --output automation/output/prospects.csv >> automation/logs/cron.log 2>&1
0 10 * * 1-5 cd /Users/alan/ai思想技能大爆炸 && ./.venv/bin/python automation/outreach_sender.py --leads-file automation/output/prospects.csv --template-file sales_scripts/ai-automation-email-short.md --channel email --stage initial --campaign-id cron-preview >> automation/logs/cron.log 2>&1
```
