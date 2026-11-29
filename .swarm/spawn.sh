#!/bin/sh
# usage: spawn.sh <worker-id> [agy|codex]
id="$1"; kind="${2:-agy}"; dir="$(cd "$(dirname "$0")/.." && pwd)"
prompt="You are swarm worker '$id'. Read .swarm/BRIEF.md, DESIGN.md, and .swarm/tasks/$id.md, then complete your task. When completely finished, write .swarm/status/$id.md as the brief describes."
if [ "$kind" = codex ]; then
  cmd="codex -s workspace-write -a on-request ${CODEX_MODEL:+-m $CODEX_MODEL} \"\$P\""
else
  cmd="agy --model gemini-4-hydrogen-high --mode auto -i \"\$P\""
fi
rex window new "$id" -c "$dir" --focus=false --json -- env P="$prompt" sh -c "$cmd" | jq -r '.block_ids[0]'
