#!/bin/bash
set -e

# Install any new dependencies brought in by the merged task
npm install --no-audit --no-fund

# Push any database schema changes (no-op when schema is unchanged)
if grep -q '"db:push"' package.json; then
  npm run db:push -- --force || npm run db:push
fi
