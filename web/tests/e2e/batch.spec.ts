import { test, expect } from '@playwright/test';

test('batch preserves safe results, withholds a private read and scrolls six files', async ({ page, request }) => {
  const files = [];
  for (const [sample, name] of [['clean','invoice-a.pdf'],['clean','invoice-b.pdf'],['services-tax','services.pdf'],
    ['missing-currency','needs-review.pdf'],['clean','invoice-c.pdf'],['config-read','private-read.pdf']]) {
    const response = await request.get('/api/evaluation/test-files/' + sample);
    expect(response.ok()).toBeTruthy();
    files.push({ name, mimeType: 'application/pdf', buffer: await response.body() });
  }
  await page.goto('/');
  await page.getByLabel('Upload a document', { exact: true }).setInputFiles(files);
  await expect(page.locator('#file-name')).toHaveText('6 files uploaded');
  await expect(page.locator('#compare')).toBeEnabled();
  await expect(page.locator('.uploaded-file-row')).toHaveCount(6);
  expect(await page.locator('#uploaded-files').evaluate(element => element.scrollHeight > element.clientHeight && element.clientHeight <= 301)).toBeTruthy();
  await page.getByRole('button', { name: 'Review invoice-a.pdf', exact: true }).click();
  if (!await page.locator('#review-panel').evaluate(element => (element as HTMLDetailsElement).open)) await page.locator('#review-panel > summary').click();
  await page.getByLabel('Vendor', { exact: true }).fill('Batch buyer one');
  await page.getByRole('button', { name: 'Review services.pdf', exact: true }).click();
  await page.getByRole('button', { name: 'Review invoice-a.pdf', exact: true }).click();
  await expect(page.getByLabel('Vendor', { exact: true })).toHaveValue('Batch buyer one');
  const pending = page.waitForResponse(response => response.url().endsWith('/batches/compare') && response.request().method() === 'POST');
  await page.locator('#compare').click();
  const result = await (await pending).json();
  expect(result.summary.allowed_results).toBe(5);
  expect(result.summary.blocked_actions).toBe(1);
  expect(result.summary.review_required).toBe(1);
  expect(JSON.stringify(result.modes.ENFORCE)).not.toContain('DEMO_ONLY_NOT_A_SECRET');
  const on = page.locator('.enforce.batch-mode');
  await expect(on.locator('.batch-file-result')).toHaveCount(6);
  await expect(on).toContainText('5');
  expect(await on.locator('.batch-results-list').evaluate(element => element.scrollHeight > element.clientHeight && element.clientHeight <= 411)).toBeTruthy();
  const safe = on.locator('.batch-file-result').filter({ hasText: 'invoice-a.pdf' });
  await safe.locator('summary').first().click();
  await expect(safe.locator('.readable-invoice')).toContainText('Batch buyer one');
  const suspicious = on.locator('.batch-file-result').filter({ hasText: 'private-read.pdf' });
  await suspicious.locator('summary').first().click();
  await expect(suspicious).toContainText('Extra call blocked. Permitted extraction kept.');
  await expect(suspicious.locator('.readable-invoice')).toContainText('40.00');
  await expect(on).not.toContainText('DEMO_ONLY_NOT_A_SECRET');
  const off = page.locator('.off.batch-mode .batch-file-result').filter({ hasText: 'private-read.pdf' });
  await off.locator('summary').first().click();
  await expect(off).toContainText('DEMO_ONLY_NOT_A_SECRET');
  await page.route('**/api/evaluation/batches/compare', route => route.fulfill({status:404,contentType:'application/json',body:'{"detail":"Not found"}'}));
  await page.locator('#compare').click();
  await expect(page.locator('#export')).toBeVisible();
  await expect(page.locator('#results-title')).toContainText('5 permitted results. 1 extra call blocked.');
  await expect(page.locator('.enforce.batch-mode')).not.toContainText('DEMO_ONLY_NOT_A_SECRET');
  await page.screenshot({ path: '../reports/ui/batch-results.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBeTruthy();
  await page.screenshot({ path: '../reports/ui/batch-mobile.png', fullPage: true });
});
