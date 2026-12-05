import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// 반응형(가로 넘침 0)과 axe(라이트·다크)를 주요 화면에서 훑는다.
const WIDTHS = [320, 375, 768, 1024, 1440]
// 폭마다 화면 8개 × 라이트·다크 axe 를 돌려 30초 기본 한도로는 병렬 실행 때 빠듯하다.
test.setTimeout(60_000)
const EVENT = '00000000-0000-0000-0000-0000000000e1'

async function claim(page: Page, token: string) {
  await page.goto(`/#/i/${token}`)
  await page.getByLabel('관리자에게 따로 받은 4자리 PIN').fill('1234')
  await page.getByRole('button', { name: '들어가기' }).click()
  await expect(page).toHaveURL(/#\/$/)
}

async function check(page: Page, label: string) {
  await page.waitForLoadState('networkidle')
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow, `${label} 가로 넘침`).toBeLessThanOrEqual(0)
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme })
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
    expect(result.violations.map((v) => `${label}/${scheme} ${v.id}`)).toEqual([])
  }
}

for (const width of WIDTHS) {
  test(`public and staff screens fit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(`/#/e/${EVENT}`)
    await expect(page.getByLabel('이름')).toBeVisible()
    await check(page, `신청 ${width}`)
    await page.goto(`/#/s/${EVENT}`)
    await expect(page.getByRole('table', { name: '교구별 신청 현황' })).toBeVisible()
    await check(page, `현황판 ${width}`)

    await claim(page, 'dev-admin')
    await page.getByRole('link', { name: /관리자 화면/ }).click()
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await check(page, `관리자 ${width}`)
    const unit = new URL(page.url().replace('#/', '')).searchParams.get('unit')
    for (const path of ['/admin/attendance', '/studio', '/admin/people', '/admin/staff']) {
      await page.goto(`/#${path}?unit=${unit}`)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await check(page, `${path} ${width}`)
    }
  })
}
