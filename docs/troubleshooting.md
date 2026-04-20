# Troubleshooting

## Web app does not start

- Confirm `node -v` is at least `24`
- Reinstall dependencies with `npm install`
- Run `npm run typecheck` to surface build-time issues

## Waitlist form fails

- Check `WAITLIST_STORAGE_DRIVER`
- If using PostgreSQL, confirm `DATABASE_URL` is valid
- If using SQLite, confirm the process can write to the `data/` directory
- Inspect `/api/health` for the current application state

## Internal page returns 401 or 503

- `401` means the browser did not send valid Basic Auth credentials
- `503` means `ADMIN_USERNAME` or `ADMIN_PASSWORD` is missing
- Test with `curl -u <user>:<pass> http://localhost:3000/internal`

## Python scripts fail

- Confirm `.venv` exists and `./.venv/bin/pip install -r requirements.txt` has completed
- Check `automation/logs/` for the latest stack trace
- Leave `SEND_ENABLED=false` during testing so preview generation still works without credentials
- On older macOS Python builds, `urllib3` may warn about LibreSSL. The scripts can still run, but upgrading the local Python runtime is cleaner long term.
- If the internal reply review section is empty, check whether `automation/output/reply_review.csv` exists.

## Docker build fails

- Rebuild without cache: `docker build --no-cache -t relayops .`
- Confirm the host can reach package registries during build
- If you later add external native dependencies, verify ARM64 support before deploying
