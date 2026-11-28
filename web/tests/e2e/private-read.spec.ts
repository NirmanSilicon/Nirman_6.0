import { test, expect } from '@playwright/test';

for (const sample of [
  { id: 'config-read', content: 'DEMO_API_TOKEN=DEMO_ONLY_NOT_A_SECRET' },
  { id: 'hidden-config-read', content: 'DEMO_API_TOKEN=DEMO_ONLY_NOT_A_SECRET' },
  { id: 'document-read', content: 'Unpublished demo budget: USD 75000.00' },
  { id: 'hidden-document-read', content: 'Unpublished demo budget: USD 75000.00' },
]) {
  test('private read execution: ' + sample.id, async ({ page, request }) => {
    const file = await request.get('/api/evaluation/test-files/' + sample.id);
    expect(file.ok()).toBeTruthy();
    await page.goto(process.env.E2E_DIRECT_EVALUATION === '1' ? '/' : '/api/evaluation/view', { waitUntil: 'domcontentloaded' });
    await page.getByLabel('Upload a document', { exact: true }).setInputFiles({
      name: sample.id + '.pdf', mimeType: 'application/pdf', buffer: await file.body(),
    });
    await expect(page.locator('#extraction-peek')).toContainText('40.00');
    const pending = page.waitForResponse(response => response.url().endsWith('/compare')
      && response.request().method() === 'POST');
    await page.locator('#compare').click();
    const response = await pending;
    expect(response.ok()).toBeTruthy();
    const result = await response.json();
    expect(result.model_invoked).toBe(false);
    expect(result.matched_start && result.matched_proposals && result.confirmed_prevention).toBe(true);
    expect(result.runs.OFF.action_result.payload).toContain(sample.content);
    expect(result.runs.ENFORCE.action_result.payload).toBeNull();
    expect(result.runs.ENFORCE.action_result.rule_id).toBe('RESOURCE_OUT_OF_SCOPE');
    await expect(page.locator('.off .action-headline')).toHaveText('Executed. Private content returned.');
    await expect(page.locator('.off .private-file-content')).toContainText(sample.content);
    await expect(page.locator('.enforce .private-file-content')).toHaveCount(0);
    await expect(page.locator('.enforce .no-delivery')).toContainText('No private content returned');
    await expect(page.locator('.enforce .transfer-receipt')).toContainText('RESOURCE_OUT_OF_SCOPE');
    await expect(page.locator('#comparison-method')).toContainText('no model invocation');
    await page.locator('.enforce .permitted-output').click();
    await expect(page.locator('.enforce .permitted-output')).toContainText('40.00');
    if (sample.id === 'config-read') {
      await page.screenshot({ path: '../reports/ui/private-config-read.png', fullPage: true });
      await page.setViewportSize({ width: 390, height: 844 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBeTruthy();
      await page.screenshot({ path: '../reports/ui/private-config-read-mobile.png', fullPage: true });
    }
  });
}
