#!/usr/bin/env bash
# Run any command and keep its full output. If it fails, save a shareable failure report.
#
#   scripts/run-logged.sh npx expo run:ios --device --configuration Release
#
# The command runs in a real terminal session, so prompts (like "pick a device") still work.
# On failure this writes build-logs/failure-<time>.txt, copies it to the clipboard (macOS),
# and prints where it is. Paste it to whoever is helping you. Nothing is uploaded.
set -u
if [ $# -eq 0 ]; then
  echo "usage: scripts/run-logged.sh <command> [args...]" >&2
  exit 2
fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIR="$ROOT/build-logs"
mkdir -p "$DIR"
STAMP="$(date +%Y%m%d-%H%M%S)"
RAW="$DIR/run-$STAMP.raw"
CODE_FILE="$DIR/last-exit-code" # overwritten on every run, so nothing needs deleting
REPORT="$DIR/failure-$STAMP.txt"
TAIL_LINES="${TAIL_LINES:-300}"

# Run the command inside a pty so interactive prompts keep working, and record the exit code ourselves
# (the BSD and Linux versions of `script` report it differently).
echo 1 > "$CODE_FILE" # if the command never starts, this counts as a failure
INNER='"$@"; echo $? > "$CODE_FILE"'
export CODE_FILE
if [ "$(uname)" = "Darwin" ]; then
  script -q "$RAW" bash -c "$INNER" _ "$@"
else
  script -q -c "bash -c '$INNER' _ $(printf '%q ' "$@")" "$RAW" >/dev/null
fi

CODE=1
[ -f "$CODE_FILE" ] && CODE="$(cat "$CODE_FILE")"

if [ "$CODE" = "0" ]; then
  echo
  echo "OK: command finished successfully. Full log: $RAW"
  exit 0
fi

# Cleaning (colour codes, secrets, home folder) lives in clean-log.pl so it can be tested on its own.
clean() { perl -p "$ROOT/scripts/clean-log.pl" "$1"; }

ver() { "$@" 2>/dev/null | head -n 1; }
{
  echo "FUBAR build failure report"
  echo "Time:      $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "Command:   $*"
  echo "Exit code: $CODE"
  echo "System:    $(uname -srm)"
  [ "$(uname)" = "Darwin" ] && echo "macOS:     $(ver sw_vers -productVersion)"
  [ "$(uname)" = "Darwin" ] && echo "Xcode:     $(ver xcodebuild -version | tr '\n' ' ')"
  echo "Node:      $(ver node -v)   npm: $(ver npm -v)"
  echo "CocoaPods: $(ver pod --version)"
  echo "Expo:      $(cd "$ROOT" && node -p "require('./package.json').dependencies.expo" 2>/dev/null)"
  echo "Git:       $(cd "$ROOT" && git rev-parse --short HEAD 2>/dev/null) $(cd "$ROOT" && git status --porcelain 2>/dev/null | wc -l | tr -d ' ') changed files"
  echo
  echo "----- last $TAIL_LINES lines of output -----"
  clean "$RAW" | tail -n "$TAIL_LINES"
} > "$REPORT"

echo
echo "FAILED (exit code $CODE)."
echo "Failure report saved to: $REPORT"
echo "Full raw log:            $RAW"
if command -v pbcopy >/dev/null 2>&1; then
  pbcopy < "$REPORT"
  echo "The report is copied to your clipboard. Paste it into your message."
  command -v open >/dev/null 2>&1 && open -R "$REPORT" 2>/dev/null
fi
echo "Skim it before sharing. It hides your home folder and common tokens, but check anyway."
exit "$CODE"
