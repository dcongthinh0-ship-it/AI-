#!/usr/bin/env bash
set -euo pipefail

if [[ -z "${GITHUB_REPO_URL:-}" ]]; then
  echo "GITHUB_REPO_URL is required."
  exit 1
fi

git branch -M main

if ! git remote get-url origin >/dev/null 2>&1; then
  git remote add origin "$GITHUB_REPO_URL"
else
  git remote set-url origin "$GITHUB_REPO_URL"
fi

git push -u origin main
