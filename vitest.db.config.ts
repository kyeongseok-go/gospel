import { defineConfig } from 'vitest/config'

// DB 통합 테스트: 로컬 Supabase 에 실제로 붙는다. scripts/test-db.sh 로 실행한다.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/db/**/*.test.ts'],
    fileParallelism: false,
    testTimeout: 20_000,
  },
})
