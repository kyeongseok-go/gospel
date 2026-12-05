import { expect, test } from '@playwright/test'

test('admin sees whole-term accumulation in the matrix tab', async ({ page }) => {
  await page.goto('/#/i/dev-admin')
  await page.getByLabel('관리자에게 따로 받은 4자리 PIN').fill('1234')
  await page.getByRole('button', { name: '들어가기' }).click()
  await page.getByRole('link', { name: /관리자 화면/ }).click()
  await page.getByRole('link', { name: '출석 주간 표' }).click()
  await page.getByRole('tab', { name: /기간/ }).click()
  const range = page.locator('#att-matrix-range')
  await expect(range.locator('option', { hasText: '이번 임기 누적 (29대)' })).toHaveCount(1)
  await range.selectOption({ label: '이번 임기 누적 (29대)' })
  await expect(page.getByRole('alert')).toHaveCount(0)
})
