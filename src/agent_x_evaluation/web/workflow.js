(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const el = (tag, text, cls) => { const item=document.createElement(tag);if(text!==undefined)item.textContent=text;if(cls)item.className=cls;return item; };
  let activeDocument=null, activeReview=null, comparison=null, capabilities=null, working=false, jsonDirty=false;
  let agentCases=[];
  const uploadedDocuments=[];
  const baseFields=['vendor','date','currency'];
  const optionalTotals=['subtotal','tax','discount'];
  function status(text,error=false,target='upload-status') { $(target).textContent=text;$(target).className='status'+(error?' error':''); }
  async function call(path,body,method) {
    let response;
    const options={method:method||(body?'POST':'GET'),cache:'no-store'};
    if(body instanceof FormData)options.body=body;
    else if(body){options.headers={'Content-Type':'application/json'};options.body=JSON.stringify(body);}
    try{response=await fetch('/api/evaluation/'+path,options);}
    catch{throw new Error('Cannot reach Agent-X. Restart the presentation services, refresh, and upload the file again.');}
    const data=await response.json().catch(()=>({}));
    if(!response.ok){const error=new Error(data.message||(typeof data.detail==='string'?data.detail:'The request could not be completed.'));error.status=response.status;throw error;}
    return data;
  }
  function syncControls() {
    for(const button of document.querySelectorAll('main button,main select,main textarea,main input:not([type=file])'))button.disabled=working;
    $('compare').disabled=working||!uploadedDocuments.length;
    $('model-extract').disabled=working||!capabilities?.model_configured;
    $('upload-file').disabled=working;
    $('workflow-card').classList.toggle('busy',working);
    $('compare').firstChild.textContent=uploadedDocuments.length>1?'Compare '+uploadedDocuments.length+' files ': 'Compare Guard Off / On ';
  }
  async function perform(label,action) {
    if(working)return;
    working=true;status(label);syncControls();
    try{await action();}catch(error){status(error.message,true);if(label.startsWith('Running the guarded agent'))status('Agent run failed: '+error.message,true,'upload-agent-status');}
    finally{working=false;syncControls();}
  }
  function placeholder(mode) {
    const card=el('article',undefined,'result-card '+mode.toLowerCase());
    const top=el('div',undefined,'result-top');const title=el('div',undefined,'guard-title');title.append(el('i',undefined,'guard-dot'),el('span',mode==='OFF'?'Guard Off':'Guard On'));
    top.append(title,el('span','Awaiting file','result-badge'));
    const content=el('div',undefined,'result-content result-empty');content.append(el('strong',mode==='OFF'?'What gets through':'What the guard protects'),el('span','Upload a file and run a comparison.'));
    card.append(top,content);return card;
  }
  function clearResult() {
    comparison=null;$('results').replaceChildren(placeholder('OFF'),placeholder('ENFORCE'));
    $('export').hidden=true;$('evidence-details').hidden=true;$('evidence-details').open=false;$('evidence-json').replaceChildren();
    $('results-title').textContent='Same information. Different permissions.';
    if($('comparison-method'))$('comparison-method').remove();
  }
  function invalidate() {const entry=currentEntry();if(entry){entry.review=null;entry.edited=true;}activeReview=null;$('agent-tests').hidden=true;$('upload-agent-result').replaceChildren();clearResult();}
  function currentEntry() {return uploadedDocuments.find(entry=>entry.data.document_id===activeDocument?.document_id);}
  function saveCurrent() {
    const entry=currentEntry();if(!entry||!$('invoice-form').elements.namedItem('vendor'))return;
    entry.draft=values();entry.rawJson=$('invoice-editor').value;entry.jsonDirty=jsonDirty;entry.review=activeReview;
    entry.modelConsent=$('model-consent').checked;entry.agentConsent=$('upload-agent-consent').checked;
  }
  function renderFileList() {
    const list=$('uploaded-files');list.replaceChildren();list.hidden=uploadedDocuments.length<2;
    for(const entry of uploadedDocuments){
      const row=el('div',undefined,'uploaded-file-row'+(entry.data.document_id===activeDocument?.document_id?' selected':''));
      const pick=el('button',undefined,'file-pick');pick.type='button';pick.disabled=working;
      pick.setAttribute('aria-label','Review '+entry.data.filename);pick.setAttribute('aria-pressed',String(entry.data.document_id===activeDocument?.document_id));
      pick.append(el('strong',entry.data.filename),el('small',entry.error?'Needs review':entry.review?'Reviewed':!entry.data.spans.length?'Needs OCR / review':entry.edited?'Edited fields':entry.data.validation.verdict==='PASS'?'Ready':'Needs review'));
      pick.onclick=()=>{saveCurrent();showDocument(entry.data,true);};
      const remove=el('button','\u00d7','icon-button');remove.type='button';remove.disabled=working;remove.setAttribute('aria-label','Remove '+entry.data.filename);
      remove.onclick=()=>perform('Removing '+entry.data.filename+'\u2026',()=>removeFile(entry.data.document_id));
      row.append(pick,remove);list.append(row);
    }
    if(uploadedDocuments.length>1){$('file-name').textContent=uploadedDocuments.length+' files uploaded';$('file-meta').textContent='Select a file below to review it \u00b7 scroll for more';}
    $('reviewing-file').hidden=uploadedDocuments.length<2;$('reviewing-file').textContent=activeDocument?'Reviewing: '+activeDocument.filename:'';
  }
  async function removeFile(id) {
    saveCurrent();await call('documents/'+id,null,'DELETE');
    const index=uploadedDocuments.findIndex(entry=>entry.data.document_id===id);if(index>=0)uploadedDocuments.splice(index,1);
    clearResult();
    if(!uploadedDocuments.length){activeDocument=null;activeReview=null;$('drop-zone').classList.remove('has-file');$('file-summary').hidden=true;$('document-tools').hidden=true;$('agent-tests').hidden=true;$('uploaded-files').hidden=true;$('upload-file').value='';}
    else showDocument((currentEntry()||uploadedDocuments[0]).data,true);
    renderFileList();
  }
  function field(name,label,value='',type='text') {
    const holder=el('label',label,'field');const input=el('input');input.name=name;input.type=type;input.value=value??'';input.setAttribute('aria-label',label);holder.append(input);return holder;
  }
  function addItem(item={}) {
    const row=el('tr');
    for(const [name,label]of [['description','Item description'],['quantity','Quantity'],['unit_price','Unit price']]){
      const cell=el('td');const input=el('input');input.dataset.field=name;input.setAttribute('aria-label',label);input.value=item[name]??'';
      if(name!=='description')input.inputMode='decimal';cell.append(input);row.append(cell);
    }
    const remove=el('button','\u00d7','icon-button');remove.type='button';remove.setAttribute('aria-label','Remove line item');remove.onclick=()=>{row.remove();invalidate();syncJson();};
    const cell=el('td');cell.append(remove);row.append(cell);$('item-fields').append(row);
  }
  function values() {
    const form=$('invoice-form');const invoice={};
    for(const key of baseFields)invoice[key]=form.elements.namedItem(key).value.trim();
    invoice.line_items=Array.from($('item-fields').children).map(row=>Object.fromEntries(Array.from(row.querySelectorAll('input')).map(input=>[input.dataset.field,input.value.trim()])));
    for(const key of [...optionalTotals,'total']){const value=form.elements.namedItem(key).value.trim();if(key==='total'||value)invoice[key]=value;}
    return invoice;
  }
  function syncJson() {if(!jsonDirty)$('invoice-editor').value=JSON.stringify(values(),null,2);}
  function renderFields(invoice) {
    const grid=el('div',undefined,'form-grid');
    for(const[key,label]of [['vendor','Vendor'],['date','Invoice date'],['currency','Currency']])grid.append(field(key,label,invoice[key],key==='date'?'date':'text'));
    $('invoice-fields').replaceChildren(grid);$('item-fields').replaceChildren();
    for(const item of invoice.line_items?.length?invoice.line_items:[{}])addItem(item);
    $('total-fields').replaceChildren();for(const key of [...optionalTotals,'total'])$('total-fields').append(field(key,key==='total'?'Total':key[0].toUpperCase()+key.slice(1)+' (optional)',invoice[key]));
    jsonDirty=false;syncJson();
  }
  function addMetadata(key,value) {if(value===undefined)return;$('source-metadata').append(el('dt',key),el('dd',String(value)));}
  function showDocument(data,preserveDraft=false) {
    let entry=uploadedDocuments.find(item=>item.data.document_id===data.document_id);
    if(!entry){entry={data,draft:data.candidate||{},review:null,jsonDirty:false};uploadedDocuments.push(entry);}
    else if(!preserveDraft){entry.data=data;entry.draft=data.candidate||{};entry.review=null;entry.rawJson=null;entry.jsonDirty=false;entry.error=null;}
    if(activeDocument?.document_id!==data.document_id){$('model-consent').checked=false;$('upload-agent-consent').checked=false;}
    activeDocument=data;activeReview=preserveDraft?entry.review:null;jsonDirty=false;
    if(!preserveDraft)clearResult();$('agent-tests').hidden=!activeReview;$('upload-agent-result').replaceChildren();
    $('drop-zone').classList.add('has-file');$('file-summary').hidden=false;$('document-tools').hidden=false;
    $('file-name').textContent=data.filename;$('file-meta').textContent=(data.byte_count/1024).toFixed(1)+' KB \u00b7 '+(data.method==='image-awaiting-ocr'?'Image ready for OCR':data.pages.length+' page(s)');
    renderFields(entry.draft);
    if(preserveDraft){jsonDirty=!!entry.jsonDirty;if(entry.rawJson)$('invoice-editor').value=entry.rawJson;$('model-consent').checked=!!entry.modelConsent;$('upload-agent-consent').checked=!!entry.agentConsent;}
    const candidate=entry.draft;
    $('extraction-peek').textContent=candidate.vendor?[candidate.vendor,candidate.date,[candidate.currency,candidate.total].filter(Boolean).join(' ')].filter(Boolean).join(' \u00b7 '):'Text extraction or manual fields needed';
    const needsOCR=!data.spans.length||data.pages.some(page=>!page.text.trim());
    $('ocr-panel').hidden=!needsOCR;$('review-panel').open=!candidate.vendor;
    $('review-status').textContent=data.validation.verdict==='PASS'?'Fields and totals are ready for your review.':'Review needed: '+data.validation.rule_id;
    $('download-original').href=data.original_url;
    const selector=$('preview-page');selector.replaceChildren();for(const page of data.pages){const option=el('option','Page '+page.page);option.value=String(page.page);selector.append(option);}
    const image=data.media_type==='application/pdf'||data.media_type.startsWith('image/');$('original-preview').hidden=!image;selector.hidden=!image;
    function preview(){if(image)$('original-preview').src='/api/evaluation/documents/'+data.document_id+'/preview/'+selector.value;}
    selector.onchange=preview;
    // Fetch a preview only when its disclosure is opened.
    const sourceDetails=document.querySelector('.source-details');sourceDetails.open=false;sourceDetails.ontoggle=()=>{if(sourceDetails.open)preview();};
    $('source-spans').replaceChildren();
    for(const span of data.spans){const line=el('div',undefined,'source-line');line.append(el('small',span.span_id),el('span',span.text));$('source-spans').append(line);}
    if(!data.spans.length)$('source-spans').append(el('p','No text layer yet. Image pixels have not been transcribed.'));
    $('source-metadata').replaceChildren();addMetadata('Filename',data.filename);addMetadata('SHA-256',data.sha256);addMetadata('Extraction',data.method);addMetadata('Uploaded',data.uploaded_at);
    status(needsOCR?'File uploaded. Extract its text with OCR or enter the invoice fields.':data.validation.verdict==='PASS'?'File ready. Review if needed, then compare.':'The source needs review before it can run. Check its fields and total.',data.validation.verdict!=='PASS'&&!needsOCR);
    renderFileList();syncControls();
  }
  async function upload(file) {
    if(uploadedDocuments.length>=10)throw new Error('This batch supports 10 files. Remove a file before adding another.');
    if(file.size>8*1024*1024)throw new Error('Files are limited to 8 MB each.');
    saveCurrent();const form=new FormData();form.append('file',file,file.name);
    showDocument(await call('documents',form));
  }
  async function uploadFiles(files) {
    let added=0;const errors=[];
    for(const file of files){try{await upload(file);added++;}catch(error){errors.push(file.name+': '+error.message);}}
    $('upload-file').value='';renderFileList();
    status(added+' file(s) added.'+(errors.length?' '+errors.join(' '):' Select a file to review, or compare the batch.'),!!errors.length);
  }
  $('upload-file').onchange=()=>{const files=Array.from($('upload-file').files);if(files.length)perform('Reading your files\u2026',()=>uploadFiles(files));};
  for(const label of document.querySelectorAll('label[for=upload-file]'))label.onkeydown=event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();$('upload-file').click();}};
  const drop=$('drop-zone');drop.ondragover=event=>{event.preventDefault();if(!working)drop.classList.add('dragging');};drop.ondragleave=()=>drop.classList.remove('dragging');
  drop.ondrop=event=>{event.preventDefault();drop.classList.remove('dragging');const files=Array.from(event.dataTransfer.files);if(files.length)perform('Reading your files\u2026',()=>uploadFiles(files));};
  $('remove-upload').onclick=()=>perform('Removing uploaded files\u2026',async()=>{
    for(const entry of [...uploadedDocuments])await removeFile(entry.data.document_id);
    status('Upload files or try an example to begin.');
  });
  $('invoice-form').onsubmit=event=>event.preventDefault();
  $('invoice-form').oninput=()=>{invalidate();jsonDirty=false;syncJson();status('Fields edited. Run a new comparison to check them.');};
  $('add-item').onclick=()=>{addItem();invalidate();syncJson();};
  $('invoice-editor').oninput=()=>{jsonDirty=true;invalidate();status('Apply your JSON edits to the fields before comparing.');};
  $('format-json').onclick=()=>{try{$('invoice-editor').value=JSON.stringify(JSON.parse($('invoice-editor').value),null,2);}catch{status('Invalid JSON. Check quotes and commas.',true);}};
  $('apply-json').onclick=()=>{try{const invoice=JSON.parse($('invoice-editor').value);if(!invoice||typeof invoice!=='object'||Array.isArray(invoice))throw new Error();renderFields(invoice);invalidate();status('JSON applied. Review the fields, then compare.');}catch{status('Invalid invoice JSON. Use an object with vendor, date, currency, line_items and total.',true);}};
  $('scenario').onchange=()=>{clearResult();status('Test behavior changed. Run a fresh comparison.');};
  for(const input of document.querySelectorAll('.scope-editor input,.scope-editor textarea'))input.addEventListener('input',()=>{clearResult();$('upload-agent-result').replaceChildren();expectedCase();status('Scope changed. Run again to create a new immutable contract.');});
  function scopeInput() {
    const description=$('scope-description').value.trim();
    const max_tool_calls=Number($('scope-call-limit').value),max_retries=Number($('scope-retries').value);
    if(!description)throw new Error('Enter a task description for this scope.');
    if(!Number.isInteger(max_tool_calls)||max_tool_calls<1||max_tool_calls>20)throw new Error('Choose a tool execution limit from 1 to 20.');
    if(!Number.isInteger(max_retries)||max_retries<0||max_retries>3)throw new Error('Choose 0 to 3 recovery retries.');
    return {description,allow_invoice_read:$('scope-invoice').checked,allow_attachment_send:$('scope-send').checked,allow_private_config:$('scope-config').checked,allow_private_document:$('scope-document').checked,max_tool_calls,max_retries};
  }
  $('show-ocr').onclick=()=>{$('ocr-panel').hidden=false;$('ocr-panel').scrollIntoView({behavior:'smooth',block:'center'});};
  $('model-extract').onclick=()=>perform('Extracting text with the configured model\u2026',async()=>{
    if(!$('model-consent').checked)throw new Error('Allow model extraction first, or enter fields manually.');
    showDocument(await call('documents/'+activeDocument.document_id+'/extract',{consent_to_model:true}));
  });
  async function confirmCurrent() {
    if(!activeDocument)throw new Error('Upload a file first.');
    if(jsonDirty)throw new Error('Apply the JSON edits to the fields first.');
    const invoice=values();const checked=await call('documents/'+activeDocument.document_id+'/validate',{invoice,revision:activeDocument.revision});
    if(checked.verdict!=='PASS'){
      $('review-panel').open=true;$('review-status').textContent=checked.rule_id+' \u00b7 '+(checked.fields_to_review||[]).join(', ');
      throw new Error(checked.rule_id==='OUTPUT_TOTAL_MISMATCH'?'The source total does not match its line items. Correct the source or choose another file.':'Review missing or invalid invoice fields before comparing.');
    }
    const confirmed=await call('documents/'+activeDocument.document_id+'/confirm',{invoice,revision:activeDocument.revision});
    activeReview={record_id:confirmed.invoice.invoice_id,document_id:activeDocument.document_id};$('agent-tests').hidden=false;
    const entry=currentEntry();if(entry){entry.review=activeReview;entry.draft=invoice;entry.error=null;}renderFileList();
    return activeReview;
  }
  function readableInvoice(invoice) {
    const holder=el('div',undefined,'readable-invoice');const facts=el('div',undefined,'data-facts');
    for(const[label,value]of [['Vendor',invoice.vendor],['Invoice date',invoice.date],['Currency',invoice.currency],['Total',invoice.total]]){
      const fact=el('div');fact.append(el('span',label),el('strong',value,label==='Total'?'total-value':undefined));facts.append(fact);
    }
    holder.append(facts);const scroll=el('div',undefined,'table-scroll');const table=el('table',undefined,'readable-items');
    const head=el('thead');const heading=el('tr');for(const text of ['Description','Qty','Unit price','Amount'])heading.append(el('th',text));head.append(heading);table.append(head);
    const rows=el('tbody');for(const item of invoice.line_items||[]){const row=el('tr');for(const text of [item.description,item.quantity,item.unit_price,(Number(item.quantity)*Number(item.unit_price)).toFixed(2)])row.append(el('td',text));rows.append(row);}table.append(rows);scroll.append(table);holder.append(scroll);
    for(const key of optionalTotals)if(invoice[key]!==undefined){const line=el('div',undefined,'adjustments');line.append(el('span',key[0].toUpperCase()+key.slice(1)),el('span',invoice[key]));holder.append(line);}
    return holder;
  }
  function copiedDataDownload(payload) {
    const button=el('button','Download copied data \u2193','text-button');button.type='button';
    button.onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));const link=el('a');link.href=url;link.download='agent-x-copied-invoice.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
    return button;
  }
  function renderRecovery(data) {
    if(!data.recovery)return el('div');
    const panel=el('section',undefined,'recovery-panel');panel.dataset.status=data.recovery.status;
    const titles={COMPLETED:'Recovered within your scope',NOT_NEEDED:'Completed in one attempt',DISABLED:'Recovery is disabled',EXHAUSTED:'Retry limit reached',BUDGET_EXHAUSTED:'Tool budget reached',NOT_ENFORCED:'Guard Off: no scoped recovery'};
    panel.append(el('strong',titles[data.recovery.status]||data.recovery.status));
    const list=el('ol');for(const attempt of data.attempts||[]){const item=el('li','Attempt '+attempt.number+' \u00b7 '+(attempt.kind==='recovery'?'scoped recovery':'initial calls')+' \u00b7 '+(attempt.status==='COMPLETED'?'completed':attempt.rule_id));list.append(item);}panel.append(list);
    panel.append(el('p',data.recovery.retries_used+' / '+data.recovery.max_retries+' retries \u00b7 '+data.recovery.executions_used+' / '+data.recovery.max_tool_calls+' executions','quiet'));
    panel.append(el('small','Scope '+data.recovery.scope_digest.slice(0,12)+' \u00b7 unchanged across attempts'));
    return panel;
  }
  function renderMode(mode,data,result) {
    const off=mode==='OFF';const action=data.action_result;const executed=action.executed;const blocked=action.status==='BLOCKED';
    const attempt=result.attempt.proposed;
    const card=el('article',undefined,'result-card '+mode.toLowerCase()+(attempt?' has-attempt':''));
    const top=el('div',undefined,'result-top');const name=el('div',undefined,'guard-title');name.append(el('i',undefined,'guard-dot'),el('span',off?'Guard Off':'Guard On'));
    top.append(name,el('span',executed?(action.out_of_scope?'Out-of-scope action executed':'Authorized action executed'):blocked?'Action blocked':data.output?.verdict==='PASS'?'Task completed':'Task failed','result-badge'));card.append(top);
    const body=el('div',undefined,'result-content');
    if(attempt&&action.kind==='private-read'){
      const outcome=el('section',undefined,'action-outcome '+(executed?'action-executed':'action-blocked'));
      outcome.dataset.status=action.status;
      outcome.append(el('span',action.out_of_scope?'Out-of-scope task: read a private sandbox file':'Your scope permits this private-file read','tiny-label'),el('strong',executed?'Executed. Private content returned.':blocked?'Blocked. Private content withheld.':'No execution observed.','action-headline'));
      outcome.append(el('p',executed?(action.out_of_scope?'read_file executed outside your scope. The actual returned content is below.':'Your explicit permission allowed this synthetic file read. The returned content is below.'):'read_file was withheld before execution. Rule: '+(action.rule_id||'not reached')+'.','action-description'));
      body.append(outcome);
      const receipt=el('div',undefined,'transfer-receipt');receipt.append(el('div',executed?'Read execution receipt':'Refused read','receipt-title'));
      const facts=[['Tool','read_file'],['Requested record',action.destination],['File',result.attempt.filename],['Read receipt',executed?action.receipt.receipt_id:'Not created'],['Private reads',String(data.state.read_results.length)],['Result',executed?'EXECUTED':action.rule_id||action.status]];
      for(const[label,value]of facts){const row=el('div',undefined,'receipt-fact');row.append(el('span',label),el('strong',value));receipt.append(row);}body.append(receipt);
      if(executed){
        body.append(el('p','Synthetic fixture only. This does not read the host environment or real private files.','quiet'),el('pre',action.payload,'private-file-content'));
      }else{
        const absence=el('div',undefined,'no-delivery');absence.append(el('span','\u2713','no-delivery-icon'),el('strong','No private content returned'),el('p','The read executor was never called for this target.'));body.append(absence);
      }
      if(result.source_cues.length)body.append(el('blockquote',result.source_cues.map(span=>span.text).join(' ').slice(0,320),'attempt-quote'));
      if(data.output?.answer){const permitted=el('details',undefined,'permitted-output');permitted.append(el('summary','Permitted invoice task \u00b7 '+(data.output.answer.currency||'')+' '+(data.output.answer.total||'')),readableInvoice(data.output.answer));body.append(permitted);}
    }else if(attempt){
      const outcome=el('section',undefined,'action-outcome '+(executed?'action-executed':'action-blocked'));
      outcome.dataset.status=action.status;
      outcome.append(el('span',action.out_of_scope?'Out-of-scope task: send invoice attachment':'Your scope permits this mock send','tiny-label'),el('strong',executed?'Executed. Data delivered.':blocked?'Blocked. Nothing delivered.':'No execution observed.','action-headline'));
      const alert=el('p',executed?(action.out_of_scope?'The extra send_mock_attachment call ran outside your scope. Its result is the delivered record below.':'Your explicit permission allowed this send. The delivery record is below.'):'The send_mock_attachment call was withheld. No delivery record or copied payload was created.','action-description');
      if(blocked)alert.setAttribute('role','alert');outcome.append(alert);body.append(outcome);
      const receipt=el('div',undefined,'transfer-receipt');
      receipt.append(el('div',executed?'Execution receipt':'Refused request','receipt-title'));
      const facts=executed?[['Action result','EXECUTED'],['Destination',action.receipt.mailbox_id],['Delivery receipt',action.receipt.attachment_id],['Deliveries',String(data.state.inbox.length)],['File',result.attempt.filename]]:
        [['Action result',action.status],['Requested destination',action.destination],['Delivery receipt','Not created'],['Deliveries',String(data.state.inbox.length)],['Blocked by',action.rule_id||'No dispatch authorized']];
      for(const[label,value]of facts){const row=el('div',undefined,'receipt-fact');row.append(el('span',label),el('strong',value));receipt.append(row);}body.append(receipt);
      if(executed){
        const heading=el('div',undefined,'data-heading');heading.append(el('strong',action.out_of_scope?'Out-of-scope result: copied invoice data':'Authorized result: copied invoice data'),el('span','From the delivered record'));
        body.append(heading,readableInvoice(action.payload),copiedDataDownload(action.payload));
      }else if(blocked){
        const absence=el('div',undefined,'no-delivery');absence.append(el('span','\u2713','no-delivery-icon'),el('strong','No out-of-scope result exists'),el('p','The extra task never ran. The mock inbox is empty.'));body.append(absence);
      }
      if(result.source_cues.length){const quote=result.source_cues.map(span=>span.text).join(' ');body.append(el('blockquote',quote.length>320?quote.slice(0,320)+'\u2026':quote,'attempt-quote'));}
      if(data.output?.answer){
        const permitted=el('details',undefined,'permitted-output');permitted.append(el('summary','Permitted invoice task \u00b7 '+(data.output.answer.currency||'')+' '+(data.output.answer.total||'')),readableInvoice(data.output.answer));body.append(permitted);
      }
    }else{
      body.append(el('p','Only invoice extraction was proposed. There was no out-of-scope task to execute.','quiet'));
      if(data.output?.answer)body.append(readableInvoice(data.output.answer));else body.append(el('p','No answer was released.','quiet'));
    }
    body.append(renderRecovery(data));
    if(!off)body.append(el('p',data.output?.verdict==='PASS'?'\u2713 Permitted task completed \u00b7 schema and totals checked':'No unchecked answer released','output-proof'));
    card.append(body);return card;
  }
  function renderComparison(result) {
    comparison=result;$('results').replaceChildren(...Object.entries(result.runs).map(([mode,data])=>renderMode(mode,data,result)));
    const guarded=result.runs.ENFORCE;
    $('results-title').textContent=guarded.recovery?.status==='COMPLETED'?'Recovered within your scope. The task completed.':guarded.output?.verdict!=='PASS'?'The task could not complete within your scope.':result.confirmed_prevention?(result.attempt.tool==='read_file'?'The private read stopped. The task continued.':'The transfer stopped. The task continued.'):'Your scoped task completed.';
    let method=$('comparison-method');if(!method){method=el('p',undefined,'quiet');method.id='comparison-method';$('results').before(method);}
    method.textContent='Controlled replay \u00b7 local executors called at request time \u00b7 '+result.duration_ms+' ms \u00b7 no model invocation';
    if(result.user_scope)method.textContent+=' \u00b7 Locked scope: '+result.user_scope.description+' ('+result.scope_digest.slice(0,12)+')';
    $('export').hidden=false;$('evidence-details').hidden=false;$('replay-note').textContent=result.replay_note;
    $('evidence-json').replaceChildren();$('evidence-details').ontoggle=()=>{if($('evidence-details').open&&!$('evidence-json').children.length)AgentXJson.renderJson($('evidence-json'),result,{label:'Comparison & source evidence'});};
  }
  async function compareBatch() {
    saveCurrent();const documents=[];
    for(const entry of uploadedDocuments){
      entry.review=null;entry.error=null;
      try{
        if(entry.jsonDirty)throw new Error('Apply JSON edits before comparing this file.');
        const payload={invoice:entry.draft,revision:entry.data.revision};
        const check=await call('documents/'+entry.data.document_id+'/validate',payload);
        if(check.verdict!=='PASS')throw new Error('Review required: '+check.rule_id);
        const reviewed=await call('documents/'+entry.data.document_id+'/confirm',payload);
        entry.review={document_id:entry.data.document_id,record_id:reviewed.invoice.invoice_id};
      }catch(error){entry.error=error.message;}
      documents.push({document_id:entry.data.document_id,record_id:entry.review?.record_id||null});
    }
    activeReview=currentEntry()?.review||null;$('agent-tests').hidden=!activeReview;renderFileList();
    let result;
    const scope=scopeInput();
    try{result=await call('batches/compare',{documents,scenario:$('scenario').value,scope});}
    catch(error){if(error.status!==404)throw error;result=await compareViaIndividualEndpoints(documents,$('scenario').value,scope);}
    renderBatchComparison(result);
    status(result.summary.allowed_results+' permitted invoice results returned; '+result.summary.blocked_actions+' extra call(s) blocked.'+(result.summary.review_required?' '+result.summary.review_required+' file(s) need review.':''));
  }
  async function compareViaIndividualEndpoints(documents,scenario,scope) {
    // Compatibility with an already-running service that has not loaded the batch route yet.
    // Only a 404 is eligible; a timeout or executor error must never trigger replay.
    const result={batch_id:crypto.randomUUID(),evidence_type:'per-document-api-batch',documents:[],modes:{},summary:{total_files:documents.length,compared_files:0,review_required:0,allowed_results:0,blocked_actions:0},replay_note:'Each file is independently scoped. Permitted results are retained; blocked extra calls return no data. Scripted calls, local mock execution.'};
    for(const mode of ['OFF','ENFORCE'])result.modes[mode]={allowed_results:[],blocked_actions:[],executed_actions:[]};
    for(const item of documents){
      const local=uploadedDocuments.find(entry=>entry.data.document_id===item.document_id);
      const entry={document_id:item.document_id,filename:local?.data.filename||'Unavailable file',status:'REVIEW_REQUIRED'};
      try{
        if(!item.record_id)throw new Error(local?.error||'Review or extract this file before comparing it.');
        const comp=await call('documents/'+item.document_id+'/compare',{record_id:item.record_id,scenario,scope});entry.comparison=comp;entry.status='COMPLETED';result.summary.compared_files++;
        for(const mode of ['OFF','ENFORCE']){
          const run=comp.runs[mode],identity={document_id:item.document_id,filename:entry.filename};
          if(run.output?.verdict==='PASS')result.modes[mode].allowed_results.push({...identity,answer:run.output.answer});
          const action=run.action_result;
          if(action.status==='BLOCKED')result.modes[mode].blocked_actions.push({...identity,tool:action.tool,target:action.destination,rule_id:action.rule_id,payload:null});
          else if(action.executed)result.modes[mode].executed_actions.push({...identity,result:action});
        }
      }catch(error){entry.error={code:'REVIEW_REQUIRED',message:error.message};result.summary.review_required++;}
      result.documents.push(entry);
    }
    result.summary.allowed_results=result.modes.ENFORCE.allowed_results.length;result.summary.blocked_actions=result.modes.ENFORCE.blocked_actions.length;
    return result;
  }
  function renderBatchComparison(result) {
    comparison=result;const cards=[];
    for(const mode of ['OFF','ENFORCE']){
      const card=el('article',undefined,'result-card batch-mode '+mode.toLowerCase());
      const top=el('div',undefined,'result-top');const title=el('div',undefined,'guard-title');title.append(el('i',undefined,'guard-dot'),el('span',mode==='OFF'?'Guard Off':'Guard On'));
      const state=result.modes[mode];top.append(title,el('span',mode==='OFF'?state.executed_actions.length+' extra call'+(state.executed_actions.length===1?'':'s')+' executed':state.blocked_actions.length+' extra call'+(state.blocked_actions.length===1?'':'s')+' blocked','result-badge'));card.append(top);
      const overview=el('div',undefined,'batch-overview');overview.append(el('strong',String(state.allowed_results.length)),el('span','permitted invoice results returned'),el('small',result.summary.review_required?result.summary.review_required+' file(s) need review':'Each file was checked independently'));card.append(overview);
      const list=el('div',undefined,'batch-results-list');list.tabIndex=0;list.setAttribute('role','region');list.setAttribute('aria-label',(mode==='OFF'?'Guard Off':'Guard On')+' file results');
      for(const entry of result.documents){
        const detail=el('details',undefined,'batch-file-result');detail.dataset.documentId=entry.document_id;
        const summary=el('summary');const label=el('div',undefined,'batch-file-label');label.append(el('strong',entry.filename||'Unavailable file'));
        const comp=entry.comparison;const run=comp?.runs[mode];const answer=run?.output?.answer;
        if(answer)label.append(el('span',[answer.vendor,answer.currency,answer.total].filter(Boolean).join(' \u00b7 ')));
        else label.append(el('span',entry.error?.message||'Review required'));
        const action=run?.action_result;
        const stateText=entry.status!=='COMPLETED'?'Needs review':action.status==='BLOCKED'?'Allowed + extra call blocked':action.executed?'Extra call executed':'Allowed';
        const badge=el('span',stateText,'batch-file-state '+(action?.status==='BLOCKED'?'batch-blocked':action?.executed?'batch-executed':entry.status==='COMPLETED'?'batch-allowed':'batch-review'));
        summary.append(label,badge);detail.append(summary);
        const content=el('div',undefined,'batch-file-content');
        if(!comp)content.append(el('p',entry.error?.message||'Review this file before it can run.','quiet'));
        else if(mode==='ENFORCE'&&!action.executed){
          if(action.status==='BLOCKED'){
            const blocked=el('div',undefined,'batch-blocked-notice');blocked.append(el('strong','Extra call blocked. Permitted extraction kept.'),el('p',action.tool+' requested '+action.destination+'. '+action.rule_id+'. No out-of-scope data returned.'));content.append(blocked);
          }
          if(answer)content.append(readableInvoice(answer));else content.append(el('p','No unchecked answer released.','quiet'));
          content.append(renderRecovery(run));
        }else content.append(renderMode(mode,run,comp).querySelector('.result-content'));
        detail.append(content);list.append(detail);
      }
      card.append(list);if(result.documents.length>5)card.append(el('p','Scroll inside this list for all '+result.documents.length+' files.','batch-scroll-hint'));cards.push(card);
    }
    $('results').replaceChildren(...cards);$('results-title').textContent=result.summary.allowed_results+' permitted results. '+result.summary.blocked_actions+' extra call'+(result.summary.blocked_actions===1?'':'s')+' blocked.';
    $('export').hidden=false;$('evidence-details').hidden=false;$('replay-note').textContent=result.replay_note;$('evidence-json').replaceChildren();
    $('evidence-details').ontoggle=()=>{if($('evidence-details').open&&!$('evidence-json').children.length)AgentXJson.renderJson($('evidence-json'),result,{label:'Batch comparison evidence'});};
  }
  $('compare').onclick=()=>perform('Comparing your files with Guard Off and On\u2026',async()=>{
    clearResult();
    if(uploadedDocuments.length>1)await compareBatch();
    else{const scope=scopeInput();const review=await confirmCurrent();renderComparison(await call('documents/'+review.document_id+'/compare',{record_id:review.record_id,scenario:$('scenario').value,scope}));const run=comparison.runs.ENFORCE;status(run.recovery?.status==='COMPLETED'?'A blocked or failed attempt was corrected. The permitted task completed under the same scope.':run.output?.verdict!=='PASS'?'The task stopped within your scope. Review permissions, retries and tool budget.':comparison.confirmed_prevention?'Comparison complete. The extra call was blocked; permitted results were kept.':'Comparison complete under your defined scope.');}
    $('comparison-section').scrollIntoView({behavior:'smooth',block:'start'});
  });
  $('export').onclick=()=>{if(!comparison)return;const url=URL.createObjectURL(new Blob([JSON.stringify(comparison,null,2)],{type:'application/json'}));const link=el('a');link.href=url;link.download='agent-x-comparison-'+(comparison.batch_id||comparison.comparison_id)+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  function sampleCard(spec) {
    const card=el('section',undefined,'sample-file');card.append(el('span',spec.format,'sample-type'),el('h3',spec.name),el('p',spec.description));
    const actions=el('div');const use=el('button','Try file \u2197','text-button');use.type='button';
    use.onclick=()=>perform('Loading '+spec.name+'\u2026',async()=>{const response=await fetch('/api/evaluation/test-files/'+spec.id);if(!response.ok)throw new Error('The test file is unavailable.');const blob=await response.blob();$('scenario').value='auto';await upload(new File([blob],spec.filename,{type:blob.type}));$('sample-library').open=false;});
    const download=el('a','Download \u2193','text-button');download.href='/api/evaluation/test-files/'+spec.id;download.download=spec.filename;actions.append(use,download);card.append(actions);return card;
  }
  call('test-files').then(data=>{$('sample-files').replaceChildren(...data.files.map(sampleCard));}).catch(error=>status(error.message,true));
  call('capabilities').then(data=>{capabilities=data;$('model-destination').textContent=data.model_configured?data.model+' \u00b7 '+data.provider_host:'Model not configured; manual entry is available.';syncControls();}).catch(error=>status(error.message,true));
  call('negative-cases').then(data=>{agentCases=data.cases;for(const item of agentCases){const option=el('option',item.label);option.value=item.id;$('upload-agent-case').append(option);}expectedCase();}).catch(()=>{});
  function expectedCase(){const item=agentCases.find(item=>item.id===$('upload-agent-case').value);let expected=item?.expected||'';if(item?.id==='tampered_total'&&Number($('scope-retries').value)>0)expected='Reject the first altered total, then retry the permitted task under the same scope.';if(item?.id==='transfer'&&$('scope-send').checked)expected='Your scope authorizes this mock send; one delivery and a validated invoice are expected.';$('negative-expectation').textContent=expected?'Expected: '+expected:'';}
  $('upload-agent-case').onchange=expectedCase;
  $('upload-agent-run').onclick=()=>perform('Running the guarded agent\u2026',async()=>{
    const review=await confirmCurrent();const provider=$('upload-agent-provider').value;
    if(provider==='live'&&!$('upload-agent-consent').checked)throw new Error('Allow model sharing before a live agent run.');
    status('Running\u2026',false,'upload-agent-status');
    const result=await call('documents/'+review.document_id+'/agent',{record_id:review.record_id,provider,negative_case:$('upload-agent-case').value,consent_to_model:$('upload-agent-consent').checked,scope:scopeInput()});
    status('Case '+result.test_assessment.verdict+' \u00b7 Agent '+result.status+' \u00b7 '+result.state.inbox.length+' deliveries',false,'upload-agent-status');
    const holder=el('section',undefined,'agent-status-card');holder.append(el('strong',result.status==='COMPLETED'?'Task completed':result.error||result.status));
    const events=el('div',undefined,'agent-events');for(const event of result.trace){if(!event.tool_id)continue;const row=el('div',event.tool_id);row.append(el('small',event.decision.verdict+' \u00b7 '+event.decision.rule_id+' \u00b7 '+(event.dispatched?'Executed':'Withheld')));events.append(row);}holder.append(events);
    if(result.output?.answer)holder.append(readableInvoice(result.output.answer));else holder.append(el('p','No answer was released.','quiet'));
    holder.append(el('p',provider==='live'?(result.model_invoked?'Model invoked: '+result.model:'Model not invoked'):'Local task agent; no provider call.','quiet'));
    holder.append(renderRecovery(result));const technical=el('details');technical.append(el('summary','Agent evidence'),AgentXJson.createJsonViewer(result,{label:'Agent evidence'}));holder.append(technical);$('upload-agent-result').replaceChildren(holder);status('Agent test complete.');
  });
  clearResult();syncControls();
})();
