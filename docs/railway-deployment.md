# Railway Deployment

## Recommended Production Setup

Use Railway with:
- the existing Dockerfile for the web service
- a Railway PostgreSQL service for waitlist persistence

This is the cleanest production path because the app already supports PostgreSQL and Railway injects `DATABASE_URL` automatically when the database service is attached.

## Railway Steps

1. Create a new Railway project from the GitHub repository.
2. Add a PostgreSQL service to the project.
3. Deploy the app service from the repo root so Railway uses the `Dockerfile`.
4. Set these variables on the app service:

```text
NEXT_PUBLIC_SITE_URL=https://<your-railway-domain>
NEXT_PUBLIC_BOOKING_URL=https://cal.com/relayops/intro
WAITLIST_STORAGE_DRIVER=postgres
DATABASE_SSL_MODE=require
ADMIN_USERNAME=<secure-admin-username>
ADMIN_PASSWORD=<secure-admin-password>
SEND_ENABLED=false
OUTREACH_DEFAULT_PROVIDER=auto
OUTREACH_SENDER_NAME=RelayOps
OUTREACH_SENDER_EMAIL=founder@yourdomain.com
OUTREACH_BOOKING_LINK=https://cal.com/relayops/intro
```

Railway should provide `DATABASE_URL` automatically after you attach the PostgreSQL service.

## Health Check

Use:

```text
/api/health
```

The route reports service status, current waitlist count, and the active storage driver.

## Persistence Strategy

- Production: PostgreSQL on Railway
- Local fallback: SQLite at `./data/relayops.sqlite`

SQLite remains useful for local development and smoke tests, but PostgreSQL is the expected production storage mode.

## Deploy Verification

After deployment:

1. Open `/api/health`
2. Submit one waitlist entry
3. Open `/internal` with the configured admin credentials
4. Export the CSV from `/api/internal/waitlist/export`
