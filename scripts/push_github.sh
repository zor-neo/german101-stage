#!/usr/bin/env bash
set -euo pipefail

REPO_URL="https://github.com/zor-neo/german101.git"
BRANCH="main"

if ! command -v git >/dev/null 2>&1; then
  echo "Error: git is not installed." >&2
  exit 1
fi

if [ ! -d ".git" ]; then
  git init -b "$BRANCH"
fi

if git remote get-url origin >/dev/null 2>&1; then
  git remote set-url origin "$REPO_URL"
else
  git remote add origin "$REPO_URL"
fi

echo "Fetching $REPO_URL ($BRANCH)..."
git fetch origin "$BRANCH"

if ! git rev-parse --verify HEAD >/dev/null 2>&1; then
  git reset --mixed "origin/$BRANCH"
fi

current_branch="$(git rev-parse --abbrev-ref HEAD)"
if [ "$current_branch" != "$BRANCH" ]; then
  git branch -M "$BRANCH"
fi

echo "Repository status:"
git status -sb

if ! git diff --cached --quiet || ! git diff --quiet || [ -n "$(git ls-files --others --exclude-standard)" ]; then
  git add -A
  if ! git diff --cached --quiet; then
    echo "Staging complete. Commit message can be provided via COMMIT_MSG env var."
    git commit -m "${COMMIT_MSG:-German-only word lookup, Unicode/Burmese blank-area notes & bookmark pins}"
  fi
fi

echo "Pushing $BRANCH to $REPO_URL..."
if git push -u origin "$BRANCH"; then
  echo "Successfully pushed to $REPO_URL ($BRANCH)."
else
  cat >&2 <<'EOF'

Push requires GitHub authentication in this shell.
Run one of the following from your authenticated terminal:
  1) gh auth login && bash scripts/push_github.sh
  2) git push -u origin main   (enter your GitHub username & Personal Access Token)
EOF
  exit 1
fi
