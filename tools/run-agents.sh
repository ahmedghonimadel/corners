#!/usr/bin/env bash
# Runs the ten agent briefs with Antigravity (hydrogen), two at a time.
# Each agy process uses about 1 GB of disk while it runs, so pairs keep C: safe.
# Usage: tools/run-agents.sh [pairs...]  e.g. tools/run-agents.sh 2,6 1,3
ROOT="C:\\Users\\dell\\Downloads\\shaghafhome\\clone"
cd "$(dirname "$0")/.." || exit 1
LOGS=.claude/agent-logs
MIN_FREE_MB=2500

free_mb() { df -m /c | awk 'NR==2 {print $4}'; }

run_agent() {
  local n=$1 prompt="$LOGS/A$1.prompt.md"
  [ -f "$prompt" ] || prompt="docs/agents/A$1.md"
  powershell -NoProfile -ExecutionPolicy Bypass -File "C:/Users/dell/.claude/scripts/agy-delegate.ps1" \
    -Model hydrogen -WorkDir "$ROOT" -PromptFile "$prompt" > "$LOGS/A$n.log" 2>&1
  echo "A$n exit=$? at $(date +%H:%M)"
}

pairs=("$@")
[ ${#pairs[@]} -eq 0 ] && pairs=(2,6 1,3 9,4 5,7 8,10)

for pair in "${pairs[@]}"; do
  if [ "$(free_mb)" -lt "$MIN_FREE_MB" ]; then
    echo "STOP before $pair: only $(free_mb) MB free on C:"
    exit 2
  fi
  echo "start $pair (free $(free_mb) MB)"
  for n in ${pair//,/ }; do run_agent "$n" & done
  wait
done
echo "all done (free $(free_mb) MB)"
