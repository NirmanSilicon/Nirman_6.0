// Drive the existing Vite dashboard in headless Chrome against the real backend.
// The script prints no passwords or tokens and seeds only through public API routes.
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import path from 'node:path';

const BACKEND = 'http://127.0.0.1:8000/api/v1';
const DASHBOARD_URL = 'http://localhost:5000/';
const CDP_PORT = 9223;
const CHROME =
  process.env.SAHYOG_CHROME_PATH ??
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ROOT = process.cwd();
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function api(method, route, { body, token, form } = {}) {
  const headers = { Accept: 'application/json' };
  let payload;
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  } else if (form !== undefined) {
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    payload = new URLSearchParams(form).toString();
  }
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${BACKEND}${route}`, {
    method,
    headers,
    body: payload,
  });
  const text = await response.text();
  const parsed = text ? JSON.parse(text) : null;
  if (!response.ok) {
    throw new Error(
      `${method} ${route}: HTTP ${response.status} ${JSON.stringify(parsed)}`,
    );
  }
  return parsed;
}

async function createIdentity(role, tag) {
  const loginIdentifier = `${role.toLowerCase()}-${tag}@sahyog.test`;
  const password = `Browser-${randomUUID()}`;
  const registered = await api('POST', '/auth/register', {
    body: { login_identifier: loginIdentifier, password, role },
  });
  const tokenBody = await api('POST', '/auth/token', {
    form: { username: loginIdentifier, password },
  });
  return { userId: registered.user_id, token: tokenBody.access_token };
}

async function prepareRealIncident(subject, tag) {
  const run = await api('POST', '/demo/runs', {
    token: subject.token,
    body: {
      scenario: 'FALSE_ALARM',
      start_idempotency_key: `browser-start-${tag}`,
    },
  });
  const start = Date.now() - 16000;
  const readings = [];
  for (const [index, bpm] of [72, 71, 100, 101, 99, 102, 100, 103].entries()) {
    const observedAt = new Date(start + index * 2000).toISOString();
    const result = await api('POST', '/readings', {
      token: subject.token,
      body: {
        demo_run_id: run.demo_run_id,
        source_kind: 'SIMULATED',
        heart_rate_bpm: bpm,
        observed_at: observedAt,
        activity_context: 'RESTING',
        source_record_id: `browser-sample-${tag}-${index}`,
        ingestion_idempotency_key: `browser-ingest-${tag}-${index}`,
      },
    });
    readings.push(result);
  }
  const detected = readings.find(
    (item) => item.detection_status === 'ANOMALY_DETECTED',
  );
  if (!detected?.incident_id) {
    throw new Error('Backend did not create an incident from simulated readings.');
  }
  const resolved = await api(
    'POST',
    `/incidents/${detected.incident_id}/verification`,
    {
      token: subject.token,
      body: {
        response: 'I_AM_OK',
        idempotency_key: `browser-verify-${tag}`,
        request_reference: `browser-request-${tag}`,
      },
    },
  );
  return {
    demoRunId: run.demo_run_id,
    incidentId: detected.incident_id,
    finalIncidentStatus: resolved.status,
  };
}

async function waitForHttp(url, timeoutMs) {
  const started = Date.now();
  let lastError;
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
      lastError = new Error(`HTTP ${response.status}`);
    } catch (error) {
      lastError = error;
    }
    await delay(250);
  }
  throw lastError ?? new Error(`Timed out waiting for ${url}`);
}

class CdpClient {
  constructor(websocket) {
    this.websocket = websocket;
    this.nextId = 0;
    this.pending = new Map();
    this.events = [];
    websocket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id && this.pending.has(message.id)) {
        const { resolve, reject } = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) reject(new Error(JSON.stringify(message.error)));
        else resolve(message.result);
      } else if (message.method) {
        this.events.push(message);
      }
    });
  }

  send(method, params = {}) {
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.websocket.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (result.exceptionDetails) {
      const detail =
        result.exceptionDetails.exception?.description ??
        result.exceptionDetails.text;
      throw new Error(detail);
    }
    return result.result.value;
  }

  async waitFor(expression, timeoutMs = 30000) {
    const started = Date.now();
    let lastValue;
    while (Date.now() - started < timeoutMs) {
      lastValue = await this.evaluate(expression);
      if (lastValue) return lastValue;
      await delay(250);
    }
    let visibleText;
    try {
      visibleText = await this.evaluate('document.body?.innerText?.slice(0, 3000)');
    } catch (error) {
      visibleText = String(error);
    }
    throw new Error(
      `Timed out waiting for browser condition: ${expression}; last=${lastValue}; body=${visibleText}`,
    );
  }
}

async function main() {
  const tag = randomUUID().slice(0, 12);
  const subject = await createIdentity('SUBJECT', tag);
  const caregiver = await createIdentity('CAREGIVER', tag);
  await api('POST', '/authorizations', {
    token: subject.token,
    body: { caregiver_user_id: caregiver.userId },
  });
  const incident = await prepareRealIncident(subject, tag);

  const profile = path.join(
    process.env.TEMP ?? 'C:\\Users\\Lenovo\\AppData\\Local\\Temp',
    `sahyog-chrome-${tag}`,
  );
  const chrome = spawn(
    CHROME,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--window-size=1440,1000',
      `--remote-debugging-port=${CDP_PORT}`,
      `--user-data-dir=${profile}`,
      DASHBOARD_URL,
    ],
    { stdio: 'ignore' },
  );

  try {
    await waitForHttp(`http://127.0.0.1:${CDP_PORT}/json/version`, 20000);
    let targets = [];
    for (let attempt = 0; attempt < 40; attempt += 1) {
      targets = await (
        await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)
      ).json();
      if (targets.some((target) => target.url.includes('localhost:5000'))) break;
      await delay(250);
    }
    const target = targets.find((item) => item.url.includes('localhost:5000'));
    if (!target) throw new Error('Chrome did not open the SAHYOG dashboard.');

    const websocket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      websocket.addEventListener('open', resolve, { once: true });
      websocket.addEventListener('error', reject, { once: true });
    });
    const cdp = new CdpClient(websocket);
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Network.enable');
    await cdp.send('Log.enable');

    await cdp.send('Page.navigate', { url: DASHBOARD_URL });
    await cdp.waitFor(
      `document.readyState === 'complete' && location.href.includes('localhost:5000')`,
      20000,
    );
    await cdp.evaluate(
      `sessionStorage.setItem('sahyog_token', ${JSON.stringify(caregiver.token)}); true`,
    );
    cdp.events.length = 0;
    await cdp.send('Page.reload', { ignoreCache: true });

    const bodyText = await cdp.waitFor(
      `(() => { const text = document.body?.innerText ?? ''; return text.toUpperCase().includes('MONITORING STATUS') ? text : false; })()`,
      40000,
    );
    await delay(2000);
    const finalText = await cdp.evaluate('document.body.innerText');
    const title = await cdp.evaluate('document.title');
    const currentUrl = await cdp.evaluate('location.href');
    const screenshot = await cdp.send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: false,
    });
    writeFileSync(
      path.join(ROOT, 'browser_dashboard.png'),
      Buffer.from(screenshot.data, 'base64'),
    );

    const apiResponses = cdp.events
      .filter((event) => event.method === 'Network.responseReceived')
      .map((event) => ({
        url: event.params.response.url,
        status: event.params.response.status,
      }))
      .filter((item) => item.url.includes('localhost:8000/api/v1'));
    const consoleErrors = cdp.events
      .filter(
        (event) =>
          (event.method === 'Runtime.consoleAPICalled' &&
            event.params.type === 'error') ||
          (event.method === 'Log.entryAdded' &&
            event.params.entry.level === 'error'),
      )
      .map((event) => JSON.stringify(event.params));

    const failedResponses = apiResponses.filter((item) => item.status >= 400);
    if (!title.includes('SAHYOG')) throw new Error(`Unexpected page title: ${title}`);
    if (!finalText.toUpperCase().includes('MONITORING STATUS')) {
      throw new Error('Dashboard did not render monitoring status.');
    }
    if (failedResponses.length > 0) {
      throw new Error(`Browser API failures: ${JSON.stringify(failedResponses)}`);
    }

    const evidence = {
      dashboardUrl: DASHBOARD_URL,
      browserUrl: currentUrl,
      title,
      subjectUserId: subject.userId,
      caregiverUserId: caregiver.userId,
      demoRunId: incident.demoRunId,
      incidentId: incident.incidentId,
      incidentStatus: incident.finalIncidentStatus,
      renderedBodyExcerpt: finalText.slice(0, 3000),
      initialReadyTextExcerpt: bodyText.slice(0, 500),
      apiResponses,
      consoleErrors,
      screenshot: 'browser_dashboard.png',
    };
    writeFileSync(
      path.join(ROOT, 'browser_evidence.json'),
      JSON.stringify(evidence, null, 2),
    );
    console.log(JSON.stringify(evidence, null, 2));
    websocket.close();
  } finally {
    chrome.kill();
  }
}

main().catch((error) => {
  console.error(error.stack ?? String(error));
  process.exitCode = 1;
});
