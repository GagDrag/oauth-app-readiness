#!/usr/bin/env bash
# Run before every push: fails if a tracked or staged file looks like it holds a credential.
# --history: scan every commit instead (run before the repo goes public).
# shortcut: regex list only, swap for gitleaks if the repo outlives the take-home.
set -u
cd "$(git rev-parse --show-toplevel)"
if git ls-files --error-unmatch .dev.vars .env >/dev/null 2>&1; then echo "FAIL: .dev.vars or .env is tracked"; exit 1; fi
pat='sk-ant-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|xox[baprs]-[A-Za-z0-9-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|GOCSPX-[A-Za-z0-9_-]{20,}|ak_[A-Za-z0-9]{20,}'
if [ "${1:-}" = "--history" ]; then
  if git log --all --name-only --format= | grep -qxE '\.dev\.vars|\.env'; then echo "FAIL: .dev.vars or .env was committed at some point"; exit 1; fi
  if git grep -nIE "$pat" $(git rev-list --all) -- . ':!scripts/secret-scan.sh'; then echo "FAIL: possible secret in history above"; exit 1; fi
  echo "secret scan (history): clean ($(git rev-list --all | wc -l) commits)"; exit 0
fi
if git grep -nIE "$pat" -- . ':!scripts/secret-scan.sh'; then echo "FAIL: possible secret above"; exit 1; fi
echo "secret scan: clean ($(git ls-files | wc -l) tracked files)"
