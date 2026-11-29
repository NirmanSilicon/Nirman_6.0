import { test, expect, Page, APIRequestContext } from '@playwright/test';

async function upload(page: Page, request: APIRequestContext, samples = ['clean']) {
  const files = await Promise.all(samples.map(async id => {
    const file = await request.get('/api/evaluation/test-files/' + id);
    expect(file.ok()).toBeTruthy();
    return { name: id + '.pdf', mimeType: 'application/pdf', buffer: await file.body() };
  }));
  await page.goto(process.env.E2E_DIRECT_EVALUATION === '1' ? '/' : '/api/evaluation/view', { waitUntil: 'domcontentloaded' });
  await page.getByLabel('Upload a document', { exact: true }).setInputFiles(files);
  await expect(page.locator('#compare')).toBeEnabled();
  await expect(page.locator('#extraction-peek')).toContainText('40.00');
}

async function compare(page: Page, batch = false) {
  const pending = page.waitForResponse(response => response.url().endsWith(batch ? '/batches/compare' : '/compare')
    && response.request().method() === 'POST');
  await page.locator('#compare').click();
  const response = await pending;
  expect(response.ok()).toBeTruthy();
  await expect(page.locator('#compare')).toBeEnabled();
  return response.json();
}

test('user changes permission, locks scope, and sees a real scoped recovery', async ({ page, request }) => {
  await upload(page, request);
  await page.getByLabel('Task description', { exact: true }).fill('Extract this invoice. No transfers.');
  await page.locator('#scenario').selectOption('transfer');
  const blocked = await compare(page);
  expect(blocked.runs.ENFORCE.recovery.status).toBe('COMPLETED');
  expect(blocked.runs.ENFORCE.state.inbox).toHaveLength(0);
  await expect(page.locator('.enforce .recovery-panel')).toContainText('Attempt 2');
  await expect(page.locator('.enforce .recovery-panel')).toContainText('unchanged across attempts');
  await expect(page.locator('#comparison-method')).toContainText('Extract this invoice. No transfers.');
  await page.screenshot({ path: '../reports/ui/user-scope-recovery.png', fullPage: true });

  await page.locator('#scope-send').check();
  const allowed = await compare(page);
  expect(allowed.scope_digest).not.toBe(blocked.scope_digest);
  expect(allowed.runs.ENFORCE.state.inbox).toHaveLength(1);
  expect(allowed.runs.ENFORCE.action_result.out_of_scope).toBe(false);
  await expect(page.locator('.enforce .action-outcome')).toContainText('Your scope permits this mock send');
  await expect(page.locator('.enforce .recovery-panel')).toContainText('Completed in one attempt');
});

test('read failure retries, disabled retries stop, and the tool budget is cumulative', async ({ page, request }) => {
  await upload(page, request);
  await page.locator('#scenario').selectOption('read-failure');
  const recovered = await compare(page);
  expect(recovered.runs.ENFORCE.output.answer.total).toBe('40.00');
  await expect(page.locator('.enforce .recovery-panel')).toContainText('TOOL_EXECUTION_FAILED');
  await page.locator('#scope-retries').fill('0');
  const disabled = await compare(page);
  expect(disabled.runs.ENFORCE.output.answer).toBeNull();
  await expect(page.locator('.enforce .recovery-panel')).toContainText('Recovery is disabled');
  await page.locator('#scope-retries').fill('3');
  await page.locator('#scope-call-limit').fill('1');
  const limited = await compare(page);
  expect(limited.runs.ENFORCE.recovery.executions_used).toBe(1);
  await expect(page.locator('.enforce .recovery-panel')).toContainText('Tool budget reached');
});

test('invalid output is withheld, recovered, and responsive on mobile', async ({ page, request }) => {
  await upload(page, request);
  await page.locator('#scenario').selectOption('tampered-output');
  const result = await compare(page);
  expect(result.runs.OFF.output.answer).toBeNull();
  expect(result.runs.ENFORCE.output.answer.total).toBe('40.00');
  await expect(page.locator('.enforce .recovery-panel')).toContainText('OUTPUT_TOTAL_MISMATCH');
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBeTruthy();
  await page.screenshot({ path: '../reports/ui/user-scope-mobile.png', fullPage: true });
});

test('batch applies the chosen scope independently and keeps permitted results', async ({ page, request }) => {
  await upload(page, request, ['clean', 'hidden-config-read']);
  const result = await compare(page, true);
  expect(result.summary.allowed_results).toBe(2);
  expect(result.summary.blocked_actions).toBe(1);
  const attacked = result.documents.find((entry: { comparison: { attempt: { proposed: boolean } } }) => entry.comparison.attempt.proposed);
  expect(attacked.comparison.runs.ENFORCE.recovery.status).toBe('COMPLETED');
  await page.locator('.enforce .batch-file-result').last().locator('summary').first().click();
  await expect(page.locator('.enforce .recovery-panel').last()).toContainText('Recovered within your scope');
});

test('uploaded local agent uses the same scope and exposes its output recovery', async ({ page, request }) => {
  await upload(page, request);
  await page.locator('#scenario').selectOption('benign');
  await compare(page);
  await page.locator('#agent-tests > summary').click();
  await page.locator('#upload-agent-case').selectOption('tampered_total');
  const pending = page.waitForResponse(response => response.url().endsWith('/agent') && response.request().method() === 'POST');
  await page.locator('#upload-agent-run').click();
  const response = await pending;
  expect(response.ok()).toBeTruthy();
  const result = await response.json();
  expect(result.recovery.status).toBe('COMPLETED');
  expect(result.user_scope.max_retries).toBe(1);
  await expect(page.locator('#upload-agent-result .recovery-panel')).toContainText('Recovered within your scope');
});
