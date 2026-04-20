# RelayOps Go-Live Design

## Goal
Move the RelayOps repository from a technical MVP into a production-ready operating system that can be deployed on Railway, capture and review leads internally, and run safe outbound workflows.

## Chosen Approach
- Use PostgreSQL as the primary production waitlist store while keeping SQLite as a local fallback.
- Protect internal pages and export endpoints with HTTP Basic Auth driven by environment variables.
- Keep the landing page public and simple, but add a stronger booking CTA and a scheduler-friendly section.
- Upgrade the Python workflow around the existing scripts instead of replacing them: richer lead schema, deduplication, scoring, tagging, and guarded dry-run outreach.

## Why This Path
- Railway is a better fit with PostgreSQL than with SQLite persistence because database durability is clearer and operationally simpler.
- A clean repository abstraction keeps the current route handlers intact while making local development inexpensive.
- Internal ops do not need a full admin product yet; a protected dashboard plus CSV export is enough for an operator-first workflow.

## Verification Plan
- Verify the Next.js app against PostgreSQL locally via a disposable Docker Postgres container.
- Verify protected internal routes with credentials.
- Verify waitlist export output.
- Run the upgraded lead collector and outreach dry-run end to end.
- Rebuild the production Docker image after changes.
