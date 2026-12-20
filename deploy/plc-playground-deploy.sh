#!/usr/bin/env bash
# Deploys PLC playground on the server. Installed as /usr/local/bin/plc-playground-deploy.
#
#   plc-playground-deploy frontend   pull, build, publish the Angular app (nginx serves it)
#   plc-playground-deploy backend    pull, rebuild and restart the API container
#
# GitHub Actions runs it over SSH with a key that may run only this script
# (command="..." in root's authorized_keys); the part is then taken from
# SSH_ORIGINAL_COMMAND. Only "frontend" and "backend" are accepted.
set -euo pipefail

ROOT=/home/projects/plc-playground
PART="${1:-${SSH_ORIGINAL_COMMAND:-}}"

# One deploy at a time: a second one waits for the first.
exec 9>/var/lock/plc-playground-deploy.lock
flock 9

pull_main() {
  git fetch --quiet origin main
  git checkout --quiet main
  git merge --quiet --ff-only origin/main
  echo "At $(git log --oneline -1)"
}

case "$PART" in
  frontend)
    cd "$ROOT/frontend"
    pull_main
    # shellcheck disable=SC1091
    source "$HOME/.nvm/nvm.sh" >/dev/null
    npm ci --no-audit --no-fund
    # Build next to the live folder so the site keeps working during the build.
    rm -rf dist-next
    npx ng build --output-path dist-next
    LIVE=dist/plc-playground/browser
    mkdir -p "$LIVE"
    # New hashed files first, index.html last. Old hashed files stay, so pages
    # already open in a browser can still load their lazy chunks.
    find dist-next/browser -type f ! -name index.html -exec cp -t "$LIVE" {} +
    cp dist-next/browser/index.html "$LIVE/index.html.new"
    mv "$LIVE/index.html.new" "$LIVE/index.html"
    rm -rf dist-next
    echo "Frontend published."
    ;;
  backend)
    cd "$ROOT/backend"
    pull_main
    docker compose up -d --build --wait --wait-timeout 180
    docker image prune -f >/dev/null
    curl -fsS http://127.0.0.1:3002/api/health
    echo
    echo "Backend running."
    ;;
  *)
    echo "usage: plc-playground-deploy frontend|backend" >&2
    exit 2
    ;;
esac
