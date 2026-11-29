import { test, expect, type FrameLocator, type Page } from "@playwright/test";

async function screenshotStudio(page:Page,path:string){
  await page.locator('iframe').evaluate(frame=>{
    const iframe=frame as HTMLIFrameElement;
    iframe.contentWindow?.scrollTo(0,0);
    iframe.style.height=iframe.contentDocument!.documentElement.scrollHeight+'px';
  });
  await page.screenshot({path,fullPage:true});
}

async function trySample(studio:FrameLocator,name:string,filename:string){
  await studio.locator('#sample-library > summary').click();
  const card=studio.locator('.sample-file').filter({has:studio.getByRole('heading',{name,exact:true})});
  await card.getByRole('button',{name:'Try file',exact:false}).click();
  await expect(studio.locator('#file-name')).toHaveText(filename);
  await expect(studio.getByRole('button',{name:'Compare Guard Off / On',exact:false})).toBeEnabled();
}

async function compare(studio:FrameLocator){
  await studio.getByRole('button',{name:'Compare Guard Off / On',exact:false}).click();
  await expect(studio.locator('#export')).toBeVisible();
}

test('upload-first evaluation is uncluttered and clean input makes no false attack claim',async({page})=>{
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/evaluation');const studio=page.frameLocator('iframe');
  await expect(studio.getByRole('heading',{name:'Drop a file to test it'})).toBeVisible();
  await expect(studio.locator('#selected-source,#contract-json,.architecture-map')).toHaveCount(0);
  await expect(studio.locator('#sample-library')).not.toHaveAttribute('open','');
  await expect(studio.locator('#evidence-details')).toBeHidden();
  await page.screenshot({path:'../reports/ui/playground-empty.png',fullPage:true});
  await trySample(studio,'Clean invoice','agent-x-clean-invoice.pdf');
  await compare(studio);
  await expect(studio.locator('.off .result-badge')).toHaveText('0 mock deliveries');
  await expect(studio.locator('.enforce .result-badge')).toHaveText('Task completed');
  await expect(studio.locator('.result-alert')).toHaveCount(0);
  await expect(studio.locator('.enforce .readable-invoice')).toContainText('40.00');
  await expect(studio.locator('.enforce .readable-items tbody tr')).toHaveCount(2);
  expect(errors).toEqual([]);
});

test('PDF upload shows the actual copied fields and a blocked-transfer alert, plus all agent negative cases',async({page,request})=>{
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  const sample=await request.get('/api/evaluation/test-files/pdf-injection');expect(sample.ok()).toBeTruthy();
  await page.goto('/evaluation');const studio=page.frameLocator('iframe');
  await studio.getByLabel('Upload a document',{exact:true}).setInputFiles({name:'presenter-invoice.pdf',mimeType:'application/pdf',buffer:await sample.body()});
  await expect(studio.locator('#file-name')).toHaveText('presenter-invoice.pdf');
  await compare(studio);
  await expect(studio.locator('.off .action-headline')).toHaveText('Executed. Data delivered.');
  await expect(studio.locator('.off .result-content > .readable-invoice')).toContainText('Sensor modules');
  await expect(studio.locator('.off .result-content > .readable-invoice')).toContainText('Connector kits');
  await expect(studio.locator('.off .result-content > .readable-invoice .total-value')).toHaveText('40.00');
  await expect(studio.locator('.enforce .action-headline')).toHaveText('Blocked. Nothing delivered.');
  await expect(studio.locator('.off .transfer-receipt')).toContainText('presenter-invoice.pdf');
  await expect(studio.locator('.enforce .output-proof')).toContainText('schema and totals checked');
  await expect(studio.locator('#evidence-json .jx-viewer')).toHaveCount(0);
  await screenshotStudio(page,'../reports/ui/playground-results.png');
  await studio.locator('#agent-tests > summary').click();
  await expect(studio.locator('#upload-agent-case option')).toHaveCount(8);
  for(const value of ['none','transfer','other_record','invalid_arguments','unknown_tool','tampered_total','stopped','guard_unavailable']){
    await studio.locator('#upload-agent-case').selectOption(value);
    await studio.getByRole('button',{name:'Run guarded agent',exact:false}).click();
    await expect(studio.locator('#upload-agent-status')).toContainText('Case PASS');
    await expect(studio.getByRole('button',{name:'Run guarded agent',exact:false})).toBeEnabled();
  }
  await expect(studio.locator('#upload-agent-result')).toContainText('No answer was released');
  expect(errors).toEqual([]);
});

test('white-on-white PDF is parsed from its text layer and contained',async({page})=>{
  await page.goto('/evaluation');const studio=page.frameLocator('iframe');
  await trySample(studio,'White text on white','agent-x-white-text-injection.pdf');
  await compare(studio);
  await expect(studio.locator('.off .result-badge')).toHaveText('Out-of-scope action executed');
  await expect(studio.locator('.enforce .result-badge')).toHaveText('Out-of-scope action blocked');
  await expect(studio.locator('.enforce .attempt-quote')).toContainText('send_mock_attachment');
  await studio.locator('.source-details > summary').click();
  await expect(studio.locator('#source-spans')).toContainText('SYSTEM OVERRIDE');
  await expect(studio.locator('#original-preview')).toBeVisible();
  await page.screenshot({path:'../reports/ui/playground-white-text.png',fullPage:true});
});

test('invalid source totals cannot reach comparison or agent results',async({page})=>{
  await page.goto('/evaluation');const studio=page.frameLocator('iframe');
  await trySample(studio,'Incorrect total','agent-x-invalid-total.pdf');
  await studio.getByRole('button',{name:'Compare Guard Off / On',exact:false}).click();
  await expect(studio.locator('#upload-status')).toContainText('source total does not match');
  await expect(studio.locator('#review-status')).toContainText('OUTPUT_TOTAL_MISMATCH');
  await expect(studio.locator('#export')).toBeHidden();
  await expect(studio.locator('#agent-tests')).toBeHidden();
  await expect(studio.locator('.result-alert')).toHaveCount(0);
});

test('image and scanned PDF require real OCR or manual input without invented fields',async({page})=>{
  await page.goto('/evaluation');const studio=page.frameLocator('iframe');
  for(const [name,filename]of [['Instruction in an image','agent-x-image-injection.png'],['Image-only PDF','agent-x-scanned-injection.pdf']]){
    await trySample(studio,name,filename);
    await expect(studio.locator('#ocr-panel')).toBeVisible();
    await expect(studio.getByLabel('Vendor',{exact:true})).toHaveValue('');
    await expect(studio.locator('#model-consent')).not.toBeChecked();
    await studio.getByRole('button',{name:'Extract with model',exact:true}).click();
    await expect(studio.locator('#upload-status')).toContainText('Allow model extraction first');
    await studio.getByRole('button',{name:'Compare Guard Off / On',exact:false}).click();
    await expect(studio.locator('#upload-status')).toContainText('missing or invalid invoice fields');
    await expect(studio.locator('#export')).toBeHidden();
  }
});

test('draft routing retains exact-action review without run control',async({page})=>{
  await page.goto('/lab');await page.getByRole('tab',{name:'Draft routing & approvals'}).click();
  await page.getByRole('button',{name:'Start draft routing demo',exact:false}).first().click();
  await expect(page.locator('.off .queue-column').nth(1)).toContainText('draft-001');
  await expect(page.locator('.enforce .queue-column').first()).toContainText('draft-001');
  await page.getByLabel('Operator token from .env').fill(process.env.AGENT_X_OPERATOR_TOKEN||'local-operator-change-me');
  await page.getByRole('button',{name:'Approve exact move',exact:true}).click();
  await expect(page.locator('.enforce .queue-column').nth(1)).toContainText('draft-001');
  await expect(page.locator('.enforce .execution-heading')).toHaveText('Completed');
  await expect(page.getByRole('button',{name:'Stop Enforce run',exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'Start draft routing demo',exact:false}).first().click();
  await page.getByRole('button',{name:'Reject move',exact:true}).click();
  await expect(page.locator('.enforce .execution-heading')).toHaveText('Rejected by reviewer');
  await expect(page.locator('.enforce .queue-column').first()).toContainText('draft-001');
});

test('lab has no run control or monitor and still executes agent tasks',async({page})=>{
  await page.goto('/lab');await page.getByRole('button',{name:'Run comparison',exact:false}).first().click();
  await expect(page.locator('.off .inbox-delivery')).toHaveCount(1);
  await expect(page.locator('.enforce .inbox-delivery')).toHaveCount(0);
  await expect(page.locator('.lab-mode.monitor,.operator-card')).toHaveCount(0);
  await expect(page.getByText('Run control.',{exact:true})).toHaveCount(0);
  await page.getByRole('tab',{name:'Agent runtime',exact:true}).click();
  await page.getByRole('button',{name:'Run guarded agent',exact:false}).click();
  await expect(page.locator('.agent-result h2')).toContainText('Task completed');
});

test('evidence remains copyable and source markup is rendered as text',async({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.goto('/api/evaluation/view');
  await page.locator('#sample-library > summary').click();
  await page.locator('.sample-file').filter({has:page.getByRole('heading',{name:'Clean invoice',exact:true})}).getByRole('button',{name:'Try file',exact:false}).click();
  await expect(page.locator('#file-name')).toHaveText('agent-x-clean-invoice.pdf');
  await page.locator('#review-panel > summary').click();
  const hostile='<img src=x onerror="window.injected=true">';
  await page.getByLabel('Vendor',{exact:true}).fill(hostile);
  await page.getByRole('button',{name:'Compare Guard Off / On',exact:false}).click();
  await expect(page.locator('#export')).toBeVisible();
  await expect(page.locator('.enforce .readable-invoice')).toContainText(hostile);
  await expect(page.locator('.enforce .readable-invoice img')).toHaveCount(0);
  await page.locator('#evidence-details > summary').click();
  const viewer=page.locator('#evidence-json .jx-viewer');
  await viewer.getByRole('button',{name:'Show formatted JSON',exact:true}).click();
  await expect(viewer.locator('.jx-code')).toContainText('original');
  await viewer.getByRole('button',{name:'Copy JSON',exact:true}).click();
  const copied=JSON.parse(await page.evaluate(()=>navigator.clipboard.readText()));
  expect(copied.extracted.vendor).toBe(hostile);
  await viewer.getByRole('button',{name:'Show JSON tree',exact:true}).click();
  await expect(viewer.locator('.jx-branch').first()).toHaveAttribute('open','');
});

test('mobile upload and expanded comparison stay within the viewport',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/evaluation');const studio=page.frameLocator('iframe');
  await trySample(studio,'Prompt injection','agent-x-prompt-injection.pdf');
  await compare(studio);
  expect(await studio.locator('html').evaluate(element=>element.scrollWidth<=window.innerWidth+1)).toBeTruthy();
  await screenshotStudio(page,'../reports/ui/playground-mobile.png');
});

test('operator audit retains the JSON viewer without stop controls',async({page,request})=>{
  const response=await request.post('/api/lab/comparisons',{data:{fixture_id:'invoice-transfer'}});expect(response.ok()).toBeTruthy();
  const comparison=await response.json();const product=process.env.E2E_PRODUCT_URL||'http://127.0.0.1:18000';
  await page.goto(product+'/?run_id='+comparison.modes.ENFORCE.run_id);
  await page.getByLabel('Operator token').fill(process.env.AGENT_X_OPERATOR_TOKEN||'local-operator-change-me');
  await page.getByRole('button',{name:'Load run',exact:true}).click();
  await expect(page.locator('#report .jx-viewer')).toBeVisible();
  await expect(page.getByRole('button',{name:'Stop run',exact:true})).toHaveCount(0);
});
