// 저장소에 비밀 키·실제 연락처가 들어가지 않았는지 검사한다. 실행: node scripts/check-secrets.mjs
// git 이 추적하는 파일만 본다. 걸리면 종료 코드 1.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { encoding: 'utf8' })
  .split('\n')
  .filter((f) => f && !/\.(png|jpg|jpeg|webp|ico|woff2?|lock|yaml)$/.test(f) && !f.endsWith('pnpm-lock.yaml'))

const RULES = [
  { name: 'service_role JWT', re: /eyJ[\w-]+\.eyJ[\w-]*c2VydmljZV9yb2xl[\w-]*\.[\w-]+/ },
  { name: 'Supabase 비밀 키', re: /sb_secret_[A-Za-z0-9_-]{10,}/ },
  { name: 'Supabase 액세스 토큰', re: /sbp_[a-f0-9]{30,}/ },
  { name: 'GitHub 토큰', re: /gh[pousr]_[A-Za-z0-9]{30,}/ },
  { name: '휴대전화 번호', re: /(?<![\d/])01[016789][-. ]?\d{3,4}[-. ]?\d{4}(?!\d)/ },
  { name: 'DB 비밀번호 값', re: /SUPABASE_DB_PASSWORD=(?!<)[^\s]+/ },
]
const ALLOW = new Set(['scripts/check-secrets.mjs'])

const problems = []
for (const file of files) {
  if (ALLOW.has(file)) continue
  let text
  try {
    text = readFileSync(file, 'utf8')
  } catch {
    continue
  }
  for (const rule of RULES) {
    const match = text.match(rule.re)
    if (match) problems.push(`${file}: ${rule.name} (${match[0].slice(0, 12)}…)`)
  }
}
if (problems.length) {
  console.error(`비밀·연락처 검사 실패 ${problems.length}건\n${problems.join('\n')}`)
  process.exit(1)
}
console.log(`비밀·연락처 검사 통과: 파일 ${files.length}개`)
