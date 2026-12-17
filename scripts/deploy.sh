#!/usr/bin/env bash
# Deploys the latest `main` on the Lightsail server. Runs ON the server as the app
# user (portfolioapp), either by hand or from .github/workflows/deploy.yml:
#
#   ssh portfolioapp@<host> 'bash -l -s' < scripts/deploy.sh
#
# It keeps a copy of the working build and rolls back (build AND source) if the
# new build fails, so a bad push never leaves the live site without a build.
set -euo pipefail
cd /var/www/portfolio

OLD=$(git rev-parse HEAD)
echo "== current: $(git rev-parse --short HEAD)"

echo "== pull"
git fetch origin main
git pull --ff-only origin main
NEW=$(git rev-parse HEAD)
echo "== now: $(git rev-parse --short HEAD)"

if git diff --name-only "$OLD" "$NEW" | grep -qE '^package(-lock)?\.json$'; then
  echo "== package files changed: npm ci"
  npm ci
else
  echo "== package files unchanged: skipping npm ci"
fi

echo "== backup current build"
rm -rf .next.bak
cp -a .next .next.bak

echo "== build"
if ! npm run build; then
  echo "BUILD FAILED - restoring previous build"
  rm -rf .next
  mv .next.bak .next
  git reset --hard "$OLD"
  exit 1
fi

echo "== restart"
pm2 restart kruti-portfolio --update-env
sleep 4
pm2 list | grep kruti-portfolio

echo "== local check"
for path in / /simple /immersive; do
  code=$(curl -s -o /dev/null -w "%{http_code}" "http://127.0.0.1:3000$path")
  echo "localhost:3000$path -> $code"
  if [ "$code" != "200" ]; then
    echo "HEALTH CHECK FAILED on $path"
    exit 1
  fi
done
