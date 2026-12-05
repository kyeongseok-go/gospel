#!/usr/bin/env bash
# 로컬 Supabase 를 리셋하고 역할별 권한·쓰기 경로 테스트를 돌린다(로컬 전용 — 운영에 리셋 금지).
set -euo pipefail
cd "$(dirname "$0")/.."
if [ "${SKIP_RESET:-0}" != "1" ]; then pnpm exec supabase db reset >/dev/null; fi
eval "$(pnpm exec supabase status -o env 2>/dev/null | grep -E '^(API_URL|ANON_KEY)=')"
export SUPABASE_URL="$API_URL" SUPABASE_ANON_KEY="$ANON_KEY"
pnpm exec vitest run --config vitest.db.config.ts "$@"
