import { expect, test, type Page } from '@playwright/test'

// 게이트 5P: 어떤 화면도 명단 전체를 한 번에 내려받지 않는다. 기본 시드(341명)보다 훨씬 작은 200행을 넘는 응답이 없어야 한다.
const MAX_ROWS = 200
const EVENT = '00000000-0000-0000-0000-0000000000e1'

async function claim(page: Page, token: string) {
  await page.goto(`/#/i/${token}`)
  await page.getByLabel('관리자에게 따로 받은 4자리 PIN').fill('1234')
  await page.getByRole('button', { name: '들어가기' }).click()
  await expect(page).toHaveURL(/#\/$/)
}

test('no response carries the whole roster', async ({ page }) => {
  const sizes: { url: string; rows: number }[] = []
  page.on('response', async (res) => {
    if (!res.url().includes('/rest/v1/')) return
    try {
      const body: unknown = await res.json()
      if (Array.isArray(body)) sizes.push({ url: res.url().split('/rest/v1/')[1], rows: body.length })
    } catch {
      // JSON 이 아닌 응답은 건너뛴다
    }
  })
  await claim(page, 'dev-admin')
  await page.getByRole('link', { name: /관리자 화면/ }).click()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  const unit = new URL(page.url().replace('#/', '')).searchParams.get('unit')
  for (const path of ['/admin/people', '/admin/attendance', `/admin/events/${EVENT}`, '/admin/import']) {
    await page.goto(`/#${path}${path.includes('?') ? '&' : '?'}unit=${unit}`)
    await page.waitForLoadState('networkidle')
  }
  const lookup = page.waitForResponse((r) => r.url().includes('rpc/core_existing_names'))
  await page.locator('input[type=file]').setInputFiles({
    name: 'fake.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('﻿이름,구분\n동명가람,실원\n새로온사람,실원\n', 'utf8'),
  })
  const lookupBody: unknown = await (await lookup).json()
  expect(Array.isArray(lookupBody) && lookupBody.length).toBe(2)
  await page.waitForLoadState('networkidle')
  expect(sizes.some((s) => s.url.startsWith('rpc/core_existing_names'))).toBe(true)
  const tooBig = sizes.filter((s) => s.rows > MAX_ROWS)
  expect(tooBig).toEqual([])
})
