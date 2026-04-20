# RelayOps Runbook

## Recommended operating rhythm

### Daily

1. Review new waitlist submissions from the site
2. Run lead collection for one niche and geography
3. Clean or annotate leads before any outreach
4. Generate outreach previews
5. Human-review the copy and recipients

### Weekly

1. Review which service angle converted better: AI automation or video automation
2. Update landing page messaging from real objections
3. Refresh scripts and template hooks using live responses

## Suggested workflow order

1. Collect leads
2. Clean leads
3. Generate outreach previews
4. Human review
5. Enable sending only for the approved batch
6. Record outcomes and iterate

## Commands

```bash
npm run dev
npm run build
./.venv/bin/python automation/leads_collector.py --source-file automation/sample_public_urls.csv --output automation/output/leads.csv
./.venv/bin/python automation/outreach_sender.py --leads-file automation/output/leads.csv --template-file sales_scripts/ai-automation-email-short.md --channel email
```

## Suggested cron schedule

```cron
0 9 * * 1-5 cd /Users/alan/ai思想技能大爆炸 && ./.venv/bin/python automation/leads_collector.py --keyword "ai automation agency" --location "Singapore" --output automation/output/leads.csv >> automation/logs/cron.log 2>&1
0 10 * * 1-5 cd /Users/alan/ai思想技能大爆炸 && ./.venv/bin/python automation/outreach_sender.py --leads-file automation/output/leads.csv --template-file sales_scripts/ai-automation-email-short.md --channel email >> automation/logs/cron.log 2>&1
```

Keep `SEND_ENABLED=false` for scheduled preview jobs until you are ready for live sending and have reviewed the batch manually.
