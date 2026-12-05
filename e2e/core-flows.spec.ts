import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// 핵심 흐름 2개를 폰 크기(390x844)에서 돈다. 로컬 Supabase 시드에 기댄다(pnpm e2e 가 리셋한다).
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

const EVENT = '00000000-0000-0000-0000-0000000000e1'

async function claim(page: Page, token: string) {
  await page.goto(`/#/i/${token}`)
  await page.getByLabel('관리자에게 따로 받은 4자리 PIN').fill('1234')
  await page.getByRole('button', { name: '들어가기' }).click()
  await expect(page).toHaveURL(/#\/$/)
}

async function expectNoAxeViolations(page: Page) {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([])
}

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(0)
}

test('leader taps attendance and submits, clerk sees it', async ({ page, browser }) => {
  await claim(page, 'dev-leader')
  await page.getByRole('link', { name: /구역 출석 체크/ }).click()
  const rows = page.getByRole('button', { name: /출석$/ })
  await expect(rows.first()).toBeVisible()
  const count = Math.min(await rows.count(), 10)
  for (let i = 0; i < count; i++) await rows.nth(i).click()
  await page.getByRole('button', { name: '제출', exact: true }).click()
  await expect(page.getByText(/제출됨/)).toBeVisible()
  await expectNoHorizontalOverflow(page)
  await expectNoAxeViolations(page)

  const clerkContext = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const clerk = await clerkContext.newPage()
  await claim(clerk, 'dev-clerk')
  await clerk.getByRole('link', { name: /교구 제출 현황/ }).click()
  const table = clerk.getByRole('table', { name: '구역별 제출 현황' })
  await expect(table).toBeVisible()
  await expect(table.getByRole('row', { name: /1구역/ }).getByText('제출', { exact: true })).toBeVisible()
  await expectNoAxeViolations(clerk)
  await clerkContext.close()
})

test('member registers without login, cancels, admin summary follows', async ({ page, browser }) => {
  await page.goto(`/#/e/${EVENT}`)
  await page.getByLabel('교구').selectOption({ label: '소망' })
  await page.getByLabel('이름').fill('명단밖손님')
  await page.getByText('교회 버스').first().click()
  await page.getByText('1호차 노선').click()
  await page.getByLabel(/동의/).check()
  await expectNoAxeViolations(page)
  await page.getByRole('button', { name: '신청', exact: true }).click()
  await expect(page.getByRole('heading', { name: '신청 완료' })).toBeVisible()
  await expectNoHorizontalOverflow(page)

  const adminContext = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const admin = await adminContext.newPage()
  await admin.goto(`/#/s/${EVENT}`)
  const board = admin.getByRole('table', { name: '교구별 신청 현황' })
  await expect(board.getByRole('row', { name: /소망/ })).toContainText('1')

  const editLink = await page.getByText(/#\/r\//).first().textContent()
  const token = editLink?.match(/#\/r\/([a-f0-9]+)/)?.[1]
  expect(token).toBeTruthy()
  await page.goto(`/#/r/${token}`)
  page.once('dialog', (d) => void d.accept())
  await page.getByRole('button', { name: '신청 취소' }).click()
  await expect(board.getByRole('row', { name: /소망/ })).toContainText('0', { timeout: 20_000 })
  await adminContext.close()
})
