# Troubleshooting

## Web app does not start

- Confirm `node -v` is at least `24`
- Reinstall dependencies with `npm install`
- Run `npm run typecheck` to surface build-time issues

## Waitlist form fails

- Check `WAITLIST_DB_PATH` if you changed the default
- Confirm the process can write to the `data/` directory
- Inspect `/api/health` for the current application state

## Python scripts fail

- Confirm `.venv` exists and `./.venv/bin/pip install -r requirements.txt` has completed
- Check `automation/logs/` for the latest stack trace
- Leave `SEND_ENABLED=false` during testing so preview generation still works without credentials

## Docker build fails

- Rebuild without cache: `docker build --no-cache -t relayops .`
- Confirm the host can reach package registries during build
- If you later add external native dependencies, verify ARM64 support before deploying
