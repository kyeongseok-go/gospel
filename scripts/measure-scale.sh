#!/usr/bin/env bash
# 로컬 전용: 규모 시드가 들어간 DB 에서 쿼리 시간을 잰다(supabase/seed-scale.sql 먼저).
set -euo pipefail
cd "$(dirname "$0")/.."
eval "$(pnpm exec supabase status -o env 2>/dev/null | grep -E '^(API_URL|ANON_KEY)=')"
SUPABASE_URL="$API_URL" SUPABASE_ANON_KEY="$ANON_KEY" node --experimental-strip-types --no-warnings tests/db/measure-scale.ts
