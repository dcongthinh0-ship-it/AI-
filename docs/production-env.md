# Production Environment Variables

## Web And Storage

- `NEXT_PUBLIC_SITE_URL`: public base URL for metadata and sitemap generation
- `NEXT_PUBLIC_BOOKING_URL`: optional future scheduling link; the current public landing page routes users into the beta waitlist instead
- `WAITLIST_STORAGE_DRIVER`: `postgres` in production, `sqlite` for local fallback
- `DATABASE_URL`: PostgreSQL connection string used when `WAITLIST_STORAGE_DRIVER=postgres`
- `DATABASE_SSL_MODE`: `require` on Railway, `disable` for local Postgres smoke tests
- `WAITLIST_DB_PATH`: local SQLite path when using `sqlite`

## Internal Access

- `ADMIN_USERNAME`: username for `/internal` and `/api/internal/*`
- `ADMIN_PASSWORD`: password for `/internal` and `/api/internal/*`

## Outreach

- `SEND_ENABLED`: must be `true` before any real email or SMS send occurs
- `OUTREACH_DEFAULT_PROVIDER`: `auto`, `smtp`, or `sendgrid`
- `OUTREACH_SENDER_NAME`
- `OUTREACH_SENDER_EMAIL`
- `OUTREACH_BOOKING_LINK`

## Email

- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_USER`
- `SMTP_PASS`
- `SMTP_FROM_EMAIL`
- `SENDGRID_API_KEY`
- `SENDGRID_FROM_EMAIL`

## SMS

- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_FROM_NUMBER`

## Prospecting

- `SERPAPI_KEY`
- `DEFAULT_LEAD_NICHE`
- `DEFAULT_LEAD_LOCATION`
- `DEFAULT_LEAD_REGION`
- `DEFAULT_LEAD_KEYWORDS`
