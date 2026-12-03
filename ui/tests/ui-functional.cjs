'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const playwrightRoot = process.env.PLAYWRIGHT_MODULE_ROOT;
if (!playwrightRoot) throw new Error('Set PLAYWRIGHT_MODULE_ROOT to the existing local Node modules directory.');
const { chromium } = require(require.resolve('playwright', { paths: [playwrightRoot] }));
const browserPath = process.env.PRISMA_TEST_BROWSER || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const pagePath = path.resolve(__dirname, '..', 'index.html');
const fifthTabFixturePath = path.join(__dirname, 'fixtures', 'fifth-tab.html');
const resultPath = process.env.UI_TEST_RESULTS;
const screenshotPath = process.env.UI_TEST_SCREENSHOT;
const actorSelectorScreenshotPath = process.env.UI_ACTOR_SELECTOR_SCREENSHOT;
const receiptCheckScreenshotPath = process.env.UI_RECEIPT_CHECK_SCREENSHOT;
const testFilter = process.env.UI_TEST_FILTER || '';
const executorUnavailableGuidance = 'CHIM delivery is waiting for fresh game activity. With Sealed Fates dev.31 or later, leave Skyrim unpaused so normal CHIM polling can update it. Earlier supported versions need a recent managed-NPC report. Keep CHIM Interaction On where that setting is available. Resume this same saved letter; do not send a new copy.';
const connectionPendingScreenshotPath = process.env.UI_CONNECTION_PENDING_SCREENSHOT;
const connectionSetupErrorScreenshotPath = process.env.UI_CONNECTION_SETUP_ERROR_SCREENSHOT;
const nativeRefusalScreenshotPath = process.env.UI_NATIVE_REFUSAL_SCREENSHOT;
const nativeRecoveryScreenshotPath = process.env.UI_NATIVE_RECOVERY_SCREENSHOT;
const letterRecoveryScreenshotPath = process.env.UI_LETTER_RECOVERY_SCREENSHOT;
const letterResumeScreenshotPath = process.env.UI_LETTER_RESUME_SCREENSHOT;
const letterResumePaginationScreenshotPath = process.env.UI_LETTER_RESUME_PAGINATION_SCREENSHOT;
const results = [];
let uuidCounter = 1;

async function test(name, run) {
  if (testFilter && !name.toLowerCase().includes(testFilter.toLowerCase())) return;
  try {
    await run();
    results.push({ name, status: 'passed' });
  } catch (error) {
    results.push({ name, status: 'failed', error: String(error.message || error) });
  }
}

function fifthTabDocument() {
  const html = fs.readFileSync(pagePath, 'utf8');
  const fixture = fs.readFileSync(fifthTabFixturePath, 'utf8');
  const css = fs.readFileSync(path.resolve(__dirname, '..', 'app.css'), 'utf8');
  const js = fs.readFileSync(path.resolve(__dirname, '..', 'app.js'), 'utf8');
  assert.ok(!js.includes('</script'), 'inline fixture must not terminate its script element');
  assert.ok(html.includes('<link rel="stylesheet" href="./app.css">'), 'entrypoint stylesheet marker exists');
  assert.ok(html.includes('<script src="./app.js" defer></script>'), 'entrypoint script marker exists');
  assert.ok(html.includes('</nav>'), 'entrypoint tab navigation exists');
  assert.ok(html.includes('<section id="panel-pcv"'), 'entrypoint panel insertion point exists');
  const buttonEnd = fixture.indexOf('</button>') + '</button>'.length;
  const panelStart = fixture.indexOf('<section id="panel-fixture"');
  const panelEnd = fixture.lastIndexOf('</section>') + '</section>'.length;
  assert.ok(buttonEnd > '</button>'.length && panelStart >= 0 && panelEnd > panelStart, 'fixture contains a tab and matching panel');
  const fixtureTab = fixture.slice(0, buttonEnd);
  const fixturePanel = fixture.slice(panelStart, panelEnd);
  return html
    .replace('<link rel="stylesheet" href="./app.css">', `<style>${css}</style>`)
    .replace('<script src="./app.js" defer></script>', '')
    .replace('</nav>', `${fixtureTab}\n    </nav>`)
    .replace('<section id="panel-pcv"', `${fixturePanel}\n\n    <section id="panel-pcv"`)
    .replace('</body>', `<script>${js}</script>\n</body>`);
}

async function openPage(browser, inlineDocument = null, bootstrapTimeoutMs = null, fastConnectionPolling = false) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  const externalRequests = [];
  page.on('request', (request) => {
    if (!request.url().startsWith('file://')) externalRequests.push(request.url());
  });
  await page.addInitScript(({ testBootstrapTimeoutMs, testFastConnectionPolling }) => {
    const nativeSetTimeout = window.setTimeout.bind(window);
    window.__fastConnectionTimeout = false;
    window.setTimeout = (callback, delay, ...args) => {
      let effectiveDelay = delay;
      if (delay === 20000 && window.__fastConnectionTimeout) {
        effectiveDelay = 0;
        window.__fastConnectionTimeout = false;
      }
      else if (delay === 20000 && Number.isInteger(testBootstrapTimeoutMs) && testBootstrapTimeoutMs >= 0) effectiveDelay = testBootstrapTimeoutMs;
      else if (delay === 1000 && testFastConnectionPolling) effectiveDelay = 0;
      return nativeSetTimeout(callback, effectiveDelay, ...args);
    };
    window.__networkAttempts = [];
    window.__bridgeRequests = [];
    window.__throwAfterRecord = null;
    const rejectNetwork = (kind) => (...args) => {
      window.__networkAttempts.push({ kind, target: String(args[0] ?? '') });
      throw new Error('Browser network is disabled in this test.');
    };
    window.fetch = rejectNetwork('fetch');
    window.XMLHttpRequest = class { open(...args) { rejectNetwork('xhr')(...args); } send(...args) { rejectNetwork('xhr')(...args); } };
    window.WebSocket = class { constructor(...args) { rejectNetwork('websocket')(...args); } };
    window.EventSource = class { constructor(...args) { rejectNetwork('eventsource')(...args); } };
    try { Object.defineProperty(navigator, 'sendBeacon', { configurable: true, value: rejectNetwork('sendBeacon') }); } catch {}
    window.PRISMA = Object.freeze({ testSentinel: true });
    window.departmentRequest = (raw) => {
      let request;
      try { request = JSON.parse(raw); window.__bridgeRequests.push(request); }
      catch { window.__bridgeRequests.push({ malformed: true }); }
      if (request && request.operation === window.__throwAfterRecord) throw new Error('Synthetic throw after native dispatch began.');
    };
  }, { testBootstrapTimeoutMs: bootstrapTimeoutMs, testFastConnectionPolling: fastConnectionPolling });
  if (inlineDocument) await page.setContent(inlineDocument);
  else await page.goto(pathToFileURL(pagePath).href);
  page.__externalRequests = externalRequests;
  return page;
}

function newUuid() {
  const tail = String(uuidCounter++).padStart(12, '0');
  return `00000000-0000-4000-8000-${tail}`;
}

async function initialize(page, viewToken = newUuid(), nativeGeneration = '1') {
  const previous = await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'bootstrap').length);
  await page.evaluate(({ viewToken, nativeGeneration }) => window.departmentInitialize(JSON.stringify({
    version: 1, viewToken, nativeGeneration, serverContext: null,
  })), { viewToken, nativeGeneration });
  await page.waitForFunction((previous) => window.__bridgeRequests.filter((request) => request.operation === 'bootstrap').length > previous, previous);
  return latestRequest(page, 'bootstrap');
}

async function latestRequest(page, operation) {
  return page.evaluate((operation) => {
    const matches = window.__bridgeRequests.filter((request) => request.operation === operation);
    return matches.at(-1) || null;
  }, operation);
}

async function waitForOperationCount(page, operation, count, timeout = 1500) {
  await page.waitForFunction(({ operation, count }) => window.__bridgeRequests.filter((request) => request.operation === operation).length === count,
    { operation, count }, { timeout });
}

async function respond(page, request, data, overrides = {}) {
  const context = overrides.context ?? request.context;
  const response = {
    version: overrides.version ?? request.version,
    requestId: overrides.requestId ?? request.requestId,
    operation: overrides.operation ?? request.operation,
    context: overrides.context ?? context,
    ok: overrides.ok ?? true,
  };
  if (response.ok) response.data = data;
  else response.error = overrides.error ?? { code: 'unauthorized', message: 'Authentication required.' };
  return page.evaluate((json) => window.departmentReceive(JSON.stringify(json)), response);
}

async function saveScreenshot(page, target) {
  if (!target) return;
  fs.mkdirSync(path.dirname(target), { recursive: true });
  await page.screenshot({ path: target, fullPage: true });
}

function catalogPage(actors, { revision = 'a'.repeat(64), nextCursor = null, limited = false } = {}) {
  return { actors, limited, revision, nextCursor };
}

function authenticatedData(serverContext = 'scope-test-1', scopeToken = 'A'.repeat(43), overrides = {}) {
  return {
    authenticated: true,
    authRequired: false,
    serverContext,
    scopeToken,
    capabilities: { pcv: true, mp: true, sas: true, correspondence: true, brainwash: true, ...(overrides.capabilities || {}) },
    access: { pcv: true, inspector: true, compose: true, authorDetail: false, brainwash: true, ...(overrides.access || {}) },
    perspectives: overrides.perspectives || {
      mp: { choices: [{ actorKey: 'actor:mp-owner', label: '<img src=x onerror=window.__xss=1>' }, { actorKey: 'npc:captain', label: 'Captain Snide' }], limited: false },
      sas: { choices: [{ actorKey: 'actor:sas-owner', label: 'Captain Snide' }], limited: false },
    },
  };
}

function unauthenticatedData() {
  return {
    authenticated: false,
    authRequired: true,
    serverContext: null,
    scopeToken: null,
    capabilities: { pcv: true, mp: true, sas: true, correspondence: true, brainwash: true },
    access: { pcv: false, inspector: false, compose: false, authorDetail: false, brainwash: false },
  };
}

async function authenticatedPage(browser, serverContext = 'scope-test-1', scopeToken = 'A'.repeat(43), overrides = {}) {
  const page = await openPage(browser);
  const request = await initialize(page);
  assert.match(request.requestId, /^[0-9a-f-]{36}$/i, 'requestId must be a UUID');
  assert.equal(request.context.serverContext, null, 'bootstrap must start without a server context');
  const bootstrap = authenticatedData(serverContext, scopeToken, overrides);
  await respond(page, request, bootstrap);
  if (overrides.skipPendingReadReply !== true && bootstrap.authenticated && bootstrap.capabilities.correspondence && bootstrap.access.compose) {
    await page.waitForFunction(() => window.__bridgeRequests.some((item) => item.operation === 'correspondence.pending.read'));
    const pending = await latestRequest(page, 'correspondence.pending.read');
    if (overrides.pendingReadError) {
      await respond(page, pending, null, { ok: false, error: overrides.pendingReadError });
    } else {
      const data = Object.prototype.hasOwnProperty.call(overrides, 'pendingReadData')
        ? overrides.pendingReadData
        : { operations: [], limited: false, nextCursor: null };
      await respond(page, pending, data);
    }
  }
  return page;
}

async function authenticatedAfterUnauthenticatedBootstrap(browser, serverContext = 'scope-test-1', scopeToken = 'A'.repeat(43)) {
  const page = await openPage(browser);
  const initial = await initialize(page);
  await respond(page, initial, unauthenticatedData());
  const authenticated = await initialize(page, newUuid(), '2');
  await respond(page, authenticated, authenticatedData(serverContext, scopeToken));
  await waitForOperationCount(page, 'correspondence.pending.read', 1);
  const pending = await latestRequest(page, 'correspondence.pending.read');
  await respond(page, pending, { operations: [], limited: false, nextCursor: null });
  return page;
}

async function prepareComposer(page, body, options = {}) {
  await page.getByRole('tab', { name: 'Sealed Fates' }).click();
  await page.getByRole('button', { name: /refresh catalog and inventory/i }).click();
  const catalog = await latestRequest(page, 'correspondence.catalog.read');
  const inventory = await latestRequest(page, 'correspondence.inventory.read');
  await respond(page, catalog, catalogPage(options.actors || [
    { actorKey: 'npc:1', label: 'Writer', canWrite: true, canReceive: true, canSignAs: true },
    { actorKey: 'npc:2', label: 'Recipient', canWrite: false, canReceive: true, canSignAs: false },
  ]));
  await respond(page, inventory, options.inventory || { inventoryRevision: 'inventory-1', items: [], gold: { available: 10 } });
  await page.getByLabel('Writer').selectOption('npc:1');
  await page.getByLabel('Recipient', { exact: true }).selectOption('npc:2');
  await page.getByLabel('Letter body').fill(body);
  await page.getByRole('button', { name: /review letter/i }).click();
}

async function prepareMailbox(page, actors = [
  { actorKey: 'npc:104', label: 'Retired Envoy', canWrite: false, canReceive: false, canSignAs: false },
  { actorKey: 'npc:105', label: 'Second Envoy', canWrite: false, canReceive: false, canSignAs: false },
]) {
  await page.getByRole('tab', { name: 'Sealed Fates' }).click();
  await page.getByRole('button', { name: /refresh catalog and inventory/i }).click();
  const catalog = await latestRequest(page, 'correspondence.catalog.read');
  assert.ok(catalog, 'mailbox setup reads the authorized actor catalog');
  await respond(page, catalog, catalogPage(actors));
  await page.getByRole('button', { name: 'Mailboxes' }).click();
  return page.getByLabel('Recipient mailbox');
}

async function prepareUncertainPaidLetter(page, body) {
  await prepareComposer(page, body, {
    inventory: { inventoryRevision: 'uncertain-paid-1', items: [], gold: { available: 10 } },
  });
  await page.locator('#gold-amount').fill('5');
  await page.getByRole('button', { name: /review letter/i }).click();
  await page.locator('#letter-send').click();
  const compose = await latestRequest(page, 'correspondence.compose');
  await respond(page, compose, null, { ok: false, error: { code: 'unavailable', message: 'Synthetic uncertain result.', dispatched: true } });
  await page.waitForFunction(() => !document.getElementById('letter-pending-refresh').disabled);
  return compose;
}
async function prepareActivePcv(page, revision = 'roster-pcv-unavailable') {
  await page.getByRole('tab', { name: 'Private Conversation' }).click();
  await page.getByRole('button', { name: /refresh cast and status/i }).click();
  const roster = await latestRequest(page, 'pcv.roster.read');
  const readStatus = await latestRequest(page, 'pcv.status.read');
  const scene = { enabled: true, scene_mode: 'pair', actor_a: 'npc:one', actor_b: 'npc:two', exclude_player: true, bystander_mode: 'exclude', pace: 'normal' };
  const activeId = newUuid();
  await respond(page, roster, { revision, state: 'ready', actors: [
    { actorKey: 'npc:one', label: 'Countess One', eligibility: 'eligible', reason: null },
    { actorKey: 'npc:two', label: 'Countess Two', eligibility: 'eligible', reason: null },
  ], limited: false });
  await respond(page, readStatus, { state: 'active', activeConfigId: activeId, pendingConfigId: null, active: scene, pending: null });
  await page.waitForFunction(() => !document.getElementById('pcv-refresh').disabled);
  return { scene, activeId };
}

async function refreshPcv(page, status) {
  await page.getByRole('button', { name: /refresh cast and status/i }).click();
  const roster = await latestRequest(page, 'pcv.roster.read');
  const readStatus = await latestRequest(page, 'pcv.status.read');
  await respond(page, roster, { revision: 'roster-pcv-unavailable-refresh', state: 'ready', actors: [
    { actorKey: 'npc:one', label: 'Countess One', eligibility: 'eligible', reason: null },
    { actorKey: 'npc:two', label: 'Countess Two', eligibility: 'eligible', reason: null },
  ], limited: false });
  await respond(page, readStatus, status);
  await page.waitForFunction(() => !document.getElementById('pcv-refresh').disabled);
}

async function main() {
  if (!fs.existsSync(pagePath)) {
    results.push({ name: 'renders the approved shell', status: 'failed', error: 'UI entrypoint is missing.' });
  } else {
    if (!fs.existsSync(browserPath)) throw new Error(`Existing local browser not found: ${browserPath}`);
    const browser = await chromium.launch({ headless: true, executablePath: browserPath });

    await test('renders the approved title and tabs without network or framework-global replacement', async () => {
      const page = await openPage(browser);
      assert.equal(await page.title(), 'World of Drama Llama: The Department of Questionable Decisions');
      assert.equal(await page.getByRole('heading', { level: 1 }).textContent(), 'The Department of Questionable Decisions');
      assert.equal(await page.getByText('World of Drama Llama', { exact: true }).count(), 1, 'franchise branding appears once in the visible shell');
      assert.equal(await page.getByText('Conversations, relationships, grudges, and suspicious mail.', { exact: true }).count(), 1);
      for (const name of ['Private Conversation', 'Mind Poisoning', 'Sworn & Scorned', 'Sealed Fates']) assert.equal(await page.getByRole('tab', { name }).count(), 1);
      assert.equal(await page.evaluate(() => window.PRISMA.testSentinel), true);
      assert.equal(await page.evaluate(() => typeof window.departmentInitialize), 'function');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.length), 0, 'request before native initialize');
      await page.evaluate(() => {
        try { window.fetch('https://blocked.invalid/'); } catch {}
        try { new XMLHttpRequest().open('GET', 'https://blocked.invalid/'); } catch {}
        try { new WebSocket('wss://blocked.invalid/'); } catch {}
        try { new EventSource('https://blocked.invalid/'); } catch {}
        try { navigator.sendBeacon('https://blocked.invalid/', 'x'); } catch {}
      });
      assert.deepEqual((await page.evaluate(() => window.__networkAttempts.map((item) => item.kind))).sort(), ['eventsource', 'fetch', 'sendBeacon', 'websocket', 'xhr']);
      assert.deepEqual(page.__externalRequests, [], 'all page resources must be local');
      await page.close();
    });

    await test('uses one fresh bootstrap per native open and denies private operations without auth', async () => {
      const page = await openPage(browser);
      const bootstrap = await initialize(page);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'bootstrap').length), 1);
      await respond(page, bootstrap, {
        authenticated: false, authRequired: true, serverContext: null, scopeToken: null,
        capabilities: { pcv: true, mp: true, sas: true, correspondence: true, brainwash: true },
        access: { pcv: false, inspector: false, compose: false, authorDetail: false, brainwash: false },
      });
      await page.locator('#connection-status').getByText('Connecting to CHIM').waitFor();
      assert.equal(await page.locator('#permission-status').innerText(), 'Setting up the connection with CHIM.');
      assert.equal(await page.locator('#pcv-state').innerText(), 'Private Conversation becomes available after CHIM connects.');
      for (const tabName of ['Mind Poisoning', 'Sworn & Scorned', 'Sealed Fates', 'Private Conversation']) await page.getByRole('tab', { name: tabName }).click();
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'connection.begin').length), 1);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => !['bootstrap', 'connection.begin'].includes(request.operation)).length), 0,
        'automatic connection does not enable private operations');
      await page.close();
    });

    await test('keeps the missing PCV permission message for an authenticated session', async () => {
      const page = await authenticatedPage(browser, 'no-pcv-access', 'C'.repeat(43), {
        capabilities: { pcv: true },
        access: { pcv: false },
      });
      await page.getByRole('tab', { name: 'Private Conversation' }).click();
      assert.equal(await page.locator('#pcv-state').innerText(), 'This CHIM session does not have Private Conversation permission.');
      await page.close();
    });

    await test('keeps a bootstrap unavailable error visible with a safe next step and private controls disabled', async () => {
      const page = await openPage(browser);
      const bootstrap = await initialize(page);
      await respond(page, bootstrap, null, { ok: false, error: { code: 'unavailable', message: 'UNTRUSTED_BACKEND_DETAILS' } });
      await page.waitForFunction(() => document.getElementById('connection-status').textContent !== 'Connecting to CHIM', null, { timeout: 1000 });
      assert.match(await page.locator('#connection-status').innerText(), /feature is unavailable/i);
      assert.equal(await page.locator('#permission-status').innerText(), 'Select Retry connection to try again.');
      assert.equal(await page.locator('#connection-status').innerText().then((text) => text.includes('UNTRUSTED_BACKEND_DETAILS')), false,
        'native error prose is never rendered');
      for (const id of ['pcv-refresh', 'mp-refresh', 'sas-refresh', 'mail-refresh', 'letter-review']) {
        assert.equal(await page.locator(`#${id}`).isDisabled(), true, `${id} stays disabled until bootstrap authenticates`);
      }
      await page.close();
    });

    await test('keeps bootstrap timeout copy visible instead of replacing it with authentication required', async () => {
      const page = await openPage(browser, null, 1);
      await initialize(page);
      await page.waitForFunction(() => document.getElementById('connection-status').textContent !== 'Connecting to CHIM', null, { timeout: 1000 });
      assert.match(await page.locator('#connection-status').innerText(), /bootstrap request timed out/i);
      assert.equal(await page.locator('#permission-status').innerText(), 'Select Retry connection to try again.');
      assert.equal(await page.locator('#pcv-refresh').isDisabled(), true);
      await page.close();
    });

    await test('a stale bootstrap failure cannot replace the reopened view state', async () => {
      const page = await openPage(browser);
      const oldRequest = await initialize(page);
      const newView = newUuid();
      await page.evaluate(({ viewToken }) => window.departmentInitialize(JSON.stringify({
        version: 1, viewToken, nativeGeneration: '2', serverContext: null,
      })), { viewToken: newView });
      await page.waitForFunction(() => window.__bridgeRequests.filter((request) => request.operation === 'bootstrap').length === 2);
      const accepted = await page.evaluate((request) => window.departmentReceive(JSON.stringify({
        version: request.version, requestId: request.requestId, operation: request.operation, context: request.context,
        ok: false, error: { code: 'unavailable', message: 'STALE_BACKEND_DETAILS' },
      })), oldRequest);
      assert.equal(accepted, false, 'the old bootstrap response is rejected after the view reopens');
      assert.equal(await page.locator('#connection-status').innerText(), 'Connecting to CHIM');
      const current = await latestRequest(page, 'bootstrap');
      await respond(page, current, authenticatedData('reopened-scope', 'B'.repeat(43)));
      await page.locator('#connection-status').getByText('Connected to CHIM').waitFor();
      assert.equal(await page.locator('body').innerText().then((text) => text.includes('STALE_BACKEND_DETAILS')), false);
      await page.close();
    });

    await test('unauthenticated bootstrap automatically connects once and approved status bootstraps the same view', async () => {
      const page = await openPage(browser);
      const firstBootstrap = await initialize(page);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'connection.begin').length), 0,
        'setup does not begin before bootstrap identifies an unauthenticated session');
      await respond(page, firstBootstrap, unauthenticatedData());
      await page.waitForFunction(() => window.__bridgeRequests.filter((request) => request.operation === 'connection.begin').length === 1,
        null, { timeout: 1500 });
      const begin = await latestRequest(page, 'connection.begin');
      assert.deepEqual(begin.payload, {});
      assert.equal(await page.locator('#retry-connection').isHidden(), true, 'ordinary first-run setup has no manual action');
      const visibleText = await page.locator('body').innerText();
      assert.doesNotMatch(visibleText, /Connect to CHIM|Check connection|approval page|approve this game/i);
      const duplicateInit = await page.evaluate((request) => window.departmentInitialize(JSON.stringify({
        version: 1, viewToken: request.context.viewToken, nativeGeneration: request.context.nativeGeneration, serverContext: null,
      })), firstBootstrap);
      assert.equal(duplicateInit, true, 'the same live view acknowledges duplicate initialization without starting another setup orchestration');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'connection.begin').length), 1);

      await respond(page, begin, { state: 'pending' });
      assert.equal(await page.locator('#connection-status').innerText(), 'Connecting to CHIM');
      assert.equal(await page.locator('#retry-connection').isHidden(), true, 'retry stays hidden while setup is progressing');
      await saveScreenshot(page, connectionPendingScreenshotPath);
      await page.waitForFunction(() => window.__bridgeRequests.filter((request) => request.operation === 'connection.status').length === 1,
        null, { timeout: 2500 });
      const status = await latestRequest(page, 'connection.status');
      assert.deepEqual(status.payload, {});
      await respond(page, status, { state: 'approved' });
      await page.waitForFunction(() => window.__bridgeRequests.filter((request) => request.operation === 'bootstrap').length === 2);
      const refreshedBootstrap = await latestRequest(page, 'bootstrap');
      assert.equal(refreshedBootstrap.context.viewToken, firstBootstrap.context.viewToken);
      assert.equal(refreshedBootstrap.context.nativeGeneration, firstBootstrap.context.nativeGeneration);
      assert.equal(refreshedBootstrap.context.serverContext, null);
      await respond(page, refreshedBootstrap, authenticatedData('connection-approved-scope', 'C'.repeat(43)));
      await page.getByText('Connected to CHIM', { exact: true }).waitFor();
      assert.equal(await page.locator('#connection-actions').isHidden(), true);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'connection.begin').length), 1);
      assert.equal(await page.evaluate(() => window.__networkAttempts.length), 0, 'connection setup stays on the native bridge');
      await page.close();
    });

    await test('authorization loss exposes Retry connection and refreshes bootstrap without replaying the read', async () => {
      const page = await authenticatedPage(browser, 'revoked-scope', 'R'.repeat(43));
      await page.getByRole('tab', { name: 'Private Conversation' }).click();
      await page.getByRole('button', { name: /refresh cast and status/i }).click();
      const roster = await latestRequest(page, 'pcv.roster.read');
      await respond(page, roster, null, { ok: false, error: { code: 'stale_context', message: 'UNTRUSTED_SCOPE_DETAILS' } });
      assert.equal(await page.getByRole('button', { name: 'Retry connection' }).isVisible(), true);

      await page.getByRole('button', { name: 'Retry connection' }).click();
      await page.waitForFunction(() => window.__bridgeRequests.filter((request) => request.operation === 'bootstrap').length === 2);
      const bootstrap = await latestRequest(page, 'bootstrap');
      await respond(page, bootstrap, authenticatedData('revoked-scope', 'R'.repeat(43)));
      await page.getByText('Connected to CHIM', { exact: true }).waitFor();
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.roster.read').length), 1,
        'the old read is not automatically replayed');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'connection.begin').length), 0);
      assert.equal(await page.locator('body').innerText().then((value) => value.includes('UNTRUSTED_SCOPE_DETAILS')), false);
      await page.close();
    });

    await test('connection setup failures expose Retry connection without an automatic retry loop', async () => {
      const page = await openPage(browser, null, null, true);
      const bootstrap = await initialize(page);
      await respond(page, bootstrap, unauthenticatedData());
      await waitForOperationCount(page, 'connection.begin', 1);
      const begin = await latestRequest(page, 'connection.begin');
      await respond(page, begin, null, { ok: false, error: { code: 'connection_setup_required', message: 'UNTRUSTED_SETUP_DETAILS' } });
      assert.equal(await page.locator('#connection-status').innerText(), 'Connection could not be started');
      assert.equal(await page.locator('#permission-status').innerText(),
        'CHIM’s server address could not be determined. Check that CHIM is connected, then restart Skyrim.');
      assert.equal(await page.getByRole('button', { name: 'Retry connection' }).isVisible(), true);
      await saveScreenshot(page, connectionSetupErrorScreenshotPath);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'connection.begin').length), 1);
      assert.equal(await page.locator('body').innerText().then((text) => text.includes('UNTRUSTED_SETUP_DETAILS')), false);

      await page.getByRole('button', { name: 'Retry connection' }).click();
      await waitForOperationCount(page, 'connection.begin', 2);
      const retry = await latestRequest(page, 'connection.begin');
      assert.deepEqual(retry.payload, {});
      await respond(page, retry, { state: 'expired' });
      assert.equal(await page.locator('#connection-status').innerText(), 'Connection request expired');
      assert.equal(await page.getByRole('button', { name: 'Retry connection' }).isVisible(), true);
      await page.waitForTimeout(25);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'connection.begin').length), 2,
        'failure and expiration do not trigger a hidden begin loop');
      await page.close();
    });

    await test('connection setup stops after twelve pending polls and retry does not loop after an unauthenticated rebootstrap', async () => {
      const page = await openPage(browser, null, null, true);
      const bootstrap = await initialize(page);
      await respond(page, bootstrap, unauthenticatedData());
      await waitForOperationCount(page, 'connection.begin', 1);
      await respond(page, await latestRequest(page, 'connection.begin'), { state: 'pending' });

      for (let attempt = 1; attempt <= 12; attempt += 1) {
        await waitForOperationCount(page, 'connection.status', attempt, 2000);
        const status = await latestRequest(page, 'connection.status');
        assert.deepEqual(status.payload, {});
        await respond(page, status, { state: 'pending' });
      }
      assert.equal(await page.locator('#connection-status').innerText(), 'Connection is taking longer than expected.');
      assert.equal(await page.getByRole('button', { name: 'Retry connection' }).isVisible(), true);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'connection.status').length), 12);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'connection.begin').length), 1);

      await page.getByRole('button', { name: 'Retry connection' }).click();
      await waitForOperationCount(page, 'connection.begin', 2);
      const retry = await latestRequest(page, 'connection.begin');
      await respond(page, retry, { state: 'approved' });
      await page.waitForFunction(() => window.__bridgeRequests.filter((request) => request.operation === 'bootstrap').length === 2);
      const refreshedBootstrap = await latestRequest(page, 'bootstrap');
      assert.equal(refreshedBootstrap.context.serverContext, null);
      await respond(page, refreshedBootstrap, unauthenticatedData());
      await page.waitForTimeout(25);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'connection.begin').length), 2,
        'one unsuccessful fresh bootstrap does not auto-start another begin');
      assert.equal(await page.getByRole('button', { name: 'Retry connection' }).isVisible(), true);
      await page.close();
    });

    await test('a timed out begin queries native status instead of issuing another begin', async () => {
      const page = await openPage(browser, null, null, true);
      const bootstrap = await initialize(page);
      await page.evaluate(() => { window.__fastConnectionTimeout = true; });
      await respond(page, bootstrap, unauthenticatedData());
      await waitForOperationCount(page, 'connection.begin', 1);
      await waitForOperationCount(page, 'connection.status', 1);
      const status = await latestRequest(page, 'connection.status');
      assert.equal(await respond(page, status, { state: 'approved' }), true);
      await page.waitForFunction(() => window.__bridgeRequests.filter((request) => request.operation === 'bootstrap').length === 2);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'connection.begin').length), 1);
      assert.deepEqual(status.payload, {});
      await page.close();
    });

    await test('closing cancels polling and late setup replies cannot change the reopened view', async () => {
      const page = await openPage(browser);
      const initial = await initialize(page);
      await respond(page, initial, unauthenticatedData());
      await waitForOperationCount(page, 'connection.begin', 1);
      const oldBegin = await latestRequest(page, 'connection.begin');
      await respond(page, oldBegin, { state: 'pending' });
      await page.getByRole('button', { name: 'Close' }).click();

      const reopened = await initialize(page, newUuid(), '2');
      await respond(page, reopened, unauthenticatedData());
      await waitForOperationCount(page, 'connection.begin', 2);
      const currentBegin = await latestRequest(page, 'connection.begin');
      await respond(page, currentBegin, { state: 'expired' });
      const oldAccepted = await page.evaluate((request) => window.departmentReceive(JSON.stringify({
        version: request.version, requestId: request.requestId, operation: request.operation, context: request.context,
        ok: true, data: { state: 'approved' },
      })), oldBegin);
      assert.equal(oldAccepted, false, 'the old connection response is rejected after reopen');
      await page.waitForTimeout(1100);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'connection.status').length), 0,
        'the old view’s scheduled poll is cancelled');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'bootstrap').length), 2,
        'a stale approval cannot trigger another bootstrap');
      assert.equal(await page.getByRole('button', { name: 'Retry connection' }).isVisible(), true);
      await page.close();
    });

    await test('rejects obsolete browser approval fields in connection replies', async () => {
      const page = await openPage(browser, null, null, true);
      const bootstrap = await initialize(page);
      await respond(page, bootstrap, unauthenticatedData());
      await waitForOperationCount(page, 'connection.begin', 1);
      const begin = await latestRequest(page, 'connection.begin');
      await respond(page, begin, { state: 'pending', approvalOpened: true, claimId: 'PRIVATE_CLAIM_ID' });
      assert.equal(await page.locator('#connection-status').innerText(), 'Connection could not be confirmed');
      assert.equal(await page.getByRole('button', { name: 'Retry connection' }).isVisible(), true);
      assert.doesNotMatch(await page.locator('body').innerText(), /PRIVATE_CLAIM_ID|approval page|approve this game/i);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'connection.status').length), 0);
      await page.close();
    });

    await test('ignores old view and generation responses and never reuses context on reopen', async () => {
      const page = await openPage(browser);
      const oldRequest = await initialize(page, newUuid(), '1');
      const newView = newUuid();
      await page.evaluate(({ viewToken }) => window.departmentInitialize(JSON.stringify({ version: 1, viewToken, nativeGeneration: '2', serverContext: null })), { viewToken: newView });
      await page.waitForFunction(() => window.__bridgeRequests.filter((request) => request.operation === 'bootstrap').length === 2);
      const bootstrapRequests = await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'bootstrap'));
      await respond(page, oldRequest, { authenticated: true, authRequired: false, serverContext: 'stale-scope', scopeToken: 'A'.repeat(43), capabilities: { pcv: true, mp: true, sas: true, correspondence: true, brainwash: true }, access: { pcv: true, inspector: true, compose: true, authorDetail: false, brainwash: true }, perspectives: { mp: { choices: [], limited: false }, sas: { choices: [], limited: false } } });
      assert.equal(bootstrapRequests[1].context.viewToken, newView);
      assert.equal(bootstrapRequests[1].context.nativeGeneration, '2');
      assert.equal(bootstrapRequests[1].context.serverContext, null);
      const thirdView = newUuid();
      await page.evaluate(({ viewToken }) => window.departmentInitialize(JSON.stringify({ version: 1, viewToken, nativeGeneration: '2', serverContext: null })), { viewToken: thirdView });
      await page.waitForFunction(() => window.__bridgeRequests.filter((request) => request.operation === 'bootstrap').length === 3);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'bootstrap').length), 3);
      assert.equal(await page.evaluate(() => document.body.innerText.includes('stale-scope')), false);
      await page.close();
    });

    await test('renders backend labels as text, never markup', async () => {
      const page = await authenticatedPage(browser);
      await page.getByRole('tab', { name: 'Mind Poisoning' }).click();
      const perspective = page.getByLabel('Perspective');
      assert.equal(await perspective.locator('option').filter({ hasText: '<img src=x onerror=window.__xss=1>' }).count(), 1);
      assert.equal(await page.evaluate(() => window.__xss || false), false);
      assert.equal(await page.locator('img[src="x"]').count(), 0);
      await page.close();
    });

    await test('keeps permission scopes separate from plugin readiness and uses the labelled target selector', async () => {
      const page = await openPage(browser);
      const bootstrap = await initialize(page);
      await respond(page, bootstrap, authenticatedData('scope-ready', 'B'.repeat(43), { capabilities: { correspondence: false } }));
      await page.getByRole('tab', { name: 'Mind Poisoning' }).click();
      const target = page.getByRole('tabpanel', { name: 'Mind Poisoning' }).getByLabel(/Target filter/);
      assert.equal(await target.evaluate((node) => node.tagName), 'SELECT');
      assert.equal(await target.locator('option').filter({ hasText: 'Captain Snide' }).count(), 1);
      await page.getByRole('tab', { name: 'Sealed Fates' }).click();
      assert.equal(await page.locator('#mail-refresh').isDisabled(), true, 'permission does not enable an unavailable plugin');
      assert.equal(await page.locator('#mail-state').textContent().then((text) => /unavailable/i.test(text)), true);
      await page.getByRole('tab', { name: 'Private Conversation' }).click();
      assert.equal(await page.locator('#pcv-refresh').isDisabled(), false, 'correspondence readiness must not disable a separate available plugin');
      await page.close();
    });

    await test('PCV rejects a leading CHIM hash marker before bridge dispatch', async () => {
      const page = await authenticatedPage(browser, 'scope-pcv-leading-heading', 'H'.repeat(43));
      const { activeId } = await prepareActivePcv(page, 'roster-pcv-leading-heading');
      await page.getByLabel('Conversation target').selectOption('npc:one');

      const rejectedText = ' \t# Opening heading\nThe message body.';
      await page.getByLabel('Your message').fill(rejectedText);
      await page.locator('#pcv-send').click();
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.send').length), 0,
        'an initial Markdown heading is refused before bridge dispatch');
      assert.equal(await page.getByLabel('Your message').inputValue(), rejectedText, 'the rejected draft remains editable');
      assert.equal(await page.locator('#pcv-send-state').innerText(), 'ACTIVE', 'local refusal preserves the armed scene');
      assert.match(await page.locator('#pcv-send-note').innerText(), /CHIM treats a leading # as a special chat route.*remove the opening # or start with plain text.*later Markdown headings can stay/i,
        'the reason explains how to edit the draft');

      const correctedText = 'The message begins with plain text.\n# Later heading\nThe rest of the same message.';
      await page.getByLabel('Your message').fill(correctedText);
      await page.locator('#pcv-send').click();
      const send = await latestRequest(page, 'pcv.send');
      assert.equal(send.payload.text, correctedText, 'a later heading can remain in the submitted message');
      assert.equal(send.payload.expectedActiveConfigId, activeId);
      assert.equal(await page.locator('#pcv-send-state').innerText(), 'ACTIVE', 'a valid send does not discard the armed scene');
      await respond(page, send, { operationId: send.payload.operationId, state: 'prepared' });
      await waitForOperationCount(page, 'pcv.send.status', 1);
      const status = await latestRequest(page, 'pcv.send.status');
      await respond(page, status, { operationId: send.payload.operationId, state: 'unknown', expectedActiveConfigId: activeId, expectedPendingConfigId: null });
      await page.close();
    });

    await test('PCV releases a late stage refusal only for its original operation and scene', async () => {
      const scope = 'R'.repeat(43);
      const page = await authenticatedPage(browser, 'scope-pcv-stage-refusal', scope);
      const { activeId, scene } = await prepareActivePcv(page, 'roster-pcv-stage-refusal');
      await page.getByLabel('Conversation target').selectOption('npc:one');
      const draft = 'The refused message remains available for review.';
      await page.getByLabel('Your message').fill(draft);
      await page.locator('#pcv-send').click();
      const send = await latestRequest(page, 'pcv.send');
      await respond(page, send, { operationId: send.payload.operationId, state: 'unknown', phase: 'stage_uncertain' });

      let status = await latestRequest(page, 'pcv.send.status');
      await respond(page, status, { operationId: send.payload.operationId, state: 'unknown', expectedActiveConfigId: null, expectedPendingConfigId: null });
      assert.equal(await page.locator('#pcv-send').isDisabled(), true, 'unknown status keeps the send locked');
      assert.doesNotMatch(await page.locator('#pcv-send-note').innerText(), /rejected before sending/i);

      await page.getByRole('button', { name: 'Refresh send status' }).click();
      await waitForOperationCount(page, 'pcv.send.status', 2);
      status = await latestRequest(page, 'pcv.send.status');
      await respond(page, status, { operationId: send.payload.operationId, state: 'rejected', phase: 'stage_stale_revision',
        expectedActiveConfigId: newUuid(), expectedPendingConfigId: null });
      assert.equal(await page.locator('#pcv-send').isDisabled(), true, 'a different scene ID cannot release the lock');
      assert.match(await page.locator('#pcv-send-note').innerText(), /does not match the original operation scope and scene/i);

      await page.getByRole('button', { name: 'Refresh send status' }).click();
      await waitForOperationCount(page, 'pcv.send.status', 3);
      status = await latestRequest(page, 'pcv.send.status');
      await respond(page, status, { operationId: newUuid(), state: 'rejected', phase: 'stage_stale_revision',
        expectedActiveConfigId: activeId, expectedPendingConfigId: null });
      assert.equal(await page.locator('#pcv-send').isDisabled(), true, 'a stale operation ID cannot release the lock');
      assert.doesNotMatch(await page.locator('#pcv-send-note').innerText(), /rejected before sending/i);

      await page.getByRole('button', { name: 'Close' }).click();
      const reopened = await initialize(page, newUuid(), '2');
      await respond(page, reopened, authenticatedData('scope-pcv-stage-refusal-reopened', scope));
      await page.waitForFunction((draft) => document.getElementById('pcv-text').value === draft, draft);
      await waitForOperationCount(page, 'pcv.send.status', 4);
      status = await latestRequest(page, 'pcv.send.status');
      assert.equal(status.payload.operationId, send.payload.operationId, 'same-scope reconnect recovers the original operation');
      assert.equal(status.context.nativeGeneration, '2', 'status recovery uses the reopened view generation');
      assert.equal(status.context.serverContext, 'scope-pcv-stage-refusal-reopened', 'status recovery uses the restored authenticated context');
      await respond(page, status, { operationId: send.payload.operationId, state: 'rejected', phase: 'stage_refused',
        expectedActiveConfigId: activeId, expectedPendingConfigId: null });
      await page.waitForFunction(() => /PCV rejected the message before sending|Native resolved this operation as rejected/.test(
        document.getElementById('pcv-send-note').textContent));
      assert.match(await page.locator('#pcv-send-note').innerText(), /PCV rejected the message before sending.*Your draft remains/i);
      assert.equal(await page.getByLabel('Your message').inputValue(), draft, 'confirmed refusal keeps the draft');
      assert.doesNotMatch(await page.locator('#pcv-send-note').innerText(), /accepted|delivered|audio/i,
        'confirmed refusal does not imply delivery or acceptance');
      assert.equal(await page.locator('#pcv-send').isDisabled(), true, 'the reopened view waits for current owner state before another send');
      await waitForOperationCount(page, 'pcv.status.read', 2);
      const ownerRead = await latestRequest(page, 'pcv.status.read');
      assert.deepEqual(ownerRead.payload, {}, 'the late refusal requests a fresh owner read after reopen');
      await respond(page, ownerRead, { state: 'active', activeConfigId: activeId, pendingConfigId: null, active: scene, pending: null });
      await page.waitForFunction(() => document.getElementById('pcv-send-state').textContent.toLowerCase() === 'active');
      assert.equal(await page.locator('#pcv-current').textContent(), 'Active', 'the fresh owner read restores the scene instead of resetting it');
      assert.equal(await page.locator('#pcv-discard-unknown').isHidden(), true, 'confirmed refusal clears the unknown operation lock');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.send').length), 1,
        'status recovery never replays the message');
      await page.close();
    });

    await test('PCV stale revision on same-scope reopen refreshes an expired scene before another send', async () => {
      const scope = 'T'.repeat(43);
      const page = await authenticatedPage(browser, 'scope-pcv-stale-revision-reopen', scope);
      const { activeId } = await prepareActivePcv(page, 'roster-pcv-stale-revision-reopen');
      await page.getByLabel('Conversation target').selectOption('npc:one');
      const draft = 'Keep the full draft after the scene expires.';
      await page.getByLabel('Your message').fill(draft);
      await page.locator('#pcv-send').click();
      const send = await latestRequest(page, 'pcv.send');
      await respond(page, send, { operationId: send.payload.operationId, state: 'unknown', phase: 'stage_uncertain' });
      let status = await latestRequest(page, 'pcv.send.status');
      await respond(page, status, { operationId: send.payload.operationId, state: 'unknown',
        expectedActiveConfigId: null, expectedPendingConfigId: null });

      await page.getByRole('button', { name: 'Close' }).click();
      const reopened = await initialize(page, newUuid(), '2');
      await respond(page, reopened, authenticatedData('scope-pcv-stale-revision-reopened', scope));
      await page.waitForFunction((value) => document.getElementById('pcv-text').value === value, draft);
      await waitForOperationCount(page, 'pcv.send.status', 2);
      status = await latestRequest(page, 'pcv.send.status');
      assert.equal(status.payload.operationId, send.payload.operationId, 'same-scope reopen recovers the original operation');
      assert.equal(status.context.nativeGeneration, '2');
      await respond(page, status, { operationId: send.payload.operationId, state: 'rejected', phase: 'stage_stale_revision',
        expectedActiveConfigId: activeId, expectedPendingConfigId: null });
      await page.waitForFunction(() => /PCV rejected the message before sending|Native resolved this operation as rejected/i.test(
        document.getElementById('pcv-send-note').textContent));
      assert.match(await page.locator('#pcv-send-note').innerText(), /PCV rejected the message before sending.*changed or expired/i);
      assert.equal(await page.getByLabel('Your message').inputValue(), draft, 'the full submitted draft remains available');
      assert.equal(await page.locator('#pcv-send').isDisabled(), true, 'the expired scene cannot re-enable Send');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.send').length), 1,
        'recovery does not automatically resend the message');

      await waitForOperationCount(page, 'pcv.status.read', 2);
      const ownerRead = await latestRequest(page, 'pcv.status.read');
      await respond(page, ownerRead, { state: 'off', activeConfigId: null, pendingConfigId: null, active: null, pending: null });
      await page.waitForFunction(() => document.getElementById('pcv-current').textContent === 'Off');
      assert.equal(await page.locator('#pcv-send').isDisabled(), true, 'an authoritative Off snapshot keeps Send disabled');
      assert.equal(await page.getByLabel('Your message').inputValue(), draft);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.send').length), 1);
      await page.close();
    });

    await test('PCV stale revision ignores an old owner reply while a replacement waits for the roster', async () => {
      const page = await authenticatedPage(browser, 'scope-pcv-stale-revision-race', 'U'.repeat(43));
      const { scene, activeId } = await prepareActivePcv(page, 'roster-pcv-stale-revision-race');
      await page.getByLabel('Conversation target').selectOption('npc:one');
      await page.getByLabel('Your message').fill('Send only after the replacement scene is confirmed.');
      await page.locator('#pcv-send').click();
      const send = await latestRequest(page, 'pcv.send');
      await respond(page, send, { operationId: send.payload.operationId, state: 'unknown', phase: 'stage_uncertain' });
      const sendStatus = await latestRequest(page, 'pcv.send.status');

      await page.getByRole('button', { name: /refresh cast and status/i }).click();
      await waitForOperationCount(page, 'pcv.roster.read', 2);
      await waitForOperationCount(page, 'pcv.status.read', 2);
      await respond(page, sendStatus, { operationId: send.payload.operationId, state: 'rejected', phase: 'stage_stale_revision',
        expectedActiveConfigId: activeId, expectedPendingConfigId: null });
      await page.waitForFunction(() => /PCV rejected the message before sending|Native resolved this operation as rejected/i.test(
        document.getElementById('pcv-send-note').textContent));

      const staleOwnerRead = await latestRequest(page, 'pcv.status.read');
      await respond(page, staleOwnerRead, { state: 'active', activeConfigId: activeId, pendingConfigId: null, active: scene, pending: null });
      assert.equal(await page.locator('#pcv-current').textContent(), 'Unknown', 'the pre-refusal owner reply is ignored');
      assert.equal(await page.locator('#pcv-send').isDisabled(), true, 'Send stays locked while the replacement read is queued');
      assert.match(await page.locator('#pcv-send-note').innerText(), /PCV rejected the message before sending.*changed or expired/i);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.send').length), 1);

      const roster = await latestRequest(page, 'pcv.roster.read');
      await respond(page, roster, { revision: 'roster-pcv-stale-revision-fresh', state: 'ready', actors: [
        { actorKey: 'npc:one', label: 'Countess One', eligibility: 'eligible', reason: null },
        { actorKey: 'npc:two', label: 'Countess Two', eligibility: 'eligible', reason: null },
      ], limited: false });
      await waitForOperationCount(page, 'pcv.status.read', 3);
      assert.equal(await page.locator('#pcv-send').isDisabled(), true, 'new cast data alone cannot unlock Send');
      const replacementOwnerRead = await latestRequest(page, 'pcv.status.read');
      const replacementActiveId = newUuid();
      await respond(page, replacementOwnerRead, { state: 'active', activeConfigId: replacementActiveId, pendingConfigId: null,
        active: scene, pending: null });
      await page.waitForFunction(() => !document.getElementById('pcv-send').disabled);
      await page.locator('#pcv-send').click();
      const nextSend = await latestRequest(page, 'pcv.send');
      assert.equal(nextSend.payload.expectedActiveConfigId, replacementActiveId, 'only the authoritative replacement ID is used');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.send').length), 2,
        'a new send occurs only after the user deliberately submits against refreshed owner state');
      await page.close();
    });

    await test('PCV stale revision fences an accepted End readback when the replacement owner read fails', async () => {
      const page = await authenticatedPage(browser, 'scope-pcv-stale-revision-end-readback', 'V'.repeat(43));
      const { scene, activeId } = await prepareActivePcv(page, 'roster-pcv-stale-revision-end-readback');
      await page.getByLabel('Conversation target').selectOption('npc:one');
      await page.getByLabel('Your message').fill('Do not unlock against a stale End readback.');
      await page.locator('#pcv-send').click();
      const send = await latestRequest(page, 'pcv.send');
      await respond(page, send, { operationId: send.payload.operationId, state: 'unknown', phase: 'stage_uncertain' });
      const sendStatus = await latestRequest(page, 'pcv.send.status');

      await page.locator('#pcv-end').click();
      const end = await latestRequest(page, 'pcv.end');
      await respond(page, end, { operationId: end.payload.operationId, state: 'ended',
        activeConfigId: null, pendingConfigId: null, active: null, pending: null });
      await waitForOperationCount(page, 'pcv.status.read', 2);
      const endReadback = await latestRequest(page, 'pcv.status.read');
      await respond(page, sendStatus, { operationId: send.payload.operationId, state: 'rejected', phase: 'stage_stale_revision',
        expectedActiveConfigId: activeId, expectedPendingConfigId: null });
      await page.waitForFunction(() => /PCV rejected the message before sending|Native resolved this operation as rejected/i.test(
        document.getElementById('pcv-send-note').textContent));
      await waitForOperationCount(page, 'pcv.status.read', 3);
      const replacementRead = await latestRequest(page, 'pcv.status.read');

      await respond(page, endReadback, { state: 'active', activeConfigId: activeId, pendingConfigId: null, active: scene, pending: null });
      await page.waitForFunction(() => !/End request is pending/i.test(document.getElementById('pcv-action-feedback').textContent));
      await respond(page, replacementRead, null, { ok: false, error: { code: 'unavailable', message: 'Synthetic fresh owner read failure.' } });
      await page.waitForFunction(() => !document.getElementById('pcv-refresh-send').disabled);
      assert.equal(await page.locator('#pcv-current').textContent(), 'Unknown', 'the expired scene is not restored by an older accepted-mutation readback');
      assert.equal(await page.locator('#pcv-send').isDisabled(), true, 'a failed replacement read leaves Send locked');
      assert.equal(await page.locator('#pcv-arm').isDisabled(), true, 'uncertain End keeps Arm disabled');
      assert.equal(await page.locator('#pcv-end').isDisabled(), true, 'uncertain End keeps another End disabled');
      assert.match(await page.locator('#pcv-state').innerText(), /last Arm or End result is uncertain and PCV status is unavailable/i);
      assert.equal(await page.getByLabel('Your message').inputValue(), 'Do not unlock against a stale End readback.');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.send').length), 1,
        'neither owner read nor stale refusal automatically resends the input');
      await page.close();
    });

    await test('PCV stage refusal feedback reflects discarded and auth-cleared drafts', async () => {
      const scope = 'S'.repeat(43);
      const page = await authenticatedPage(browser, 'scope-pcv-stage-refusal-discarded', scope);
      const { activeId, scene } = await prepareActivePcv(page, 'roster-pcv-stage-refusal-discarded');
      await page.getByLabel('Conversation target').selectOption('npc:one');
      await page.getByLabel('Your message').fill('This draft will be discarded.');
      await page.locator('#pcv-send').click();
      const send = await latestRequest(page, 'pcv.send');
      await respond(page, send, { operationId: send.payload.operationId, state: 'unknown', phase: 'stage_uncertain' });
      let status = await latestRequest(page, 'pcv.send.status');
      await respond(page, status, { operationId: send.payload.operationId, state: 'unknown', expectedActiveConfigId: null, expectedPendingConfigId: null });
      await page.getByRole('button', { name: 'Discard unknown draft' }).click();
      assert.equal(await page.getByLabel('Your message').inputValue(), '');

      await page.getByRole('button', { name: 'Refresh send status' }).click();
      await waitForOperationCount(page, 'pcv.send.status', 2);
      status = await latestRequest(page, 'pcv.send.status');
      await respond(page, status, { operationId: send.payload.operationId, state: 'rejected', phase: 'stage_refused',
        expectedActiveConfigId: activeId, expectedPendingConfigId: null });
      await page.waitForFunction(() => /PCV rejected the message before sending|Native resolved this operation as rejected/.test(
        document.getElementById('pcv-send-note').textContent));
      assert.match(await page.locator('#pcv-send-note').innerText(), /PCV rejected the message before sending.*discarded/i);
      await page.waitForFunction(() => document.getElementById('pcv-send-state').textContent.toLowerCase() === 'active'
        && !document.getElementById('pcv-refresh-send').disabled);
      assert.equal(await page.getByLabel('Your message').inputValue(), '', 'deliberate discard is not undone by refusal status');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.status.read').length), 1,
        'confirmed refusal preserves the current Armed owner status');

      const authClearedDraft = 'This draft is cleared by authorization loss.';
      await page.getByLabel('Your message').fill(authClearedDraft);
      await page.locator('#pcv-send').click();
      const authSend = await latestRequest(page, 'pcv.send');
      await respond(page, authSend, { operationId: authSend.payload.operationId, state: 'unknown', phase: 'stage_uncertain' });
      status = await latestRequest(page, 'pcv.send.status');
      await respond(page, status, { operationId: authSend.payload.operationId, state: 'unknown', expectedActiveConfigId: null, expectedPendingConfigId: null });

      await page.getByRole('button', { name: 'Close' }).click();
      const reopened = await initialize(page, newUuid(), '2');
      await respond(page, reopened, unauthenticatedData());
      await waitForOperationCount(page, 'connection.begin', 1);
      const begin = await latestRequest(page, 'connection.begin');
      await respond(page, begin, { state: 'approved' });
      await page.waitForFunction(() => window.__bridgeRequests.filter((request) => request.operation === 'bootstrap').length === 3);
      const refreshed = await latestRequest(page, 'bootstrap');
      await respond(page, refreshed, authenticatedData('scope-pcv-stage-refusal-discarded-reopened', scope));
      await waitForOperationCount(page, 'pcv.send.status', 4);
      status = await latestRequest(page, 'pcv.send.status');
      assert.equal(status.payload.operationId, authSend.payload.operationId, 'reauthorization recovers the same operation');
      assert.equal(await page.getByLabel('Your message').inputValue(), '', 'authorization loss clears the private draft');
      await respond(page, status, { operationId: authSend.payload.operationId, state: 'rejected', phase: 'stage_stale_revision',
        expectedActiveConfigId: activeId, expectedPendingConfigId: null });
      await page.waitForFunction(() => /PCV rejected the message before sending|Native resolved this operation as rejected/.test(
        document.getElementById('pcv-send-note').textContent));
      assert.match(await page.locator('#pcv-send-note').innerText(), /PCV rejected the message before sending.*draft is no longer available.*Enter it again.*changed or expired/i);
      await waitForOperationCount(page, 'pcv.status.read', 2);
      const ownerRead = await latestRequest(page, 'pcv.status.read');
      await respond(page, ownerRead, { state: 'active', activeConfigId: activeId, pendingConfigId: null, active: scene, pending: null });
      await page.waitForFunction(() => document.getElementById('pcv-current').textContent === 'Active');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.send').length), 2,
        'reauthorization status does not replay either message');
      await page.close();
    });

    await test('PCV send carries both scene IDs and status recovery never resends', async () => {
      const scope = 'A'.repeat(43);
      const page = await authenticatedPage(browser, 'scope-pcv', scope);
      await page.getByRole('tab', { name: 'Private Conversation' }).click();
      assert.equal(await page.locator('#panel-pcv .compose-panel > p.subtle').innerText(),
        'Enter adds a new line. Send is always explicit. This sends your own text to the selected current cast member; it does not impersonate a speaker. Switch CHIM to Standard before sending to your selected NPC. In Close mode, CHIM may route the message to The Narrator.',
        'the send explanation keeps its existing guidance and warns about Close mode routing');
      await page.getByRole('button', { name: /refresh cast and status/i }).click();
      const roster = await latestRequest(page, 'pcv.roster.read');
      const readStatus = await latestRequest(page, 'pcv.status.read');
      const scene = { enabled: true, scene_mode: 'pair', actor_a: 'npc:one', actor_b: 'npc:two', exclude_player: true, bystander_mode: 'exclude', pace: 'normal' };
      const activeId = newUuid();
      const pendingId = newUuid();
      await respond(page, roster, { revision: 'roster-pcv', state: 'ready', actors: [
        { actorKey: 'npc:one', label: 'Countess One', eligibility: 'eligible', reason: null },
        { actorKey: 'npc:two', label: 'Countess Two', eligibility: 'eligible', reason: null },
      ], limited: false });
      await respond(page, readStatus, { state: 'pending', activeConfigId: activeId, pendingConfigId: pendingId, active: scene, pending: scene });
      await page.getByLabel('Conversation target').selectOption('npc:one');
      await page.getByLabel('Your message').fill('One staged message.');
      await page.getByRole('button', { name: /^send message$/i }).click();
      const send = await latestRequest(page, 'pcv.send');
      assert.ok(send, 'the first Armed/Pending turn can send');
      assert.deepEqual(Object.keys(send.payload).sort(), ['actorKey', 'expectedActiveConfigId', 'expectedPendingConfigId', 'operationId', 'text']);
      assert.equal(send.payload.expectedActiveConfigId, activeId);
      assert.equal(send.payload.expectedPendingConfigId, pendingId);
      await respond(page, send, { operationId: send.payload.operationId, state: 'prepared', phase: 'vm_dispatched' });
      let status = await latestRequest(page, 'pcv.send.status');
      assert.ok(status, 'prepared sends trigger an explicit status poll');
      assert.deepEqual(status.payload, { operationId: send.payload.operationId });
      await respond(page, status, { operationId: send.payload.operationId, state: 'unknown', expectedActiveConfigId: null, expectedPendingConfigId: null });
      assert.equal(await page.locator('#pcv-send').isDisabled(), true, 'unknown operation remains locked even when IDs are unavailable');
      assert.equal(await page.getByLabel('Your message').inputValue(), 'One staged message.');

      await page.getByRole('button', { name: 'Close' }).click();
      const reopened = await initialize(page, newUuid(), '2');
      await respond(page, reopened, unauthenticatedData());
      await waitForOperationCount(page, 'connection.begin', 1);
      const begin = await latestRequest(page, 'connection.begin');
      assert.deepEqual(begin.payload, {}, 'automatic reconnect does not alter the retained send operation');
      await respond(page, begin, { state: 'approved' });
      await page.waitForFunction(() => window.__bridgeRequests.filter((request) => request.operation === 'bootstrap').length === 3);
      const refreshed = await latestRequest(page, 'bootstrap');
      assert.equal(refreshed.context.serverContext, null);
      await respond(page, refreshed, authenticatedData('scope-pcv-reopen', scope));
      status = await latestRequest(page, 'pcv.send.status');
      assert.ok(status, 'automatic reconnect recovers the retained handle');
      assert.equal(status.payload.operationId, send.payload.operationId);
      await respond(page, status, { operationId: send.payload.operationId, state: 'consumed', expectedActiveConfigId: activeId, expectedPendingConfigId: pendingId });
      assert.equal(await page.getByLabel('Your message').inputValue(), '', 'PCV acceptance clears the submitted text');
      assert.match(await page.locator('#pcv-send-note').innerText(), /PCV accepted/i);
      assert.match(await page.locator('#pcv-send-note').innerText(), /NPC response and audio delivery are not confirmed/i);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.send').length), 1,
        'status recovery does not replay the send');
      await page.close();
    });

    await test('PCV prepared input stays queued while status is polled; consumed refreshes owner scene only', async () => {
      const page = await authenticatedPage(browser, 'scope-pcv-prepared', 'P'.repeat(43));
      const { scene, activeId } = await prepareActivePcv(page, 'roster-pcv-prepared');
      await page.getByLabel('Conversation target').selectOption('npc:one');
      await page.getByLabel('Your message').fill('Queued input only.');
      await page.getByRole('button', { name: /^send message$/i }).click();
      const send = await latestRequest(page, 'pcv.send');
      await respond(page, send, { operationId: send.payload.operationId, state: 'prepared', phase: 'vm_dispatched' });
      let status = await latestRequest(page, 'pcv.send.status');
      assert.ok(status, 'a prepared send is checked by its existing operation ID');
      await page.waitForTimeout(2200);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.send.status').length), 1,
        'a slow status read does not overlap itself');
      await respond(page, status, { operationId: send.payload.operationId, state: 'prepared', expectedActiveConfigId: activeId, expectedPendingConfigId: null });
      let note = await page.locator('#pcv-send-note').innerText();
      assert.match(note, /PCV has queued this input.*may not have been consumed.*Checking again/i);
      assert.doesNotMatch(note, /failed|rejected|delivered|accepted/i, 'prepared is not failure or delivery');
      const preparedScreenshot = process.env.UI_PCV_PREPARED_SCREENSHOT;
      if (preparedScreenshot) {
        fs.mkdirSync(path.dirname(preparedScreenshot), { recursive: true });
        await page.locator('#panel-pcv').screenshot({ path: preparedScreenshot });
      }

      await waitForOperationCount(page, 'pcv.send.status', 2, 5000);
      status = await latestRequest(page, 'pcv.send.status');
      await respond(page, status, null, { ok: false, error: { code: 'unavailable', message: 'Temporary read failure.' } });
      await page.waitForFunction(() => /Automatic status checks will continue/i.test(document.getElementById('pcv-send-note').textContent));
      await waitForOperationCount(page, 'pcv.send.status', 3, 5000);
      status = await latestRequest(page, 'pcv.send.status');
      await respond(page, status, { operationId: send.payload.operationId, state: 'consumed', expectedActiveConfigId: activeId, expectedPendingConfigId: null });
      await waitForOperationCount(page, 'pcv.status.read', 2);
      const ownerRead = await latestRequest(page, 'pcv.status.read');
      assert.deepEqual(ownerRead.payload, {}, 'terminal receipt triggers a scene-status read only');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.roster.read').length), 1,
        'terminal receipt does not recapture the nearby roster');
      await respond(page, ownerRead, { state: 'active', activeConfigId: activeId, pendingConfigId: null, active: scene, pending: null });
      note = await page.locator('#pcv-send-note').innerText();
      assert.match(note, /PCV accepted the player input.*NPC response and audio delivery are not confirmed/i);
      assert.equal(await page.locator('#pcv-send-state').innerText(), 'ACTIVE');
      const consumedScreenshot = process.env.UI_PCV_CONSUMED_SCREENSHOT;
      if (consumedScreenshot) {
        fs.mkdirSync(path.dirname(consumedScreenshot), { recursive: true });
        await page.locator('#panel-pcv').screenshot({ path: consumedScreenshot });
      }
      await page.waitForTimeout(2100);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.send.status').length), 3,
        'terminal receipt cancels further automatic checks');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.send').length), 1,
        'automatic recovery never resends input');
      await page.close();
    });

    await test('PCV automatic status budget expires once and manual refresh remains available', async () => {
      const page = await authenticatedPage(browser, 'scope-pcv-budget', 'B'.repeat(43));
      const { activeId } = await prepareActivePcv(page, 'roster-pcv-budget');
      await page.clock.install();
      await page.getByLabel('Conversation target').selectOption('npc:one');
      await page.getByLabel('Your message').fill('Budget stays bounded.');
      await page.getByRole('button', { name: /^send message$/i }).click();
      const send = await latestRequest(page, 'pcv.send');
      await respond(page, send, { operationId: send.payload.operationId, state: 'prepared' });
      let status = await latestRequest(page, 'pcv.send.status');
      await respond(page, status, { operationId: send.payload.operationId, state: 'prepared', expectedActiveConfigId: activeId, expectedPendingConfigId: null });
      await page.clock.fastForward(30001);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.send.status').length), 1,
        'the expired deadline starts no poll at its boundary');
      assert.match(await page.locator('#pcv-send-note').innerText(), /Automatic status checks paused after 30 seconds/i);
      assert.equal(await page.locator('#pcv-send').isDisabled(), true, 'exhaustion keeps the operation locked');
      assert.equal(await page.locator('#pcv-refresh-send').isDisabled(), false, 'manual status refresh remains available');

      await page.getByRole('button', { name: 'Refresh send status' }).click();
      await waitForOperationCount(page, 'pcv.send.status', 2);
      status = await latestRequest(page, 'pcv.send.status');
      await respond(page, status, { operationId: send.payload.operationId, state: 'prepared', expectedActiveConfigId: activeId, expectedPendingConfigId: null });
      assert.match(await page.locator('#pcv-send-note').innerText(), /Automatic status checks paused after 30 seconds/i);
      await page.clock.fastForward(3000);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.send.status').length), 2,
        'manual refresh does not restart the automatic budget');

      await page.getByRole('button', { name: 'Refresh send status' }).click();
      await waitForOperationCount(page, 'pcv.send.status', 3);
      status = await latestRequest(page, 'pcv.send.status');
      await respond(page, status, { operationId: send.payload.operationId, state: 'consumed', expectedActiveConfigId: activeId, expectedPendingConfigId: null });
      await waitForOperationCount(page, 'pcv.status.read', 2);
      const ownerRead = await latestRequest(page, 'pcv.status.read');
      await respond(page, ownerRead, { state: 'active', activeConfigId: activeId, pendingConfigId: null,
        active: { enabled: true, scene_mode: 'pair', actor_a: 'npc:one', actor_b: 'npc:two', exclude_player: true, bystander_mode: 'exclude', pace: 'normal' }, pending: null });
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.send').length), 1);
      await page.close();
    });

    await test('PCV polling stops on close and ignores late status responses', async () => {
      const page = await authenticatedPage(browser, 'scope-pcv-close', 'C'.repeat(43));
      const { activeId } = await prepareActivePcv(page, 'roster-pcv-close');
      await page.getByLabel('Conversation target').selectOption('npc:one');
      await page.getByLabel('Your message').fill('Close stops polling.');
      await page.getByRole('button', { name: /^send message$/i }).click();
      const send = await latestRequest(page, 'pcv.send');
      await respond(page, send, { operationId: send.payload.operationId, state: 'prepared' });
      const status = await latestRequest(page, 'pcv.send.status');
      await respond(page, status, { operationId: send.payload.operationId, state: 'prepared', expectedActiveConfigId: activeId, expectedPendingConfigId: null });
      await page.getByRole('button', { name: 'Close' }).click();
      assert.equal(await respond(page, status, { operationId: send.payload.operationId, state: 'consumed', expectedActiveConfigId: activeId, expectedPendingConfigId: null }), false,
        'a late duplicate receipt is rejected after close');
      await page.waitForTimeout(2200);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.send.status').length), 1,
        'close cancels the next automatic status read');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.send').length), 1);
      await page.close();
    });

    await test('PCV polling cancels on authorization loss and a new native scope ignores the old receipt', async () => {
      const scope = 'D'.repeat(43);
      const page = await authenticatedPage(browser, 'scope-pcv-context', scope);
      const { activeId } = await prepareActivePcv(page, 'roster-pcv-context');
      await page.getByLabel('Conversation target').selectOption('npc:one');
      await page.getByLabel('Your message').fill('Scope stays pinned.');
      await page.getByRole('button', { name: /^send message$/i }).click();
      const send = await latestRequest(page, 'pcv.send');
      await respond(page, send, { operationId: send.payload.operationId, state: 'prepared' });
      const status = await latestRequest(page, 'pcv.send.status');
      await respond(page, status, { operationId: send.payload.operationId, state: 'prepared', expectedActiveConfigId: activeId, expectedPendingConfigId: null });
      await page.getByRole('button', { name: /refresh cast and status/i }).click();
      const roster = await latestRequest(page, 'pcv.roster.read');
      await latestRequest(page, 'pcv.status.read');
      await respond(page, roster, null, { ok: false, error: { code: 'unauthorized', message: 'Authorization expired.' } });
      await page.waitForTimeout(2200);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.send.status').length), 1,
        'authorization loss cancels the scheduled poll');

      const reopened = await initialize(page, newUuid(), '2');
      await respond(page, reopened, authenticatedData('scope-pcv-context-new', 'E'.repeat(43)));
      assert.equal(await respond(page, status, { operationId: send.payload.operationId, state: 'consumed', expectedActiveConfigId: activeId, expectedPendingConfigId: null }), false,
        'the old view and scope cannot accept a late receipt');
      await page.waitForTimeout(2200);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.send.status').length), 1,
        'a changed scope clears the old status handle instead of polling it');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.send').length), 1);
      await page.close();
    });
    await test('initial unknown PCV send response is status-polled without acceptance language and terminal cancellation unlocks', async () => {
      const scope = 'C'.repeat(43);
      const page = await authenticatedPage(browser, 'scope-pcv-initial-unknown', scope);
      await page.getByRole('tab', { name: 'Private Conversation' }).click();
      await page.getByRole('button', { name: /refresh cast and status/i }).click();
      const roster = await latestRequest(page, 'pcv.roster.read');
      const readStatus = await latestRequest(page, 'pcv.status.read');
      const scene = { enabled: true, scene_mode: 'pair', actor_a: 'npc:one', actor_b: 'npc:two', exclude_player: true, bystander_mode: 'exclude', pace: 'normal' };
      const activeId = newUuid();
      const pendingId = newUuid();
      await respond(page, roster, { revision: 'roster-pcv-initial-unknown', state: 'ready', actors: [
        { actorKey: 'npc:one', label: 'Countess One', eligibility: 'eligible', reason: null },
        { actorKey: 'npc:two', label: 'Countess Two', eligibility: 'eligible', reason: null },
      ], limited: false });
      await respond(page, readStatus, { state: 'pending', activeConfigId: activeId, pendingConfigId: pendingId, active: scene, pending: scene });
      await page.getByLabel('Conversation target').selectOption('npc:one');
      await page.getByLabel('Your message').fill('One staged message.');
      await page.getByRole('button', { name: /^send message$/i }).click();
      const send = await latestRequest(page, 'pcv.send');
      await respond(page, send, { operationId: send.payload.operationId, state: 'unknown', phase: 'stage_unknown' });
      const status = await latestRequest(page, 'pcv.send.status');
      assert.ok(status, 'an initial unknown response triggers status recovery');
      assert.equal(await page.locator('#pcv-send').isDisabled(), true, 'unknown remains locked pending the authoritative status');
      assert.match(await page.locator('#pcv-send-note').innerText(), /Checking recorded send status; do not resend\./i);
      assert.doesNotMatch(await page.locator('#pcv-send-note').innerText(), /Native accepted/i);
      await respond(page, status, { operationId: send.payload.operationId, state: 'cancelled', expectedActiveConfigId: activeId, expectedPendingConfigId: pendingId });
      assert.equal(await page.locator('#pcv-send').isDisabled(), true, 'a terminal receipt waits for current owner scene status');
      await waitForOperationCount(page, 'pcv.status.read', 2);
      const ownerRead = await latestRequest(page, 'pcv.status.read');
      await respond(page, ownerRead, { state: 'pending', activeConfigId: activeId, pendingConfigId: pendingId, active: scene, pending: scene });
      assert.match(await page.locator('#pcv-send-note').innerText(), /resolved this operation as cancelled/i);
      assert.equal(await page.locator('#pcv-send').isDisabled(), false, 'the matching terminal receipt and fresh owner scene release the lock');
      assert.equal(await page.getByLabel('Your message').inputValue(), 'One staged message.', 'cancellation retains the draft for review');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.send').length), 1,
        'status resolution never resends the operation');
      await page.close();
    });

    await test('actor_unavailable preserves local drafts while stale_context still clears authorization', async () => {
      const recoverable = await authenticatedPage(browser, 'scope-actor-unavailable-consumer', 'm'.repeat(43));
      const { scene, activeId } = await prepareActivePcv(recoverable, 'roster-actor-unavailable');
      await prepareComposer(recoverable, 'Unrelated unsent letter draft.');
      await recoverable.getByRole('tab', { name: 'Private Conversation' }).click();
      await recoverable.locator('#send-target').selectOption('npc:one');
      await recoverable.locator('#pcv-text').fill('Keep this unsent private input.');
      await recoverable.locator('#pcv-send').click();
      const actorSend = await latestRequest(recoverable, 'pcv.send');
      await respond(recoverable, actorSend, null, {
        ok: false, error: { code: 'actor_unavailable', message: 'Synthetic actor loss.', dispatched: false },
      });
      await recoverable.getByText('Connected to CHIM', { exact: true }).waitFor();
      assert.equal(await recoverable.getByRole('button', { name: 'Retry connection', exact: true }).isVisible(), false,
        'actor-specific refusal does not invalidate the authenticated connection');
      assert.equal(await recoverable.locator('#pcv-refresh').isDisabled(), false, 'cast refresh remains available');
      assert.equal(await recoverable.locator('#pcv-text').inputValue(), 'Keep this unsent private input.');
      assert.equal(await recoverable.locator('#letter-body').inputValue(), 'Unrelated unsent letter draft.');
      await refreshPcv(recoverable, {
        state: 'active', activeConfigId: activeId, pendingConfigId: null, active: scene, pending: null,
      });
      assert.equal(await recoverable.getByText('Connected to CHIM', { exact: true }).isVisible(), true);
      assert.equal(await recoverable.locator('#pcv-text').inputValue(), 'Keep this unsent private input.');
      assert.equal(await recoverable.locator('#letter-body').inputValue(), 'Unrelated unsent letter draft.');
      assert.equal(await recoverable.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.send').length), 1,
        'the refusal and cast refresh do not resend the message');
      assert.equal(await recoverable.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.send.status').length), 0,
        'a not-dispatched refusal does not start status polling');
      assert.deepEqual(recoverable.__externalRequests, []);

      const stale = await authenticatedPage(browser, 'scope-stale-context-consumer-control', 'n'.repeat(43));
      await prepareActivePcv(stale, 'roster-stale-context-control');
      await prepareComposer(stale, 'Clear this unrelated letter draft.');
      await stale.getByRole('tab', { name: 'Private Conversation' }).click();
      await stale.locator('#send-target').selectOption('npc:one');
      await stale.locator('#pcv-text').fill('Clear this private PCV draft.');
      await stale.locator('#pcv-send').click();
      const staleSend = await latestRequest(stale, 'pcv.send');
      await respond(stale, staleSend, null, {
        ok: false, error: { code: 'stale_context', message: 'Synthetic stale scope.', dispatched: false },
      });
      await stale.getByRole('button', { name: 'Retry connection', exact: true }).waitFor({ state: 'visible' });
      await stale.waitForFunction(() => document.getElementById('pcv-text').value === ''
        && document.getElementById('letter-body').value === '');
      assert.equal(await stale.locator('#pcv-refresh').isDisabled(), true, 'genuine stale context still invalidates plugin access');
      assert.equal(await stale.getByText('Connected to CHIM', { exact: true }).count(), 0);
      assert.equal(await stale.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'pcv.send').length), 1);
      assert.deepEqual(stale.__externalRequests, []);
      await stale.close();
      await recoverable.close();
    });
    await test('unknown End survives unavailable refresh until definitive Off readback', async () => {
      const page = await authenticatedPage(browser, 'scope-pcv-unknown-refresh');
      await prepareActivePcv(page);
      await page.getByRole('button', { name: 'End now' }).click();
      const end = await latestRequest(page, 'pcv.end');
      await respond(page, end, { operationId: end.payload.operationId, state: 'unknown' });
      assert.equal(await page.locator('#pcv-end').isDisabled(), true, 'a second mutation stays blocked while End is unresolved');

      await refreshPcv(page, { state: 'unavailable', activeConfigId: null, pendingConfigId: null, active: null, pending: null });
      assert.equal(await page.locator('#pcv-arm').isDisabled(), true, 'unavailable readback does not release the mutation lock');
      assert.equal(await page.locator('#pcv-end').isDisabled(), true, 'End remains blocked while its result is unresolved');
      assert.match(await page.locator('#pcv-state').innerText(), /uncertain.*refresh/i, 'the unavailable readback keeps the uncertainty visible');
      if (screenshotPath) await page.screenshot({ path: screenshotPath, fullPage: true });

      await refreshPcv(page, { state: 'off', activeConfigId: null, pendingConfigId: null, active: null, pending: null });
      assert.equal(await page.locator('#pcv-end').isDisabled(), false, 'a definitive Off status resolves the uncertain mutation lock');
      assert.match(await page.locator('#pcv-state').innerText(), new RegExp(`uncertain operation ${end.payload.operationId}`), 'the original operation handle remains through unavailable status until a definitive readback');
      await page.close();
    });

    await test('accepted End followed by unavailable status remains unresolved and does not claim Active or Pending', async () => {
      const page = await authenticatedPage(browser, 'scope-pcv-end-unavailable');
      await prepareActivePcv(page, 'roster-pcv-end-unavailable');
      await page.getByRole('button', { name: 'End now' }).click();
      const end = await latestRequest(page, 'pcv.end');
      await respond(page, end, { operationId: end.payload.operationId, state: 'ended', activeConfigId: null, pendingConfigId: null, active: null, pending: null });
      const readStatus = await latestRequest(page, 'pcv.status.read');
      await respond(page, readStatus, { state: 'unavailable', activeConfigId: null, pendingConfigId: null, active: null, pending: null });
      assert.equal(await page.locator('#pcv-arm').isDisabled(), true);
      assert.equal(await page.locator('#pcv-end').isDisabled(), true);
      assert.match(await page.locator('#pcv-state').innerText(), /uncertain.*refresh/i);
      assert.doesNotMatch(await page.locator('#pcv-state').innerText(), /current Active or Pending configuration is now present/i);
      await page.close();
    });

    await test('accepted Arm followed by unavailable status remains unresolved', async () => {
      const page = await authenticatedPage(browser, 'scope-pcv-arm-unavailable');
      const { activeId } = await prepareActivePcv(page, 'roster-pcv-arm-unavailable');
      await page.getByRole('button', { name: /edit scene settings/i }).click();
      await page.getByLabel('Speaker').selectOption('npc:one');
      await page.getByLabel('Second NPC').selectOption('npc:two');
      await page.getByRole('button', { name: /arm conversation/i }).click();
      const arm = await latestRequest(page, 'pcv.arm');
      const pendingId = newUuid();
      await respond(page, arm, { operationId: arm.payload.operationId, state: 'staged', activeConfigId: activeId, pendingConfigId: pendingId,
        active: arm.payload.configuration, pending: arm.payload.configuration });
      const readStatus = await latestRequest(page, 'pcv.status.read');
      await respond(page, readStatus, { state: 'unavailable', activeConfigId: null, pendingConfigId: null, active: null, pending: null });
      assert.equal(await page.locator('#pcv-arm').isDisabled(), true);
      assert.equal(await page.locator('#pcv-end').isDisabled(), true);
      assert.match(await page.locator('#pcv-state').innerText(), /uncertain.*refresh/i);
      await page.close();
    });

    await test('accepted Arm keeps its Pending readback feedback after controls settle', async () => {
      const page = await authenticatedPage(browser, 'scope-pcv-arm-feedback');
      const { activeId } = await prepareActivePcv(page, 'roster-pcv-arm-feedback');
      await page.getByRole('button', { name: /edit scene settings/i }).click();
      await page.getByLabel('Speaker').selectOption('npc:one');
      await page.getByLabel('Second NPC').selectOption('npc:two');
      await page.getByRole('button', { name: /arm conversation/i }).click();
      const arm = await latestRequest(page, 'pcv.arm');
      await respond(page, arm, { operationId: arm.payload.operationId, state: 'staged', activeConfigId: activeId, pendingConfigId: arm.payload.operationId,
        active: arm.payload.configuration, pending: arm.payload.configuration });
      const readStatus = await latestRequest(page, 'pcv.status.read');
      await respond(page, readStatus, { state: 'pending', activeConfigId: activeId, pendingConfigId: arm.payload.operationId,
        active: arm.payload.configuration, pending: arm.payload.configuration });
      await page.waitForFunction(() => !document.getElementById('pcv-arm').disabled, null, { timeout: 1000 });
      const expected = 'Arm was staged and read back as Pending. It activates on the first accepted eligible CHIM turn; Active still requires a status confirmation.';
      assert.equal(await page.getByText(expected, { exact: true }).count(), 1,
        `Arm feedback should survive the final control render; pcv-state is "${await page.locator('#pcv-state').innerText()}"`);
      const actionFeedback = page.locator('#pcv-action-feedback');
      assert.equal(await actionFeedback.innerText(), expected);
      assert.match(await page.locator('#pcv-state').innerText(), /Nearby NPCs and Private Conversation status are current/i);

      await refreshPcv(page, { state: 'pending', activeConfigId: activeId, pendingConfigId: arm.payload.operationId,
        active: arm.payload.configuration, pending: arm.payload.configuration });
      assert.equal(await actionFeedback.innerText(), '', 'an explicit status refresh clears the prior action result');
      await page.close();
    });

    await test('explicit native dispatched false releases a local compose refusal', async () => {
      const page = await authenticatedPage(browser);
      await prepareComposer(page, 'A locally refused draft.');
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const compose = await latestRequest(page, 'correspondence.compose');
      await respond(page, compose, null, { ok: false, error: { code: 'stale_revision', message: 'Fixed local refusal.', dispatched: false } });
      assert.equal(await page.getByLabel('Letter body').isDisabled(), true, 'stale inventory disables composition until refreshed');
      assert.equal(await page.getByLabel('Letter body').inputValue(), 'A locally refused draft.', 'a local refusal keeps the draft available for fresh review');
      assert.equal(await page.locator('#letter-reconcile').isHidden(), true, 'a known local refusal must not create a reconcile handle');
      assert.match(await page.locator('#letter-receipt').innerText(), /request was not sent/i);
      assert.equal(await page.locator('#letter-send').isDisabled(), true, 'the old review cannot send against a stale inventory revision');
      assert.equal(await page.locator('#letter-review-summary').isHidden(), true, 'the stale review summary is discarded');
      assert.equal(await page.locator('#letter-review').isDisabled(), true, 'stale inventory must be refreshed before another review');
      const beforeRefresh = await page.evaluate(() => ({
        catalog: window.__bridgeRequests.filter((request) => request.operation === 'correspondence.catalog.read').length,
        inventory: window.__bridgeRequests.filter((request) => request.operation === 'correspondence.inventory.read').length,
      }));
      await page.getByRole('button', { name: /refresh catalog and inventory/i }).click();
      await page.waitForFunction((before) =>
        window.__bridgeRequests.filter((request) => request.operation === 'correspondence.catalog.read').length > before.catalog
        && window.__bridgeRequests.filter((request) => request.operation === 'correspondence.inventory.read').length > before.inventory, beforeRefresh);
      const refreshedCatalog = await latestRequest(page, 'correspondence.catalog.read');
      const refreshedInventory = await latestRequest(page, 'correspondence.inventory.read');
      await respond(page, refreshedCatalog, catalogPage([
        { actorKey: 'npc:1', label: 'Writer', canWrite: true, canReceive: true, canSignAs: true },
        { actorKey: 'npc:2', label: 'Recipient', canWrite: false, canReceive: true, canSignAs: false },
      ], { revision: 'b'.repeat(64) }));
      await respond(page, refreshedInventory, { inventoryRevision: 'inventory-2', items: [], gold: { available: 10 } });
      await page.getByRole('button', { name: /review letter/i }).click();
      assert.equal(await page.locator('#letter-send').isDisabled(), false, 'a fresh review enables a deliberate retry');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 1,
        'refresh and review do not resubmit automatically');
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const retry = await latestRequest(page, 'correspondence.compose');
      assert.notEqual(retry.payload.operationId, compose.payload.operationId, 'a new send uses a new operation after explicit review');
      await page.close();
    });

    await test('invalid input and unavailable no-dispatch errors require a new explicit review', async () => {
      for (const code of ['invalid_input', 'unavailable']) {
        const page = await authenticatedPage(browser, `scope-${code}`, 'F'.repeat(43));
        await prepareComposer(page, `${code} refusal draft.`);
        await page.getByRole('button', { name: /send sealed letter/i }).click();
        const compose = await latestRequest(page, 'correspondence.compose');
        await respond(page, compose, null, { ok: false, error: { code, message: 'Fixed pre-dispatch refusal.', dispatched: false } });
        assert.equal(await page.locator('#letter-reconcile').isHidden(), true, `${code} refusal has no operation to reconcile`);
        assert.equal(await page.locator('#letter-send').isDisabled(), true, `${code} refusal consumes the prior review`);
        assert.equal(await page.locator('#letter-review-summary').isHidden(), true, `${code} refusal hides the old review summary`);
        await page.getByRole('button', { name: /review letter/i }).click();
        assert.equal(await page.locator('#letter-send').isDisabled(), false, `${code} refusal needs a fresh review before retry`);
        assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 1);
        await page.close();
      }
    });

    await test('consumes the C++ MakeError refusal fixture and requires a new review after auth cleanup', async () => {
      const fixturePath = process.env.NATIVE_REFUSAL_FIXTURE;
      assert.ok(fixturePath, 'Set NATIVE_REFUSAL_FIXTURE to the native producer output path.');
      const fixtureText = fs.readFileSync(fixturePath, 'utf8');
      assert.equal(crypto.createHash('sha256').update(fixtureText).digest('hex').toUpperCase(),
        'AFF16DB303852CBD36F17E151F571BC28194422DDE35EB16CBB3D5DABF420342',
        'the fixture is the hash-checked output from the native producer');
      const producerResponse = JSON.parse(fixtureText);
      const body = 'FORMATTER_FIXTURE_PRIVATE_DRAFT_SENTINEL';
      assert.equal(producerResponse.version, 1);
      assert.equal(producerResponse.operation, 'correspondence.compose');
      assert.equal(producerResponse.ok, false);
      assert.deepEqual(producerResponse.error, {
        code: 'stale_context',
        dispatched: false,
        message: 'The Department authorization context is no longer current.',
      }, 'consume the exact error object emitted by the production C++ formatter');
      assert.equal(fixtureText.includes(body), false, 'the producer fixture contains no private compose payload');

      const scopeToken = 'L'.repeat(43);
      const page = await authenticatedPage(browser, 'scope-native-formatter-refusal', scopeToken);
      await prepareComposer(page, body);
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const compose = await latestRequest(page, 'correspondence.compose');
      // The native formatter fixture carries its own synthetic correlation. Rebind only these three envelope fields.
      const response = {
        ...producerResponse,
        requestId: compose.requestId,
        operation: compose.operation,
        context: compose.context,
      };
      assert.deepEqual(response.error, producerResponse.error, 'the native-produced error object remains byte-shape equivalent');
      assert.equal(JSON.stringify(response).includes(body), false, 'the rebound response contains no private compose payload');
      assert.equal(await page.evaluate((value) => window.departmentReceive(JSON.stringify(value)), response), true,
        'the exact active compose request accepts its matching production-format refusal');
      assert.equal(await page.getByLabel('Letter body').inputValue(), '', 'stale authorization erases the private draft');
      assert.equal(await page.locator('#letter-reconcile').isHidden(), true, 'known non-dispatch leaves no unresolved operation handle');
      assert.equal(await page.locator('#letter-review-summary').isHidden(), true, 'stale authorization clears the prior review');
      if (nativeRefusalScreenshotPath) {
        fs.mkdirSync(path.dirname(nativeRefusalScreenshotPath), { recursive: true });
        await page.screenshot({ path: nativeRefusalScreenshotPath, fullPage: true });
      }

      const reopened = await initialize(page, newUuid(), '2');
      await respond(page, reopened, authenticatedData('scope-native-formatter-reopen', scopeToken));
      assert.equal(await page.getByRole('button', { name: /refresh catalog and inventory/i }).isVisible(), true);
      assert.equal(await page.getByLabel('Letter body').inputValue(), '', 'same-scope reauthorization does not restore erased text');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 1,
        'reauthorization does not automatically resend');

      await page.getByRole('button', { name: /refresh catalog and inventory/i }).click();
      const refreshedCatalog = await latestRequest(page, 'correspondence.catalog.read');
      const refreshedInventory = await latestRequest(page, 'correspondence.inventory.read');
      await respond(page, refreshedCatalog, catalogPage([
        { actorKey: 'npc:1', label: 'Writer', canWrite: true, canReceive: true, canSignAs: true },
        { actorKey: 'npc:2', label: 'Recipient', canWrite: false, canReceive: true, canSignAs: false },
      ], { revision: 'c'.repeat(64) }));
      await respond(page, refreshedInventory, { inventoryRevision: 'inventory-2', items: [], gold: { available: 10 } });
      await page.getByLabel('Writer').selectOption('npc:1');
      await page.getByLabel('Recipient', { exact: true }).selectOption('npc:2');
      await page.getByLabel('Letter body').fill('A newly entered draft after authorization refresh.');
      await page.getByRole('button', { name: /review letter/i }).click();
      assert.equal(await page.locator('#letter-send').isDisabled(), false, 'a new explicit review enables the next send');
      if (nativeRecoveryScreenshotPath) {
        fs.mkdirSync(path.dirname(nativeRecoveryScreenshotPath), { recursive: true });
        await page.screenshot({ path: nativeRecoveryScreenshotPath, fullPage: true });
      }
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 1,
        'refreshing and reviewing do not resubmit automatically');
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const replacement = await latestRequest(page, 'correspondence.compose');
      assert.notEqual(replacement.payload.operationId, compose.payload.operationId, 'an explicit later send receives a new operation ID');
      await page.close();
    });

    await test('forbidden dispatched false clears the exact operation without restoring its erased draft', async () => {
      const scopeToken = 'G'.repeat(43);
      const page = await authenticatedPage(browser, 'scope-forbidden-no-dispatch', scopeToken);
      await prepareComposer(page, 'FORBIDDEN_PRIVATE_DRAFT_SENTINEL');
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const compose = await latestRequest(page, 'correspondence.compose');
      await respond(page, compose, null, { ok: false, error: { code: 'forbidden', message: 'Fixed denial.', dispatched: false } });
      assert.equal(await page.getByLabel('Letter body').inputValue(), '', 'authorization cleanup erases the private draft');
      const reopened = await initialize(page, newUuid(), '2');
      await respond(page, reopened, authenticatedData('scope-forbidden-reopen', scopeToken));
      assert.equal(await page.locator('#letter-reconcile').isHidden(), true, 'known not-dispatched operation is not restored after reauthorization');
      assert.equal(await page.getByLabel('Letter body').inputValue(), '', 'reauthorization does not restore erased private text');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 1,
        'reauthorization does not retry the refused operation');
      await page.close();
    });

    await test('late compose refusals from another operation or scope are ignored and dispatched uncertainty stays locked', async () => {
      const page = await authenticatedPage(browser, 'scope-late-compose', 'H'.repeat(43));
      await prepareComposer(page, 'A possibly dispatched draft.');
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const compose = await latestRequest(page, 'correspondence.compose');
      const wrongOperation = { version: 1, requestId: compose.requestId, operation: 'correspondence.reconcile', context: compose.context,
        ok: false, error: { code: 'stale_revision', message: 'Wrong operation.', dispatched: false } };
      assert.equal(await page.evaluate((response) => window.departmentReceive(JSON.stringify(response)), wrongOperation), false);
      const wrongScope = { ...wrongOperation, operation: compose.operation, context: { ...compose.context, serverContext: 'another-scope' } };
      assert.equal(await page.evaluate((response) => window.departmentReceive(JSON.stringify(response)), wrongScope), false);
      await respond(page, compose, null, { ok: false, error: { code: 'unavailable', message: 'May have dispatched.', dispatched: true } });
      assert.equal(await page.getByLabel('Letter body').isDisabled(), true, 'an explicit dispatched marker preserves the operation lock');
      assert.equal(await page.locator('#letter-reconcile').isHidden(), false, 'the same operation remains available for reconciliation');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 1,
        'rejected late messages do not trigger a retry');
      await page.close();
    });

    await test('generic not_found with a false marker cannot release a compose operation', async () => {
      const page = await authenticatedPage(browser, 'scope-compose-not-found', 'K'.repeat(43));
      await prepareComposer(page, 'Generic absence is uncertain.');
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const compose = await latestRequest(page, 'correspondence.compose');
      await respond(page, compose, null, { ok: false, error: { code: 'not_found', message: 'No receipt exists.', dispatched: false } });
      assert.equal(await page.getByLabel('Letter body').isDisabled(), true, 'generic not_found does not prove the compose was not dispatched');
      assert.equal(await page.locator('#letter-reconcile').isHidden(), false, 'the original operation remains available for reconciliation');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 1);
      await page.close();
    });

    await test('recipient search filters Compose names across pages and retains the selected actor', async () => {
      const page = await authenticatedPage(browser, 'scope-compose-recipient-search');
      await page.getByRole('tab', { name: 'Sealed Fates' }).click();
      await page.getByRole('button', { name: /refresh catalog and inventory/i }).click();
      const catalog = await latestRequest(page, 'correspondence.catalog.read');
      const inventory = await latestRequest(page, 'correspondence.inventory.read');
      await respond(page, catalog, catalogPage([
        { actorKey: 'npc:1', label: 'Writer', canWrite: true, canReceive: false, canSignAs: false },
        { actorKey: 'npc:2', label: 'Old Friend', canWrite: false, canReceive: true, canSignAs: false },
        { actorKey: 'npc:3', label: 'Jarl Guard', canWrite: false, canReceive: false, canSignAs: false },
      ], { nextCursor: 'search-cursor-1' }));
      await respond(page, inventory, { inventoryRevision: 'search-items-1', items: [{ itemKey: 'fixture:ruby', label: 'Ruby', availableQuantity: 5 }], gold: { available: 10 } });
      await page.locator('#letter-writer').selectOption('npc:1');
      await page.locator('#letter-recipient').selectOption('npc:2');
      await page.getByLabel('Letter body').fill('Reviewed body remains available.');
      await page.getByLabel('Attach Ruby').check();
      await page.locator('#inventory-items .inventory-quantity').fill('2');
      await page.locator('#gold-amount').fill('3');
      await page.getByRole('button', { name: /review letter/i }).click();
      await page.locator('#compose-recipient-search').fill('Jarl');
      assert.equal(await page.locator('#compose-recipient-search-button').count(), 1, 'Compose exposes an explicit name-search action');
      await page.locator('#compose-recipient-search-button').click();
      await page.waitForFunction(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.catalog.read').length === 2);
      const secondPage = await latestRequest(page, 'correspondence.catalog.read');
      assert.deepEqual(secondPage.payload, { limit: 100, cursor: 'search-cursor-1' }, 'search continues from the loaded validated page');
      await respond(page, secondPage, catalogPage([
        { actorKey: 'npc:4', label: 'Jarl Balgruuf', canWrite: false, canReceive: true, canSignAs: false },
      ], { nextCursor: 'search-cursor-2' }));
      assert.deepEqual(await page.locator('#letter-recipient option').evaluateAll((options) => options.map((option) => option.value)), ['', 'npc:4', 'npc:2']);
      assert.equal(await page.locator('#letter-recipient').inputValue(), 'npc:2', 'selection is retained by actor key outside the query');
      assert.match(await page.locator('#letter-recipient option[value="npc:2"]').innerText(), /outside search/i, 'retained selection is marked and is not counted as a name match');
      assert.match(await page.locator('#compose-recipient-search-status').innerText(), /1.*match/i);
      assert.match(await page.locator('#compose-recipient-search-status').innerText(), /role/i, 'matching actors without canReceive are explained');
      assert.equal(await page.locator('#compose-recipient-search-button').innerText(), 'Continue');
      assert.equal(await page.locator('#letter-review-summary').isHidden(), false, 'same-revision paging does not invalidate an unchanged reviewed actor');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.inventory.read').length), 1,
        'searching names does not refresh inventory');

      await page.getByRole('button', { name: 'Mailboxes' }).click();
      await page.locator('#mailbox-recipient-search').fill('Jarl');
      await page.locator('#mailbox-recipient-search-button').click();
      assert.deepEqual(await page.locator('#mailbox-recipient-secondary option').evaluateAll((options) => options.map((option) => option.value)), ['', 'npc:3', 'npc:4'],
        'Inspector search includes all authorized rows, including actors that cannot receive Compose letters');
      assert.match(await page.locator('#mailbox-recipient-search-status').innerText(), /2 matching authorized mailbox choices/i);
      await page.getByRole('button', { name: /refresh recipients/i }).click();
      const refreshedCatalog = await latestRequest(page, 'correspondence.catalog.read');
      await respond(page, refreshedCatalog, catalogPage([
        { actorKey: 'npc:1', label: 'Writer', canWrite: true, canReceive: false, canSignAs: false },
        { actorKey: 'npc:2', label: 'Old Friend Renamed', canWrite: false, canReceive: true, canSignAs: false },
        { actorKey: 'npc:3', label: 'Jarl Guard', canWrite: false, canReceive: false, canSignAs: false },
      ], { revision: 'b'.repeat(64) }));
      await page.getByRole('button', { name: 'Compose' }).click();
      assert.equal(await page.locator('#letter-recipient').inputValue(), 'npc:2', 'a refreshed eligible selection remains bound to its actor key');
      assert.match(await page.locator('#letter-recipient option[value="npc:2"]').innerText(), /Renamed.*outside search/i);
      assert.equal(await page.locator('#letter-review-summary').isHidden(), true, 'a changed catalog revision requires fresh review');
      assert.equal(await page.locator('#letter-send').isDisabled(), true);
      assert.equal(await page.getByLabel('Letter body').inputValue(), 'Reviewed body remains available.');
      assert.equal(await page.getByLabel('Attach Ruby').isChecked(), true);
      assert.equal(await page.locator('#inventory-items .inventory-quantity').inputValue(), '2');
      assert.equal(await page.locator('#gold-amount').inputValue(), '3');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.inventory.read').length), 1);
      await page.close();
    });

    await test('recipient search caps each explicit batch at three pages and triggers with Enter', async () => {
      const page = await authenticatedPage(browser, 'scope-recipient-search-page-cap');
      await page.getByRole('tab', { name: 'Sealed Fates' }).click();
      await page.locator('#compose-recipient-search').fill('Mira');
      await page.locator('#compose-recipient-search').press('Enter');
      let request = null;
      for (let index = 0; index < 3; index += 1) {
        await page.waitForFunction((count) => window.__bridgeRequests.filter((item) => item.operation === 'correspondence.catalog.read').length === count + 1, index);
        request = await latestRequest(page, 'correspondence.catalog.read');
        assert.equal(request.payload.cursor, index === 0 ? undefined : `cap-cursor-${index}`);
        await respond(page, request, catalogPage([
          { actorKey: `npc:${501 + index}`, label: `Name ${index}`, canWrite: false, canReceive: true, canSignAs: false },
        ], { nextCursor: `cap-cursor-${index + 1}` }));
      }
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((item) => item.operation === 'correspondence.catalog.read').length), 3,
        'one Enter press reads no more than three sequential catalog pages');
      assert.equal(await page.locator('#compose-recipient-search-button').innerText(), 'Continue');
      assert.match(await page.locator('#compose-recipient-search-status').innerText(), /partial/i);
      await page.locator('#compose-recipient-search-button').click();
      await page.waitForFunction(() => window.__bridgeRequests.filter((item) => item.operation === 'correspondence.catalog.read').length === 4);
      request = await latestRequest(page, 'correspondence.catalog.read');
      assert.equal(request.payload.cursor, 'cap-cursor-3', 'Continue starts at the first unchecked cursor');
      await respond(page, request, catalogPage([
        { actorKey: 'npc:504', label: 'Mira Guard', canWrite: false, canReceive: false, canSignAs: false },
      ], { nextCursor: 'cap-cursor-4' }));
      await page.waitForFunction(() => window.__bridgeRequests.filter((item) => item.operation === 'correspondence.catalog.read').length === 5);
      request = await latestRequest(page, 'correspondence.catalog.read');
      assert.equal(request.payload.cursor, 'cap-cursor-4');
      await respond(page, request, catalogPage([
        { actorKey: 'npc:505', label: 'Mira Recipient', canWrite: false, canReceive: true, canSignAs: false },
      ], { nextCursor: 'cap-cursor-5' }));
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((item) => item.operation === 'correspondence.catalog.read').length), 5,
        'Compose continues past a name match excluded by canReceive and stops at the first eligible match');
      await page.close();
    });

    await test('recipient search clears stale choices after query and view changes while preserving inventory controls', async () => {
      const page = await authenticatedPage(browser, 'scope-recipient-search-stale');
      await page.getByRole('tab', { name: 'Sealed Fates' }).click();
      await page.getByRole('button', { name: /refresh catalog and inventory/i }).click();
      const catalog = await latestRequest(page, 'correspondence.catalog.read');
      const inventory = await latestRequest(page, 'correspondence.inventory.read');
      await respond(page, catalog, catalogPage([
        { actorKey: 'npc:1', label: 'Writer', canWrite: true, canReceive: false, canSignAs: false },
        { actorKey: 'npc:2', label: 'Recipient', canWrite: false, canReceive: true, canSignAs: false },
      ], { nextCursor: 'stale-search-cursor' }));
      await respond(page, inventory, { inventoryRevision: 'stale-search-items', items: [{ itemKey: 'fixture:ruby', label: 'Ruby', availableQuantity: 5 }], gold: { available: 10 } });
      await page.locator('#letter-writer').selectOption('npc:1');
      await page.locator('#letter-recipient').selectOption('npc:2');
      await page.getByLabel('Letter body').fill('Keep this body.');
      await page.getByLabel('Attach Ruby').check();
      await page.locator('#inventory-items .inventory-quantity').fill('2');
      await page.locator('#gold-amount').fill('3');
      await page.getByRole('button', { name: /review letter/i }).click();
      await page.locator('#compose-recipient-search').fill('Missing');
      await page.locator('#compose-recipient-search-button').click();
      await page.waitForFunction(() => window.__bridgeRequests.filter((item) => item.operation === 'correspondence.catalog.read').length === 2);
      const continuation = await latestRequest(page, 'correspondence.catalog.read');
      assert.equal(continuation.payload.cursor, 'stale-search-cursor');
      await page.locator('#compose-recipient-search').fill('Changed query');
      await page.getByRole('button', { name: 'Mailboxes' }).click();
      assert.equal(await page.locator('#mailbox-catalog-refresh').isDisabled(), true, 'the in-flight catalog guard remains until the read settles');
      await respond(page, continuation, catalogPage([
        { actorKey: 'npc:3', label: 'New actor', canWrite: false, canReceive: true, canSignAs: false },
      ], { revision: 'c'.repeat(64), nextCursor: 'stale-search-next' }));
      assert.equal(await page.locator('#mailbox-recipient-secondary option').count(), 1, 'the old shared catalog is cleared despite the changed search view');
      assert.match(await page.locator('#mail-state').innerText(), /actor list changed/i);
      assert.equal(await page.locator('#mailbox-catalog-more').isDisabled(), true, 'the stale cursor is discarded');
      assert.equal(await page.getByLabel('Letter body').inputValue(), 'Keep this body.');
      assert.equal(await page.getByLabel('Attach Ruby').isChecked(), true);
      assert.equal(await page.locator('#inventory-items .inventory-quantity').inputValue(), '2');
      assert.equal(await page.locator('#gold-amount').inputValue(), '3');
      assert.equal(await page.locator('#letter-review-summary').isHidden(), true);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((item) => item.operation === 'correspondence.inventory.read').length), 1);
      await page.close();
    });

    await test('actor selectors show neutral prompts only when eligible choices exist', async () => {
      const actors = [
        { actorKey: 'npc:401', label: 'Writer One', canWrite: true, canReceive: false, canSignAs: false },
        { actorKey: 'npc:402', label: 'Recipient One', canWrite: false, canReceive: true, canSignAs: false },
      ];
      const page = await authenticatedPage(browser, 'scope-mail-neutral-prompts');
      await page.getByRole('tab', { name: 'Sealed Fates' }).click();
      await page.getByRole('button', { name: /refresh catalog and inventory/i }).click();
      let catalog = await latestRequest(page, 'correspondence.catalog.read');
      let inventory = await latestRequest(page, 'correspondence.inventory.read');
      await respond(page, catalog, catalogPage(actors));
      await respond(page, inventory, { inventoryRevision: 'neutral-prompt-inventory', items: [], gold: { available: 0 } });
      await page.locator('#letter-writer').selectOption('npc:401');
      await page.locator('#letter-recipient').selectOption('npc:402');
      await page.getByLabel('Letter body').fill('This draft survives catalog refresh.');

      const counts = await page.evaluate(() => ({
        catalog: window.__bridgeRequests.filter((request) => request.operation === 'correspondence.catalog.read').length,
        inventory: window.__bridgeRequests.filter((request) => request.operation === 'correspondence.inventory.read').length,
      }));
      await page.getByRole('button', { name: /refresh catalog and inventory/i }).click();
      await page.waitForFunction((before) => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.catalog.read').length > before.catalog
        && window.__bridgeRequests.filter((request) => request.operation === 'correspondence.inventory.read').length > before.inventory, counts);
      catalog = await latestRequest(page, 'correspondence.catalog.read');
      inventory = await latestRequest(page, 'correspondence.inventory.read');
      await respond(page, catalog, catalogPage(actors, { revision: 'e'.repeat(64) }));
      await respond(page, inventory, { inventoryRevision: 'neutral-prompt-inventory-2', items: [], gold: { available: 0 } });
      assert.equal(await page.locator('#letter-writer option[value=""]').innerText(), 'Choose a writer');
      assert.equal(await page.locator('#letter-recipient option[value=""]').innerText(), 'Choose a recipient');
      assert.equal(await page.locator('#letter-writer').inputValue(), 'npc:401', 'eligible writer selection is preserved');
      assert.equal(await page.locator('#letter-recipient').inputValue(), 'npc:402', 'eligible recipient selection is preserved');
      assert.equal(await page.getByLabel('Letter body').inputValue(), 'This draft survives catalog refresh.', 'unselected draft text is preserved');
      assert.deepEqual(await page.locator('#letter-writer option').evaluateAll((options) => options.map((option) => option.value)), ['', 'npc:401']);
      assert.deepEqual(await page.locator('#letter-recipient option').evaluateAll((options) => options.map((option) => option.value)), ['', 'npc:402']);
      await saveScreenshot(page, actorSelectorScreenshotPath);

      const refreshedCounts = await page.evaluate(() => ({
        catalog: window.__bridgeRequests.filter((request) => request.operation === 'correspondence.catalog.read').length,
        inventory: window.__bridgeRequests.filter((request) => request.operation === 'correspondence.inventory.read').length,
      }));
      await page.getByRole('button', { name: /refresh catalog and inventory/i }).click();
      await page.waitForFunction((before) => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.catalog.read').length > before.catalog
        && window.__bridgeRequests.filter((request) => request.operation === 'correspondence.inventory.read').length > before.inventory, refreshedCounts);
      catalog = await latestRequest(page, 'correspondence.catalog.read');
      inventory = await latestRequest(page, 'correspondence.inventory.read');
      await respond(page, catalog, catalogPage([], { revision: 'f'.repeat(64) }));
      await respond(page, inventory, { inventoryRevision: 'neutral-prompt-inventory-3', items: [], gold: { available: 0 } });
      assert.equal(await page.locator('#letter-writer option[value=""]').innerText(), 'No authorized writers');
      assert.equal(await page.locator('#letter-recipient option[value=""]').innerText(), 'No authorized recipients');
      await page.close();
    });

    await test('queues one Skyrim receipt check for the same dispatched transfer without changing its saved letter', async () => {
      const page = await authenticatedPage(browser, 'scope-receipt-check-transfer');
      await prepareComposer(page, 'Synthetic Jarl letter for receipt-check coverage.', {
        inventory: { inventoryRevision: 'receipt-check-items', items: [{ itemKey: 'fixture:amethyst', label: 'Amethyst', availableQuantity: 5 }], gold: { available: 0 } },
      });
      await page.getByLabel('Attach Amethyst').check();
      await page.locator('#inventory-items .inventory-quantity').fill('2');
      await page.getByRole('button', { name: /review letter/i }).click();
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const compose = await latestRequest(page, 'correspondence.compose');
      assert.deepEqual(compose.payload.attachments, [{ itemKey: 'fixture:amethyst', quantity: 2 }]);
      await respond(page, compose, { operationId: compose.payload.operationId, state: 'dispatched' });

      const checkButton = page.locator('#letter-receipt-check');
      assert.equal(await checkButton.count(), 1, 'eligible saved operations expose a separate receipt check');
      assert.equal(await checkButton.isVisible(), true);
      await checkButton.click();
      const check = await latestRequest(page, 'correspondence.receipt.check');
      assert.ok(check, 'the action uses its dedicated native operation');
      assert.deepEqual(check.payload, { operationId: compose.payload.operationId, attemptId: check.payload.attemptId });
      assert.match(check.payload.attemptId, /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
      assert.notEqual(check.payload.attemptId, compose.payload.operationId, 'the check gets its own fresh attempt ID');
      await respond(page, check, {
        operationId: compose.payload.operationId, queued: true, reason: null,
        result: { operationId: compose.payload.operationId, state: 'dispatched' },
      });

      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.receipt.check').length), 1,
        'one explicit click queues one receipt check');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 1,
        'checking a receipt never composes or delivers another copy');
      assert.equal(await page.locator('#letter-operation').inputValue(), compose.payload.operationId, 'the original operation remains selected');
      assert.equal(await page.getByLabel('Letter body').inputValue(), 'Synthetic Jarl letter for receipt-check coverage.');
      assert.equal(await page.getByLabel('Letter body').isDisabled(), true, 'the original transfer lock remains');
      assert.equal(await page.getByLabel('Attach Amethyst').isChecked(), true, 'the original attachment remains selected');
      assert.equal(await page.locator('#inventory-items .inventory-quantity').inputValue(), '2', 'the original attachment quantity is unchanged');
      assert.match(await page.locator('#letter-receipt').innerText(), /check.*queued.*not.*delivery receipt/i,
        'queued acknowledges only the receipt-check command, not delivery');
      assert.equal(await page.locator('#letter-reconcile').innerText(), 'Refresh saved status');
      await saveScreenshot(page, receiptCheckScreenshotPath);
      await page.close();
    });

    await test('receipt-check keeps a confirmed saved result when receivedAt is null', async () => {
      const page = await authenticatedPage(browser, 'scope-receipt-check-null-time');
      await prepareComposer(page, 'The saved text remains visible after receipt confirmation.');
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const compose = await latestRequest(page, 'correspondence.compose');
      await respond(page, compose, { operationId: compose.payload.operationId, state: 'unknown' });
      await page.locator('#letter-receipt-check').click();
      const check = await latestRequest(page, 'correspondence.receipt.check');
      await respond(page, check, {
        operationId: compose.payload.operationId, queued: true, reason: null,
        result: { operationId: compose.payload.operationId, state: 'delivered', receipt: { deliveryConfirmed: true, receivedAt: null } },
      });
      await page.waitForFunction(() => document.getElementById('letter-receipt').textContent.includes('Delivery receipt confirmed'));
      assert.match(await page.locator('#letter-receipt').innerText(), /delivery receipt confirmed/i,
        'a nullable receipt timestamp does not downgrade confirmed delivery');
      assert.doesNotMatch(await page.locator('#letter-receipt').innerText(), /unknown|undefined/i);
      assert.equal(await page.getByLabel('Letter body').inputValue(), 'The saved text remains visible after receipt confirmation.');
      assert.equal(await page.getByLabel('Letter body').isDisabled(), false, 'the terminal saved result releases the current editor');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.receipt.check').length), 1,
        'the nested saved result does not queue an additional check');
      await page.close();
    });

    await test('receipt-check retries reuse an uncertain attempt and closed queued letters cannot be checked', async () => {
      const page = await authenticatedPage(browser, 'scope-receipt-check-retry');
      await prepareComposer(page, 'Receipt-check retry uses its same attempt.');
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const compose = await latestRequest(page, 'correspondence.compose');
      await respond(page, compose, { operationId: compose.payload.operationId, state: 'unknown' });
      const checkButton = page.locator('#letter-receipt-check');
      assert.equal(await checkButton.count(), 1);
      await checkButton.click();
      const first = await latestRequest(page, 'correspondence.receipt.check');
      await respond(page, first, null, { ok: false, error: { code: 'unavailable', message: 'No receipt-check result was returned.' } });
      await page.waitForFunction(() => !document.getElementById('letter-receipt-check').disabled);
      await checkButton.click();
      const retry = await latestRequest(page, 'correspondence.receipt.check');
      assert.notEqual(retry.requestId, first.requestId, 'the native transport request is retried with fresh correlation');
      assert.equal(retry.payload.operationId, compose.payload.operationId, 'retry remains on the original saved operation');
      assert.equal(retry.payload.attemptId, first.payload.attemptId, 'response loss retries the same idempotent attempt');
      await respond(page, retry, {
        operationId: compose.payload.operationId, queued: false, reason: 'executor_unavailable',
        result: { operationId: compose.payload.operationId, state: 'unknown' },
      });
      const receiptRefusal = await page.locator('#letter-receipt').innerText();
      assert.match(receiptRefusal, /fresh game activity.*select Check Skyrim receipt again for this same saved letter.*do not send another copy/i,
        'receipt-check refusal explains how to retry only the check');
      assert.doesNotMatch(receiptRefusal, /Resume this same saved letter/i,
        'receipt-check refusal does not reuse delivery-resume guidance');
      const thirdCount = await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.receipt.check').length);
      await checkButton.click();
      const nextCheck = await latestRequest(page, 'correspondence.receipt.check');
      assert.equal(await page.evaluate((count) => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.receipt.check').length, thirdCount), thirdCount + 1);
      assert.notEqual(nextCheck.payload.attemptId, retry.payload.attemptId, 'a later explicit check starts a fresh attempt');
      await respond(page, nextCheck, {
        operationId: compose.payload.operationId, queued: false, reason: null,
        result: { operationId: compose.payload.operationId, state: 'unknown' },
      });
      await page.waitForFunction(() => /receipt-check result is uncertain/i.test(document.getElementById('letter-receipt').textContent)
        && !document.getElementById('letter-receipt-check').disabled);
      assert.match(await page.locator('#letter-receipt').innerText(), /receipt-check result is uncertain/i,
        'a false/null DTO is malformed and does not confirm a queue refusal');
      assert.equal(await page.getByLabel('Letter body').isDisabled(), true,
        'a malformed refusal does not release the unresolved letter lock');
      assert.equal(await page.locator('#letter-send').isDisabled(), true,
        'a malformed refusal does not re-enable sending');
      await checkButton.click();
      await waitForOperationCount(page, 'correspondence.receipt.check', 4);
      const malformedRetry = await latestRequest(page, 'correspondence.receipt.check');
      assert.equal(malformedRetry.payload.attemptId, nextCheck.payload.attemptId,
        'a malformed false/null response retains the same receipt-check attempt');
      await respond(page, malformedRetry, {
        operationId: compose.payload.operationId, queued: false, reason: 'executor_unavailable',
        result: { operationId: compose.payload.operationId, state: 'unknown' },
      });
      assert.match(await page.locator('#letter-receipt').innerText(), /fresh game activity.*select Check Skyrim receipt again for this same saved letter/i,
        'a fixed refusal resolves the uncertain check with receipt-specific copy');

      await page.close();
      const closedPage = await authenticatedPage(browser, 'scope-receipt-check-closed');
      await prepareComposer(closedPage, 'Closed paid letter remains unavailable.', {
        inventory: { inventoryRevision: 'closed-500', items: [], gold: { available: 500 } },
      });
      await closedPage.locator('#gold-amount').fill('500');
      await closedPage.getByRole('button', { name: /review letter/i }).click();
      await closedPage.getByRole('button', { name: /send sealed letter/i }).click();
      const closedCompose = await latestRequest(closedPage, 'correspondence.compose');
      assert.equal(closedCompose.payload.goldAmount, 500, 'fixture uses a synthetic 500-gold letter');
      await respond(closedPage, closedCompose, { operationId: closedCompose.payload.operationId, state: 'queued', queuedReason: 'operator_closed', canResume: false, operatorClosed: true });
      assert.equal(await closedPage.locator('#letter-receipt-check').isHidden(), true, 'queued closed letters are not eligible for Skyrim receipt checks');
      assert.equal(await closedPage.locator('#letter-send').isDisabled(), true, 'the unresolved paid letter remains locked');
      await closedPage.evaluate(() => document.getElementById('letter-receipt-check').click());
      assert.equal(await closedPage.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.receipt.check').length), 0,
        'an ineligible programmatic click is a no-op');
      assert.equal(await closedPage.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 1,
        'receipt checking never sends another letter');
      await closedPage.close();
    });

    await test('receipt-check conflict retires only the correlated attempt', async () => {
      const page = await authenticatedPage(browser, 'scope-receipt-check-conflict');
      const body = 'Receipt query keeps its original attached letter after an interrupted check.';
      await prepareComposer(page, body, {
        inventory: { inventoryRevision: 'receipt-check-conflict-items', items: [{ itemKey: 'fixture:amethyst', label: 'Amethyst', availableQuantity: 5 }], gold: { available: 0 } },
      });
      await page.getByLabel('Attach Amethyst').check();
      await page.locator('#inventory-items .inventory-quantity').fill('2');
      await page.getByRole('button', { name: /review letter/i }).click();
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const compose = await latestRequest(page, 'correspondence.compose');
      const operationId = compose.payload.operationId;
      await respond(page, compose, { operationId, state: 'unknown' });
      const checkButton = page.locator('#letter-receipt-check');

      await page.evaluate(() => {
        const originalSetTimeout = window.setTimeout.bind(window);
        window.setTimeout = (callback, delay, ...args) => originalSetTimeout(callback, delay === 20000 ? 300 : delay, ...args);
      });
      await checkButton.click();
      const interrupted = await latestRequest(page, 'correspondence.receipt.check');
      await page.waitForFunction(() => /receipt-check result is uncertain/i.test(document.getElementById('letter-receipt').textContent)
        && !document.getElementById('letter-receipt-check').disabled, null, { timeout: 1500 });
      assert.equal(await page.getByLabel('Letter body').inputValue(), body);
      assert.equal(await page.getByLabel('Letter body').isDisabled(), true);
      assert.equal(await page.getByLabel('Attach Amethyst').isChecked(), true);
      assert.equal(await page.locator('#inventory-items .inventory-quantity').inputValue(), '2');

      await checkButton.click();
      const retry = await latestRequest(page, 'correspondence.receipt.check');
      assert.notEqual(retry.requestId, interrupted.requestId);
      assert.equal(retry.payload.operationId, operationId);
      assert.equal(retry.payload.attemptId, interrupted.payload.attemptId, 'an interrupted check retries with its same attempt ID');
      await respond(page, retry, null, { ok: false, error: { code: 'conflict', message: 'The previous check attempt cannot be reused.' } });
      await page.waitForFunction(() => /previous receipt-check attempt cannot be reused/i.test(document.getElementById('letter-receipt').textContent)
        && !document.getElementById('letter-receipt-check').disabled);
      const conflictCopy = await page.locator('#letter-receipt').innerText();
      assert.match(conflictCopy, /select Check Skyrim receipt again to make a new status query for this same saved letter.*letter was not resent/i);
      assert.doesNotMatch(conflictCopy, /no receipt check was queued|superseded/i,
        'conflict copy does not claim the previous attempt was not queued or assert a cause');
      assert.equal(await page.locator('#letter-operation').inputValue(), operationId);
      assert.equal(await page.getByLabel('Letter body').inputValue(), body);
      assert.equal(await page.getByLabel('Letter body').isDisabled(), true, 'conflict keeps the transfer lock');
      assert.equal(await page.getByLabel('Attach Amethyst').isChecked(), true, 'conflict keeps the selected attachment');
      assert.equal(await page.locator('#inventory-items .inventory-quantity').inputValue(), '2');
      assert.equal(await page.locator('#letter-send').isDisabled(), true, 'conflict cannot enable another send');

      await checkButton.click();
      const freshAttempt = await latestRequest(page, 'correspondence.receipt.check');
      assert.notEqual(freshAttempt.payload.attemptId, retry.payload.attemptId, 'the next explicit check gets a fresh attempt');
      assert.equal(freshAttempt.payload.operationId, operationId, 'the fresh attempt remains attached to the original operation');
      await respond(page, freshAttempt, {
        operationId, queued: true, reason: null, result: { operationId, state: 'unknown' },
      });
      assert.match(await page.locator('#letter-receipt').innerText(), /receipt check queued.*not a delivery receipt/i);
      assert.equal(await page.getByLabel('Letter body').inputValue(), body);
      assert.equal(await page.getByLabel('Letter body').isDisabled(), true);
      assert.equal(await page.getByLabel('Attach Amethyst').isChecked(), true);
      assert.equal(await page.locator('#inventory-items .inventory-quantity').inputValue(), '2');
      assert.equal(await page.locator('#letter-send').isDisabled(), true);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 1,
        'receipt conflict recovery never composes another letter');

      await checkButton.click();
      const wrongContextAttempt = await latestRequest(page, 'correspondence.receipt.check');
      const wrongContext = { ...wrongContextAttempt.context, serverContext: 'different-context' };
      assert.equal(await respond(page, wrongContextAttempt, null, {
        ok: false, error: { code: 'conflict', message: 'Unmatched conflict must be ignored.' }, context: wrongContext,
      }), false, 'a wrong-context conflict is ignored');
      await page.waitForFunction(() => /receipt-check result is uncertain/i.test(document.getElementById('letter-receipt').textContent)
        && !document.getElementById('letter-receipt-check').disabled, null, { timeout: 1500 });
      await checkButton.click();
      await waitForOperationCount(page, 'correspondence.receipt.check', 5);
      const afterWrongContext = await latestRequest(page, 'correspondence.receipt.check');
      assert.equal(afterWrongContext.payload.operationId, operationId);
      assert.equal(afterWrongContext.payload.attemptId, wrongContextAttempt.payload.attemptId,
        'an ignored wrong-context conflict retains the same attempt through timeout');
      await respond(page, afterWrongContext, {
        operationId, queued: true, reason: null, result: { operationId, state: 'unknown' },
      });
      assert.equal(await page.locator('#letter-send').isDisabled(), true);
      assert.equal(await page.getByLabel('Letter body').inputValue(), body);
      assert.equal(await page.getByLabel('Letter body').isDisabled(), true);
      assert.equal(await page.getByLabel('Attach Amethyst').isChecked(), true);
      assert.equal(await page.locator('#inventory-items .inventory-quantity').inputValue(), '2');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 1);
      await page.close();
    });

    await test('ordinary view close and reinitialize retain the locked draft cache and unresolved operation ID', async () => {
      const scope = 'Q'.repeat(43);
      const page = await authenticatedPage(browser, 'scope-letter-ordinary-reopen', scope);
      await prepareComposer(page, 'Retained only in the current UI lifetime.');
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const compose = await latestRequest(page, 'correspondence.compose');
      await respond(page, compose, { operationId: compose.payload.operationId, state: 'queued' });
      assert.match(await page.locator('#letter-review-summary').innerText(), /Retained only in the current UI lifetime\./,
        'the review summary contains the private body before auth-loss cleanup');
      await page.getByRole('button', { name: 'Close' }).click();

      const reopened = await initialize(page, newUuid(), '2');
      await respond(page, reopened, authenticatedData('scope-letter-ordinary-reopen', scope));
      assert.equal(await page.getByLabel('Letter body').inputValue(), 'Retained only in the current UI lifetime.');
      assert.equal(await page.locator('#letter-operation').inputValue(), compose.payload.operationId);
      assert.equal(await page.locator('#letter-reconcile').isHidden(), false);
      await page.getByRole('button', { name: /refresh saved status/i }).click();
      const reconcile = await latestRequest(page, 'correspondence.reconcile');
      assert.equal(reconcile.payload.operationId, compose.payload.operationId);
      await respond(page, reconcile, null, { ok: false, error: { code: 'not_found', message: 'No receipt yet.' } });
      assert.equal(await page.locator('#letter-operation').inputValue(), compose.payload.operationId, 'not_found keeps the same ID through ordinary reopen');

      await page.getByRole('button', { name: 'Close' }).click();
      const unauthenticated = await initialize(page, newUuid(), '3');
      await respond(page, unauthenticated, {
        authenticated: false, authRequired: true, serverContext: null, scopeToken: null,
        capabilities: { pcv: true, mp: true, sas: true, correspondence: true, brainwash: true },
        access: { pcv: false, inspector: false, compose: false, authorDetail: false, brainwash: false },
      });
      assert.equal(await page.getByLabel('Letter body').inputValue(), '', 'an unauthenticated bootstrap erases the cached private body');
      assert.equal(await page.locator('#letter-review-summary').innerText(), '', 'an unauthenticated bootstrap erases review-summary text');
      assert.equal(await page.locator('#letter-review-summary').locator('> *').count(), 0, 'an unauthenticated bootstrap removes private review-summary children');
      assert.equal(await page.locator('#letter-review-summary').isHidden(), true);
      assert.equal(await page.locator('#letter-operation').isHidden(), true, 'unresolved IDs are hidden while authorization is absent');

      await page.getByRole('button', { name: 'Close' }).click();
      const reauthenticated = await initialize(page, newUuid(), '4');
      await respond(page, reauthenticated, authenticatedData('scope-letter-ordinary-reopen', scope));
      assert.equal(await page.getByLabel('Letter body').inputValue(), '', 'same-scope reauthentication does not restore erased private text');
      assert.equal(await page.locator('#letter-review-summary').innerText(), '', 'erased review text stays absent after reauthentication');
      assert.equal(await page.locator('#letter-operation').inputValue(), compose.payload.operationId, 'the unresolved operation ID survives same-scope auth loss');
      assert.equal(await page.locator('#letter-reconcile').isHidden(), false, 'same-scope reauthentication restores ID-only reconciliation');
      await page.close();
    });

    await test('starts a new draft beside unresolved IDs and isolates delayed compose and reconcile responses', async () => {
      const page = await authenticatedPage(browser, 'scope-letter-recovery-multiple', 'M'.repeat(43));
      await prepareComposer(page, 'First operation private body.');
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const first = await latestRequest(page, 'correspondence.compose');

      await page.getByRole('button', { name: /new letter/i }).click();
      assert.equal(await page.getByLabel('Letter body').inputValue(), '', 'New letter explicitly clears the prior editor body');
      assert.equal(await page.locator('#letter-operation').inputValue(), first.payload.operationId, 'the unresolved ID remains available');
      await page.getByLabel('Writer').selectOption('npc:1');
      await page.getByLabel('Recipient', { exact: true }).selectOption('npc:2');
      await page.getByLabel('Letter body').fill('Second operation private body.');
      await page.getByRole('button', { name: /review letter/i }).click();
      assert.equal(await page.locator('#letter-send').isDisabled(), true,
        'the UI permits a new draft while the earlier compose is pending but serializes the compose request');
      await respond(page, first, { operationId: first.payload.operationId, state: 'queued' });
      await page.waitForFunction(() => !document.getElementById('letter-send').disabled);
      assert.equal(await page.getByLabel('Letter body').inputValue(), 'Second operation private body.',
        'a delayed first result does not replace the new draft');
      assert.equal(await page.locator('#letter-review-summary').isHidden(), false,
        'a delayed first result does not clear the new draft review');
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const second = await latestRequest(page, 'correspondence.compose');
      assert.notEqual(second.payload.operationId, first.payload.operationId);

      await page.getByRole('button', { name: /new letter/i }).click();
      await page.getByLabel('Writer').selectOption('npc:1');
      await page.getByLabel('Recipient', { exact: true }).selectOption('npc:2');
      await page.getByLabel('Letter body').fill('Current editor stays on this newer draft.');
      await page.getByRole('button', { name: /review letter/i }).click();
      const listedIds = await page.locator('#letter-operation option').evaluateAll((options) => options.map((option) => option.value).filter(Boolean));
      assert.deepEqual(new Set(listedIds), new Set([first.payload.operationId, second.payload.operationId]));
      assert.doesNotMatch(await page.locator('#letter-operation').innerText(), /First operation private body|Second operation private body/,
        'the unresolved list contains IDs and statuses, never prior letter text');

      const currentReceipt = await page.locator('#letter-receipt').innerText();
      await respond(page, second, null, { ok: false, error: { code: 'stale_revision', message: 'Detached operation was not sent.', dispatched: false } });
      await page.waitForFunction((id) => {
        const ids = [...document.querySelectorAll('#letter-operation option')].map((option) => option.value).filter(Boolean);
        return ids.length === 1 && !ids.includes(id);
      }, second.payload.operationId);
      assert.equal(await page.getByLabel('Letter body').inputValue(), 'Current editor stays on this newer draft.');
      assert.equal(await page.getByLabel('Letter body').isDisabled(), false, 'a delayed proven refusal for a detached ID cannot relock the newer draft');
      assert.equal(await page.locator('#letter-review-summary').isHidden(), false, 'a detached refusal cannot clear the newer review');
      assert.equal(await page.locator('#letter-receipt').innerText(), currentReceipt, 'a detached refusal cannot overwrite the newer editor status');
      assert.equal(await page.locator('#letter-send').isDisabled(), false);

      await page.locator('#letter-operation').selectOption(first.payload.operationId);
      await page.getByRole('button', { name: /refresh saved status/i }).click();
      const reconcile = await latestRequest(page, 'correspondence.reconcile');
      assert.equal(reconcile.payload.operationId, first.payload.operationId, 'reconciliation uses the selected old operation ID');
      await page.getByRole('button', { name: /new letter/i }).click();
      await page.getByLabel('Writer').selectOption('npc:1');
      await page.getByLabel('Recipient', { exact: true }).selectOption('npc:2');
      await page.getByLabel('Letter body').fill('This newer draft survives a delayed not-found result.');
      await page.getByRole('button', { name: /review letter/i }).click();
      await respond(page, reconcile, null, { ok: false, error: { code: 'not_found', message: 'No current receipt.' } });
      await page.waitForFunction(() => document.getElementById('letter-recovery-status').textContent.includes('Not found yet; this operation remains unresolved.'));
      assert.match(await page.locator('#letter-recovery-status').innerText(), /not found yet.*remains unresolved/i);
      assert.equal(await page.getByLabel('Letter body').inputValue(), 'This newer draft survives a delayed not-found result.');
      assert.equal(await page.getByLabel('Letter body').isDisabled(), false, 'not_found for an old ID cannot lock the newer editor');
      assert.equal(await page.locator('#letter-send').isDisabled(), false, 'the reviewed newer draft remains sendable');
      if (letterRecoveryScreenshotPath) {
        fs.mkdirSync(path.dirname(letterRecoveryScreenshotPath), { recursive: true });
        await page.screenshot({ path: letterRecoveryScreenshotPath, fullPage: true });
      }

      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const third = await latestRequest(page, 'correspondence.compose');
      await page.getByRole('button', { name: /new letter/i }).click();
      await page.getByLabel('Writer').selectOption('npc:1');
      await page.getByLabel('Recipient', { exact: true }).selectOption('npc:2');
      await page.getByLabel('Letter body').fill('A final draft survives detached delivery confirmation.');
      await page.getByRole('button', { name: /review letter/i }).click();
      await respond(page, third, { operationId: third.payload.operationId, state: 'queued' });
      await page.locator('#letter-operation').selectOption(third.payload.operationId);
      await page.getByRole('button', { name: /refresh saved status/i }).click();
      const terminalReconcile = await latestRequest(page, 'correspondence.reconcile');
      assert.equal(terminalReconcile.payload.operationId, third.payload.operationId);
      await respond(page, terminalReconcile, { operationId: third.payload.operationId, state: 'delivered', receipt: { deliveryConfirmed: true, receivedAt: 'now' } });
      assert.match(await page.locator('#letter-recovery-result').innerText(), new RegExp(`${third.payload.operationId} resolved: delivery receipt confirmed`),
        'a definitive old-ID result is reported in recovery status without replacing the editor receipt');
      assert.equal(await page.getByLabel('Letter body').inputValue(), 'A final draft survives detached delivery confirmation.');
      assert.equal(await page.getByLabel('Letter body').isDisabled(), false, 'an old terminal reconciliation cannot relock the current editor');
      assert.equal(await page.locator('#letter-review-summary').isHidden(), false, 'an old terminal reconciliation cannot clear the newer review');
      assert.match(await page.locator('#letter-recovery-status').innerText(), /not found yet.*remains unresolved/i,
        'the earlier not_found operation remains visible after another ID resolves');
      assert.equal(await page.locator('#letter-send').isDisabled(), false);
      await page.close();
    });

    await test('blocks unresolved semantic duplicates, permits changed intent, and refuses cap overflow without eviction', async () => {
      const actors = [
        { actorKey: 'npc:1', label: 'Writer', canWrite: true, canReceive: true, canSignAs: true },
        { actorKey: 'npc:2', label: 'Recipient', canWrite: false, canReceive: true, canSignAs: false },
        { actorKey: 'npc:3', label: 'Alternate recipient', canWrite: false, canReceive: true, canSignAs: true },
      ];
      const page = await authenticatedPage(browser, 'scope-letter-intent-guard', 'N'.repeat(43));
      await page.evaluate(() => Object.defineProperty(window, 'crypto', { configurable: true, value: undefined }));
      const originalBody = 'Same   semantic\nbody ';
      await prepareComposer(page, originalBody, { actors, inventory: {
        inventoryRevision: 'inventory-before', items: [{ itemKey: 'item:before', label: 'Potion', availableQuantity: 2 }], gold: { available: 10 },
      } });
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const first = await latestRequest(page, 'correspondence.compose');
      assert.equal(first.payload.body, originalBody, 'fingerprint normalization leaves the transmitted body unchanged');
      await respond(page, first, { operationId: first.payload.operationId, state: 'queued' });

      await page.getByRole('button', { name: /new letter/i }).click();
      await page.getByRole('button', { name: /refresh catalog and inventory/i }).click();
      const refreshedCatalog = await latestRequest(page, 'correspondence.catalog.read');
      const refreshedInventory = await latestRequest(page, 'correspondence.inventory.read');
      await respond(page, refreshedCatalog, catalogPage(actors, { revision: 'd'.repeat(64) }));
      await respond(page, refreshedInventory, { inventoryRevision: 'inventory-after', items: [{ itemKey: 'item:after', label: 'Potion', availableQuantity: 2 }], gold: { available: 10 } });
      await page.getByLabel('Writer').selectOption('npc:1');
      await page.getByLabel('Recipient', { exact: true }).selectOption('npc:2');
      await page.getByLabel('Sign as someone else').check();
      await page.getByLabel('Signature shown on the letter').selectOption('npc:3');
      await page.getByLabel('Letter body').fill('  Same   semantic\n body  ');
      await page.getByLabel('Attach Potion').check();
      await page.getByLabel('Gold').fill('1');
      await page.getByRole('button', { name: /review letter/i }).click();
      assert.equal(await page.locator('#letter-send').isDisabled(), true,
        'changed inventory revision, item key, signature, attachments, gold, and whitespace cannot bypass an unresolved semantic duplicate');
      assert.match(await page.locator('#letter-recovery-status').innerText(), /same writer, recipient, and normalized body/i);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 1,
        'the duplicate refusal sends no second request');

      await page.getByRole('button', { name: /new letter/i }).click();
      await page.getByLabel('Writer').selectOption('npc:1');
      await page.getByLabel('Recipient', { exact: true }).selectOption('npc:2');
      await page.getByLabel('Letter body').fill('Changed body is a distinct intent.');
      await page.getByRole('button', { name: /review letter/i }).click();
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const second = await latestRequest(page, 'correspondence.compose');
      await respond(page, second, { operationId: second.payload.operationId, state: 'queued' });

      await page.getByRole('button', { name: /new letter/i }).click();
      await page.getByLabel('Writer').selectOption('npc:1');
      await page.getByLabel('Recipient', { exact: true }).selectOption('npc:3');
      await page.getByLabel('Letter body').fill('Same body, different recipient.');
      await page.getByRole('button', { name: /review letter/i }).click();
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const third = await latestRequest(page, 'correspondence.compose');
      await respond(page, third, { operationId: third.payload.operationId, state: 'queued' });
      assert.equal(await page.locator('#letter-operation option').count(), 3, 'the bounded unresolved list retains all three operation IDs');

      await page.getByRole('button', { name: /new letter/i }).click();
      await page.getByLabel('Writer').selectOption('npc:1');
      await page.getByLabel('Recipient', { exact: true }).selectOption('npc:2');
      await page.getByLabel('Letter body').fill('Fourth unique letter.');
      await page.getByRole('button', { name: /review letter/i }).click();
      assert.equal(await page.locator('#letter-send').isDisabled(), true, 'the fourth unresolved send is explicitly refused at the cap');
      assert.match(await page.locator('#letter-recovery-status').innerText(), /three-operation limit blocks new letters.*all waiting letters remain listed.*reconcile one before sending another/i);
      assert.deepEqual(await page.locator('#letter-operation option').evaluateAll((options) => options.map((option) => option.value).filter(Boolean)),
        [first.payload.operationId, second.payload.operationId, third.payload.operationId], 'cap exhaustion never silently evicts an unresolved ID');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 3);
      await page.locator('#letter-operation').selectOption(first.payload.operationId);
      await page.getByRole('button', { name: /refresh saved status/i }).click();
      const reconcile = await latestRequest(page, 'correspondence.reconcile');
      await respond(page, reconcile, null, { ok: false, error: { code: 'not_found', message: 'No receipt yet.' } });
      assert.match(await page.locator('#letter-recovery-status').innerText(), /three-operation limit blocks new letters.*all waiting letters remain listed.*not found yet.*this operation remains unresolved/i,
        'at capacity, reconciliation still reports that the selected not_found operation remains unresolved');
      assert.deepEqual(await page.locator('#letter-operation option').evaluateAll((options) => options.map((option) => option.value).filter(Boolean)),
        [first.payload.operationId, second.payload.operationId, third.payload.operationId], 'not_found at capacity preserves all three IDs');
      await page.close();
    });

    await test('reserves transfer-bearing sends across unresolved IDs while allowing text-only letters', async () => {
      const page = await authenticatedPage(browser, 'scope-letter-transfer-reservation', 'P'.repeat(43));
      const actors = [
        { actorKey: 'npc:1', label: 'Writer', canWrite: true, canReceive: true, canSignAs: true },
        { actorKey: 'npc:2', label: 'Recipient', canWrite: false, canReceive: true, canSignAs: false },
      ];
      await prepareComposer(page, 'First transfer operation.', { actors, inventory: {
        inventoryRevision: 'transfer-inventory-1', items: [{ itemKey: 'item:old', label: 'Potion', availableQuantity: 2 }], gold: { available: 10 },
      } });
      await page.getByLabel('Attach Potion').check();
      await page.getByRole('button', { name: /review letter/i }).click();
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const transfer = await latestRequest(page, 'correspondence.compose');
      await respond(page, transfer, { operationId: transfer.payload.operationId, state: 'queued' });

      await page.getByRole('button', { name: /new letter/i }).click();
      await page.getByLabel('Writer').selectOption('npc:1');
      await page.getByLabel('Recipient', { exact: true }).selectOption('npc:2');
      await page.getByLabel('Letter body').fill('A distinct text-only letter can proceed.');
      await page.getByRole('button', { name: /review letter/i }).click();
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const textOnly = await latestRequest(page, 'correspondence.compose');
      await respond(page, textOnly, { operationId: textOnly.payload.operationId, state: 'queued' });
      assert.deepEqual(textOnly.payload.attachments, [], 'a pending gift does not block a distinct text-only letter');

      await page.getByRole('button', { name: /new letter/i }).click();
      await page.getByRole('button', { name: /refresh catalog and inventory/i }).click();
      const catalog = await latestRequest(page, 'correspondence.catalog.read');
      const inventory = await latestRequest(page, 'correspondence.inventory.read');
      await respond(page, catalog, catalogPage(actors, { revision: 'e'.repeat(64) }));
      await respond(page, inventory, { inventoryRevision: 'transfer-inventory-2', items: [{ itemKey: 'item:new', label: 'Potion', availableQuantity: 2 }], gold: { available: 10 } });
      await page.getByLabel('Writer').selectOption('npc:1');
      await page.getByLabel('Recipient', { exact: true }).selectOption('npc:2');
      await page.getByLabel('Letter body').fill('A second transfer must wait.');
      await page.getByLabel('Attach Potion').check();
      await page.getByRole('button', { name: /review letter/i }).click();
      assert.equal(await page.locator('#letter-send').isDisabled(), true, 'a second transfer stays blocked after inventory refresh');
      assert.match(await page.locator('#letter-recovery-status').innerText(), /transfer-bearing operation remains unresolved/i);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 2);

      await page.locator('#letter-operation').selectOption(transfer.payload.operationId);
      await page.getByRole('button', { name: /refresh saved status/i }).click();
      let reconcile = await latestRequest(page, 'correspondence.reconcile');
      assert.equal(reconcile.payload.operationId, transfer.payload.operationId);
      await respond(page, reconcile, null, { ok: false, error: { code: 'not_found', message: 'No receipt yet.' } });
      assert.equal(await page.locator('#letter-send').isDisabled(), true, 'not_found does not release a transfer reservation');

      await page.getByRole('button', { name: /refresh saved status/i }).click();
      reconcile = await latestRequest(page, 'correspondence.reconcile');
      assert.equal(reconcile.payload.operationId, transfer.payload.operationId, 'the same ID remains available for later reconciliation');
      await respond(page, reconcile, { operationId: transfer.payload.operationId, state: 'delivered', receipt: { deliveryConfirmed: true, receivedAt: 'now' } });
      await page.getByRole('button', { name: /refresh waiting letters/i }).click();
      await waitForOperationCount(page, 'correspondence.pending.read', 2);
      const pendingRead = await latestRequest(page, 'correspondence.pending.read');
      await respond(page, pendingRead, { operations: [], limited: false, nextCursor: null });
      await page.waitForFunction(() => !document.getElementById('letter-send').disabled);
      assert.equal(await page.locator('#letter-send').isDisabled(), false,
        'a matching definitive receipt frees the transfer reservation after a fresh complete waiting-letter scan');
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const third = await latestRequest(page, 'correspondence.compose');
      assert.notEqual(third.payload.operationId, transfer.payload.operationId);
      assert.deepEqual(third.payload.attachments, [{ itemKey: 'item:new', quantity: 1 }]);
      await page.close();
    });

    await test('unmarked auth/stale errors retain unresolved operations and not_found does not prove non-dispatch', async () => {
      const page = await authenticatedPage(browser, 'scope-auth-recovery', 'B'.repeat(43));
      await page.getByRole('tab', { name: 'Sealed Fates' }).click();
      await page.getByRole('button', { name: /refresh catalog and inventory/i }).click();
      const catalog = await latestRequest(page, 'correspondence.catalog.read');
      const inventory = await latestRequest(page, 'correspondence.inventory.read');
      await respond(page, catalog, catalogPage([{ actorKey: 'npc:1', label: 'Writer', canWrite: true, canReceive: true, canSignAs: true }, { actorKey: 'npc:2', label: 'Recipient', canWrite: false, canReceive: true, canSignAs: false }]));
      await respond(page, inventory, { inventoryRevision: 'inventory-1', items: [], gold: { available: 10 } });
      await page.getByLabel('Writer').selectOption('npc:1');
      await page.getByLabel('Recipient', { exact: true }).selectOption('npc:2');
      await page.getByLabel('Letter body').fill('One retained operation.');
      await page.getByRole('button', { name: /review letter/i }).click();
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const compose = await latestRequest(page, 'correspondence.compose');
      await respond(page, compose, null, { ok: false, error: { code: 'stale_context', message: 'Fixed stale response.' } });
      assert.equal(await page.locator('#letter-reconcile').isHidden(), true, 'reconciliation stays unavailable while authorization is stale');
      assert.equal(await page.locator('#letter-operation option').evaluateAll((options) => options.map((option) => option.value).filter(Boolean)).then((ids) => ids.length), 0,
        'unresolved IDs stay out of the recovery controls while authorization is lost');
      assert.equal(await page.getByLabel('Letter body').isDisabled(), true);
      assert.equal(await page.getByLabel('Letter body').inputValue(), '', 'authorization errors clear private compose text');
      await page.getByRole('button', { name: 'Close' }).click();
      const reopened = await initialize(page, newUuid(), '2');
      await respond(page, reopened, authenticatedData('scope-auth-recovery-reopen', 'B'.repeat(43)));
      assert.equal(await page.locator('#letter-reconcile').isHidden(), false, 'same confirmed scope restores the original operation handle');
      assert.equal(await page.locator('#letter-operation').inputValue(), compose.payload.operationId, 'same-scope reopen restores the exact unresolved ID');
      assert.equal(await page.getByLabel('Letter body').inputValue(), '', 'same-scope recovery does not restore unauthorized compose text');
      await page.getByRole('button', { name: /refresh saved status/i }).click();
      const reconcile = await latestRequest(page, 'correspondence.reconcile');
      assert.equal(reconcile.payload.operationId, compose.payload.operationId);
      await respond(page, reconcile, null, { ok: false, error: { code: 'not_found', message: 'No current receipt.' } });
      assert.equal(await page.locator('#letter-reconcile').isHidden(), false, 'generic not_found never unlocks an uncertain compose');
      assert.match(await page.locator('#letter-recovery-status').innerText(), /not found yet.*remains unresolved/i);
      assert.equal(await page.getByLabel('Letter body').isDisabled(), true);

      const newScope = await initialize(page, newUuid(), '3');
      await respond(page, newScope, authenticatedData('scope-auth-recovery-new', 'C'.repeat(43)));
      assert.equal(await page.locator('#letter-reconcile').isHidden(), true, 'an authenticated server-scope change clears the old operation handles');
      assert.deepEqual(await page.locator('#letter-operation option').evaluateAll((options) => options.map((option) => option.value).filter(Boolean)), []);
      await page.close();
    });

    await test('malformed dispatched markers are rejected conservatively', async () => {
      const page = await authenticatedPage(browser);
      await page.getByRole('tab', { name: 'Sealed Fates' }).click();
      await page.getByRole('button', { name: /refresh catalog and inventory/i }).click();
      const catalog = await latestRequest(page, 'correspondence.catalog.read');
      const inventory = await latestRequest(page, 'correspondence.inventory.read');
      await respond(page, catalog, catalogPage([{ actorKey: 'npc:1', label: 'Writer', canWrite: true, canReceive: true, canSignAs: true }, { actorKey: 'npc:2', label: 'Recipient', canWrite: false, canReceive: true, canSignAs: false }]));
      await respond(page, inventory, { inventoryRevision: 'inventory-1', items: [], gold: { available: 10 } });
      await page.getByLabel('Writer').selectOption('npc:1');
      await page.getByLabel('Recipient', { exact: true }).selectOption('npc:2');
      await page.getByLabel('Letter body').fill('Malformed marker draft.');
      await page.getByRole('button', { name: /review letter/i }).click();
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const compose = await latestRequest(page, 'correspondence.compose');
      const malformed = { version: compose.version, requestId: compose.requestId, operation: compose.operation, context: compose.context,
        ok: false, error: { code: 'stale_revision', message: 'Malformed marker.', dispatched: 'false' } };
      const accepted = await page.evaluate((response) => window.departmentReceive(JSON.stringify(response)), malformed);
      assert.equal(accepted, false, 'a non-boolean marker is not accepted by the boundary');
      await page.getByRole('button', { name: 'Close' }).click();
      assert.equal(await page.getByLabel('Letter body').isDisabled(), true, 'invalid response does not unlock the in-flight operation');
      await page.close();
    });

    await test('terminal compose results require a fresh review before another send', async () => {
      const page = await authenticatedPage(browser);
      await page.getByRole('tab', { name: 'Sealed Fates' }).click();
      await page.getByRole('button', { name: /refresh catalog and inventory/i }).click();
      const catalog = await latestRequest(page, 'correspondence.catalog.read');
      const inventory = await latestRequest(page, 'correspondence.inventory.read');
      await respond(page, catalog, catalogPage([{ actorKey: 'npc:1', label: 'Writer', canWrite: true, canReceive: true, canSignAs: true }, { actorKey: 'npc:2', label: 'Recipient', canWrite: false, canReceive: true, canSignAs: false }]));
      await respond(page, inventory, { inventoryRevision: 'inventory-1', items: [], gold: { available: 10 } });
      await page.getByLabel('Writer').selectOption('npc:1');
      await page.getByLabel('Recipient', { exact: true }).selectOption('npc:2');
      await page.getByLabel('Letter body').fill('One reviewed letter.');
      await page.getByRole('button', { name: /review letter/i }).click();
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const compose = await latestRequest(page, 'correspondence.compose');
      await respond(page, compose, { operationId: compose.payload.operationId, state: 'rejected' });
      assert.equal(await page.locator('#letter-send').isDisabled(), true, 'terminal compose clears the prior review');
      assert.equal(await page.locator('#letter-review').isDisabled(), false);
      await page.getByRole('button', { name: /review letter/i }).click();
      assert.equal(await page.locator('#letter-send').isDisabled(), false, 'a new deliberate review re-enables sending');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 1);
      await page.close();
    });

    await test('late inspector responses cannot mutate a changed perspective, query, or mailbox', async () => {
      const perspectives = {
        mp: { choices: [{ actorKey: 'actor:mp-owner', label: 'Countess Example' }, { actorKey: 'npc:mp-other', label: 'Other Owner' }, { actorKey: 'npc:captain', label: 'Captain Snide' }], limited: false },
        sas: { choices: [{ actorKey: 'actor:sas-owner', label: 'Captain Snide' }, { actorKey: 'npc:sas-other', label: 'Other Captain' }], limited: false },
      };
      const page = await authenticatedPage(browser, 'scope-inspectors', 'C'.repeat(43), { perspectives });
      await page.getByRole('tab', { name: 'Mind Poisoning' }).click();
      await page.getByRole('tabpanel', { name: 'Mind Poisoning' }).getByLabel('Perspective').selectOption('actor:mp-owner');
      await page.getByLabel(/Target filter/).selectOption('npc:captain');
      await page.getByRole('button', { name: /refresh relationship history/i }).click();
      let request = await latestRequest(page, 'mp.relationships.read');
      await page.getByRole('tabpanel', { name: 'Mind Poisoning' }).getByLabel('Perspective').selectOption('npc:mp-other');
      await page.getByLabel(/Target filter/).selectOption('');
      const record = { id: 'stale-mp', owner: 'Countess Example', target: 'Captain Snide', at: 'now', proposedDelta: 0, appliedDelta: 0,
        historicalBefore: 0, historicalAfter: 0, currentValue: 0, currentAsOf: 'now', sourceKind: 'review', fixedReason: 'STALE_MP_SENTINEL', kind: 'relationship', confirmation: 'confirmed' };
      await respond(page, request, { perspectiveActorKey: 'actor:mp-owner', records: [record], limited: false, nextCursor: null });
      assert.equal(await page.getByText('STALE_MP_SENTINEL', { exact: true }).count(), 0, 'perspective and target changes reject a late page');

      await page.getByRole('tab', { name: 'Sworn & Scorned' }).click();
      await page.getByRole('tabpanel', { name: 'Sworn & Scorned' }).getByLabel('Perspective').selectOption('actor:sas-owner');
      await page.getByRole('button', { name: /refresh grievances and promises/i }).click();
      request = await latestRequest(page, 'sas.issues.read');
      await page.getByRole('tabpanel', { name: 'Sworn & Scorned' }).getByLabel('Perspective').selectOption('npc:sas-other');
      const issue = { id: 'stale-sas', kind: 'grievance', owner: 'Captain Snide', counterpart: 'Baron Wit', direction: 'owed by counterpart',
        matter: 'STALE_SAS_SENTINEL', nature: 'public insult', status: 'open', settlement: 'unknown' };
      await respond(page, request, { perspectiveActorKey: 'actor:sas-owner', issues: [issue], limited: false, nextCursor: null });
      assert.equal(await page.getByText('STALE_SAS_SENTINEL', { exact: true }).count(), 0, 'S&S perspective changes reject a late page');

      await page.getByRole('tab', { name: 'Sealed Fates' }).click();
      await page.getByRole('button', { name: /refresh catalog and inventory/i }).click();
      const catalog = await latestRequest(page, 'correspondence.catalog.read');
      const inventory = await latestRequest(page, 'correspondence.inventory.read');
      await respond(page, catalog, catalogPage([
        { actorKey: 'npc:101', label: 'Archive One', canWrite: false, canReceive: true, canSignAs: false },
        { actorKey: 'npc:102', label: 'Archive Two', canWrite: false, canReceive: true, canSignAs: false },
      ]));
      await respond(page, inventory, { inventoryRevision: 'inventory-1', items: [], gold: { available: 0 } });
      await page.getByRole('button', { name: 'Mailboxes' }).click();
      const recipient = page.getByLabel('Recipient mailbox');
      await recipient.selectOption('npc:101');
      await page.getByRole('button', { name: 'Refresh mailbox' }).click();
      request = await latestRequest(page, 'correspondence.mailbox.read');
      await recipient.selectOption('npc:102');
      await respond(page, request, { recipientActorKey: 'npc:101', letters: [{ letterId: 'old-mail', claimedSignature: 'Old', receivedAt: 'today',
        bodyPreview: 'STALE_MAILBOX_SENTINEL', attachments: [], deliveryConfirmed: true }], limited: false, nextCursor: null });
      assert.equal(await page.getByText('STALE_MAILBOX_SENTINEL', { exact: true }).count(), 0, 'recipient changes reject a late mailbox response');
      await page.close();
    });

    await test('mailbox preserves receipt-confirmed letters when the projected date is null', async () => {
      const page = await authenticatedPage(browser, 'mailbox-null-received-at', 'C'.repeat(43), { access: { compose: false } });
      const recipient = await prepareMailbox(page, [{ actorKey: 'npc:104', label: 'Retired Envoy', canWrite: false, canReceive: false, canSignAs: false }]);
      await recipient.selectOption('npc:104');
      await page.getByRole('button', { name: 'Refresh mailbox' }).click();
      const mailbox = await latestRequest(page, 'correspondence.mailbox.read');
      await respond(page, mailbox, { recipientActorKey: 'npc:104', letters: [
        { letterId: 'letter-null-date', claimedSignature: 'Retired Envoy', receivedAt: null, bodyPreview: 'A confirmed note.', attachments: [], deliveryConfirmed: true },
        { letterId: 'letter-iso-date', claimedSignature: 'Retired Envoy', receivedAt: '2026-11-10T12:34:56Z', bodyPreview: 'A dated note.', attachments: [], deliveryConfirmed: true },
      ], limited: false, nextCursor: null });
      const letter = page.locator('[data-letter-id="letter-null-date"]');
      await letter.waitFor({ timeout: 1000 });
      assert.equal(await page.locator('[data-letter-id="letter-iso-date"]').count(), 1, 'producer ISO timestamps remain valid');
      assert.match(await page.locator('[data-letter-id="letter-iso-date"]').innerText(), /2026-11-10T12:34:56Z/);
      assert.match(await letter.innerText(), /Date unavailable/);
      await letter.click();
      const detail = await latestRequest(page, 'correspondence.detail.read');
      await respond(page, detail, { letterId: 'letter-null-date', claimedSignature: 'Retired Envoy', receivedAt: null, body: 'The full confirmed note.', attachments: [], deliveryConfirmed: true });
      await page.getByText('The full confirmed note.', { exact: true }).waitFor();
      assert.match(await page.locator('#detail-heading-secondary').innerText(), /date unavailable/i);
      await page.close();
    });

    await test('mailbox detail opens a receipt-confirmed letter when the projected date is null', async () => {
      const page = await authenticatedPage(browser, 'mailbox-detail-null-date', 'G'.repeat(43), { access: { compose: false } });
      const recipient = await prepareMailbox(page);
      await recipient.selectOption('npc:104');
      await page.getByRole('button', { name: 'Refresh mailbox' }).click();
      const mailbox = await latestRequest(page, 'correspondence.mailbox.read');
      await respond(page, mailbox, { recipientActorKey: 'npc:104', letters: [{ letterId: 'letter-detail-null-date', claimedSignature: 'Retired Envoy',
        receivedAt: '2026-11-10T12:34:56Z', bodyPreview: 'A confirmed note.', attachments: [], deliveryConfirmed: true }], limited: false, nextCursor: null });
      await page.locator('[data-letter-id="letter-detail-null-date"]').click();
      const detail = await latestRequest(page, 'correspondence.detail.read');
      await respond(page, detail, { letterId: 'letter-detail-null-date', claimedSignature: 'Retired Envoy', receivedAt: null,
        body: 'Full confirmed text with unavailable date.', attachments: [], deliveryConfirmed: true });
      await page.getByText('Full confirmed text with unavailable date.', { exact: true }).waitFor({ timeout: 1000 });
      assert.match(await page.locator('#detail-heading-secondary').innerText(), /date unavailable/i);
      await page.close();
    });

    await test('mailbox state regression: refresh clears detail, paging preserves it, and stale same-ID details stay closed', async () => {
      const page = await authenticatedPage(browser, 'mailbox-detail-refresh', 'H'.repeat(43), { access: { compose: false } });
      const recipient = await prepareMailbox(page);
      await recipient.selectOption('npc:104');
      await page.getByRole('button', { name: 'Refresh mailbox' }).click();
      let mailbox = await latestRequest(page, 'correspondence.mailbox.read');
      await respond(page, mailbox, { recipientActorKey: 'npc:104', letters: [{ letterId: 'same-mail', claimedSignature: 'Retired Envoy',
        receivedAt: null, bodyPreview: 'Current page.', attachments: [], deliveryConfirmed: true }], limited: true, nextCursor: 'older-cursor' });
      await page.locator('[data-letter-id="same-mail"]').click();
      let detail = await latestRequest(page, 'correspondence.detail.read');
      await respond(page, detail, { letterId: 'same-mail', claimedSignature: 'Retired Envoy', receivedAt: null,
        body: 'CURRENT_DETAIL_SENTINEL', attachments: [], deliveryConfirmed: true });
      await page.getByText('CURRENT_DETAIL_SENTINEL', { exact: true }).waitFor();

      await page.getByRole('button', { name: 'Load older' }).click();
      mailbox = await latestRequest(page, 'correspondence.mailbox.read');
      await respond(page, mailbox, { recipientActorKey: 'npc:104', letters: [{ letterId: 'older-mail', claimedSignature: 'Retired Envoy',
        receivedAt: null, bodyPreview: 'Older page.', attachments: [], deliveryConfirmed: true }], limited: false, nextCursor: null });
      assert.equal(await page.getByText('CURRENT_DETAIL_SENTINEL', { exact: true }).count(), 1, 'paging keeps the current detail visible');

      await page.getByRole('button', { name: 'Refresh mailbox' }).click();
      mailbox = await latestRequest(page, 'correspondence.mailbox.read');
      assert.equal(await page.locator('#letter-detail-secondary').isHidden(), true, 'full refresh clears the open detail before its reply');
      assert.equal(await page.locator('#detail-body-secondary').textContent(), '', 'full refresh removes the prior body');
      await respond(page, mailbox, { recipientActorKey: 'npc:104', letters: [], limited: false, nextCursor: null });
      assert.equal(await page.locator('.mail-item').count(), 0, 'full refresh replaces the old mailbox snapshot');
      assert.equal(await page.locator('#letter-detail-secondary').isHidden(), true, 'empty refresh leaves detail closed');

      await page.getByRole('button', { name: 'Refresh mailbox' }).click();
      mailbox = await latestRequest(page, 'correspondence.mailbox.read');
      await respond(page, mailbox, { recipientActorKey: 'npc:104', letters: [{ letterId: 'same-mail', claimedSignature: 'Retired Envoy',
        receivedAt: null, bodyPreview: 'Refreshed page.', attachments: [], deliveryConfirmed: true }], limited: false, nextCursor: null });
      await page.locator('[data-letter-id="same-mail"]').click();
      detail = await latestRequest(page, 'correspondence.detail.read');
      await page.getByRole('button', { name: 'Refresh mailbox' }).click();
      mailbox = await latestRequest(page, 'correspondence.mailbox.read');
      await respond(page, mailbox, { recipientActorKey: 'npc:104', letters: [{ letterId: 'same-mail', claimedSignature: 'Retired Envoy',
        receivedAt: null, bodyPreview: 'New snapshot.', attachments: [], deliveryConfirmed: true }], limited: false, nextCursor: null });
      await respond(page, detail, { letterId: 'same-mail', claimedSignature: 'Retired Envoy', receivedAt: null,
        body: 'STALE_DETAIL_SENTINEL', attachments: [], deliveryConfirmed: true });
      assert.equal(await page.getByText('STALE_DETAIL_SENTINEL', { exact: true }).count(), 0, 'an old same-ID detail cannot reopen after full refresh');
      assert.equal(await page.locator('#letter-detail-secondary').isHidden(), true, 'the refreshed row remains unselected');
      await page.close();
    });

    await test('mailbox state regression: busy row clicks are ignored and failed B clears old detail', async () => {
      const page = await authenticatedPage(browser, 'mailbox-detail-concurrent', 'I'.repeat(43), { access: { compose: false } });
      const recipient = await prepareMailbox(page);
      await recipient.selectOption('npc:104');
      await page.getByRole('button', { name: 'Refresh mailbox' }).click();
      const mailbox = await latestRequest(page, 'correspondence.mailbox.read');
      await respond(page, mailbox, { recipientActorKey: 'npc:104', letters: [
        { letterId: 'letter-a', claimedSignature: 'Retired Envoy', receivedAt: null, bodyPreview: 'A.', attachments: [], deliveryConfirmed: true },
        { letterId: 'letter-b', claimedSignature: 'Second Envoy', receivedAt: null, bodyPreview: 'B.', attachments: [], deliveryConfirmed: true },
      ], limited: false, nextCursor: null });

      await page.locator('[data-letter-id="letter-a"]').click();
      let detail = await latestRequest(page, 'correspondence.detail.read');
      await page.locator('[data-letter-id="letter-b"]').evaluate((node) => node.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })));
      assert.equal(await page.locator('[data-letter-id="letter-a"]').getAttribute('aria-pressed'), 'true', 'busy detail keeps its selected row');
      assert.equal(await page.locator('[data-letter-id="letter-b"]').isDisabled(), true, 'busy detail disables other row actions');
      assert.equal(await page.locator('[data-letter-id="letter-b"]').getAttribute('aria-pressed'), 'false', 'a busy click does not change selection');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((item) => item.operation === 'correspondence.detail.read').length), 1,
        'busy row clicks do not dispatch another detail read');
      await respond(page, detail, { letterId: 'letter-a', claimedSignature: 'Retired Envoy', receivedAt: null,
        body: 'OPEN_DETAIL_SENTINEL', attachments: [], deliveryConfirmed: true });
      await page.getByText('OPEN_DETAIL_SENTINEL', { exact: true }).waitFor();

      await page.locator('[data-letter-id="letter-b"]').click();
      detail = await latestRequest(page, 'correspondence.detail.read');
      assert.equal(await page.locator('#letter-detail-secondary').isHidden(), true, 'starting B clears A before the read completes');
      assert.equal(await page.locator('#detail-body-secondary').textContent(), '', 'starting B removes A body text');
      await respond(page, detail, null, { ok: false, error: { code: 'unavailable', message: 'Synthetic detail failure.' } });
      await page.waitForFunction(() => document.getElementById('mailbox-read-state-secondary')?.dataset.state === 'error', null, { timeout: 1000 });
      assert.equal(await page.getByText('OPEN_DETAIL_SENTINEL', { exact: true }).count(), 0, 'failed B never leaves A content visible');
      assert.equal(await page.locator('#letter-detail-secondary').isHidden(), true, 'failed B leaves the detail pane closed');
      await page.close();
    });

    await test('mailbox read status distinguishes empty, malformed, transport, and authorization results', async () => {
      const page = await authenticatedPage(browser, 'mailbox-read-status', 'D'.repeat(43), { access: { compose: false } });
      const recipient = await prepareMailbox(page);
      await recipient.selectOption('npc:104');
      const status = page.locator('#mailbox-read-state-secondary');
      assert.equal(await status.count(), 1, 'mailbox reads have a dedicated live status');
      assert.equal(await status.textContent(), '', 'a fresh mailbox read status starts clear');

      await page.getByRole('button', { name: 'Refresh mailbox' }).click();
      let request = await latestRequest(page, 'correspondence.mailbox.read');
      await respond(page, request, { recipientActorKey: 'npc:104', letters: [], limited: false, nextCursor: null });
      await page.getByText('No receipt-confirmed delivered letters are recorded for this recipient.', { exact: true }).waitFor({ timeout: 1000 });
      assert.equal(await page.getByText('Mailbox loaded. Opening a record does not tell an NPC anything.', { exact: true }).count(), 1,
        'the mailbox read success remains visible after busy controls settle');
      assert.equal(await status.count(), 1, 'mailbox reads have a dedicated live status');
      assert.equal(await status.textContent(), 'Mailbox loaded. Opening a record does not tell an NPC anything.');
      assert.equal(await status.getAttribute('data-state'), 'success');
      assert.match(await page.locator('#mail-state').textContent(), /available to this Inspector/i, 'read feedback does not replace the authorization banner');

      await page.getByRole('button', { name: 'Refresh mailbox' }).click();
      request = await latestRequest(page, 'correspondence.mailbox.read');
      await respond(page, request, { recipientActorKey: 'npc:104', letters: [{ letterId: 'unconfirmed-mail', claimedSignature: 'Retired Envoy',
        receivedAt: null, bodyPreview: 'Must not display.', attachments: [], deliveryConfirmed: false }], limited: false, nextCursor: null });
      await page.waitForFunction(() => document.getElementById('mailbox-read-state-secondary')?.dataset.state === 'error', null, { timeout: 1000 });
      assert.equal(await page.locator('[data-letter-id="unconfirmed-mail"]').count(), 0, 'receipt confirmation remains mandatory');
      assert.doesNotMatch(await status.textContent(), /available to this Inspector/i);

      await page.getByRole('button', { name: 'Refresh mailbox' }).click();
      request = await latestRequest(page, 'correspondence.mailbox.read');
      await respond(page, request, null, { ok: false, error: { code: 'unavailable', message: 'Synthetic server details must stay hidden.' } });
      await page.waitForFunction(() => document.getElementById('mailbox-read-state-secondary')?.dataset.state === 'error'
        && document.getElementById('mailbox-read-state-secondary').textContent !== '', null, { timeout: 1000 });
      assert.doesNotMatch(await status.textContent(), /Synthetic server details/);

      await page.getByRole('button', { name: 'Refresh mailbox' }).click();
      request = await latestRequest(page, 'correspondence.mailbox.read');
      await respond(page, request, null, { ok: false, error: { code: 'unauthorized', message: 'Synthetic authorization ended.' } });
      await page.waitForFunction(() => document.getElementById('mailbox-read-state-secondary')?.textContent === ''
        && /authentication is required/i.test(document.getElementById('mail-state').textContent), null, { timeout: 1000 });
      assert.equal(await page.locator('.mail-item').count(), 0, 'authorization loss clears private mailbox rows');
      await page.close();
    });

    await test('mailbox pages deduplicate rows and reject stale cursors and detail after recipient changes', async () => {
      const page = await authenticatedPage(browser, 'mailbox-pagination', 'E'.repeat(43), { access: { compose: false } });
      const recipient = await prepareMailbox(page);
      await recipient.selectOption('npc:104');
      await page.getByRole('button', { name: 'Refresh mailbox' }).click();
      let request = await latestRequest(page, 'correspondence.mailbox.read');
      const firstLetter = { letterId: 'mail-page-one', claimedSignature: 'Retired Envoy', receivedAt: '2026-11-10T12:34:56Z',
        bodyPreview: 'First page.', attachments: [], deliveryConfirmed: true };
      await respond(page, request, { recipientActorKey: 'npc:104', letters: [firstLetter], limited: false, nextCursor: 'cursor-page-2' });
      assert.equal(await page.locator('[data-letter-id="mail-page-one"]').count(), 1);
      const older = page.getByRole('button', { name: 'Load older' });
      assert.equal(await older.isDisabled(), false);
      await older.click();
      request = await latestRequest(page, 'correspondence.mailbox.read');
      assert.deepEqual(request.payload, { recipientActorKey: 'npc:104', limit: 50, cursor: 'cursor-page-2' });
      await respond(page, request, { recipientActorKey: 'npc:104', letters: [firstLetter,
        { letterId: 'mail-page-two', claimedSignature: 'Retired Envoy', receivedAt: '2026-11-10T12:35:56Z', bodyPreview: 'Second page.', attachments: [], deliveryConfirmed: true }],
      limited: false, nextCursor: 'cursor-page-3' });
      assert.equal(await page.locator('[data-letter-id="mail-page-one"]').count(), 1, 'duplicate IDs across pages render once');
      assert.equal(await page.locator('[data-letter-id="mail-page-two"]').count(), 1);

      await older.click();
      const stalePage = await latestRequest(page, 'correspondence.mailbox.read');
      assert.equal(stalePage.payload.cursor, 'cursor-page-3');
      await recipient.selectOption('npc:105');
      await respond(page, stalePage, { recipientActorKey: 'npc:104', letters: [{ ...firstLetter, letterId: 'stale-cursor-mail', bodyPreview: 'STALE_CURSOR_SENTINEL' }],
        limited: false, nextCursor: null });
      assert.equal(await page.getByText('STALE_CURSOR_SENTINEL', { exact: true }).count(), 0, 'a prior recipient cursor cannot repopulate the new mailbox');
      assert.equal(await page.locator('.mail-item').count(), 0);

      await page.getByRole('button', { name: 'Refresh mailbox' }).click();
      request = await latestRequest(page, 'correspondence.mailbox.read');
      await respond(page, request, { recipientActorKey: 'npc:105', letters: [{ letterId: 'mail-detail-stale', claimedSignature: 'Second Envoy', receivedAt: '2026-11-10T12:36:56Z',
        bodyPreview: 'Second mailbox.', attachments: [], deliveryConfirmed: true }], limited: false, nextCursor: null });
      await page.locator('[data-letter-id="mail-detail-stale"]').click();
      const detail = await latestRequest(page, 'correspondence.detail.read');
      await recipient.selectOption('npc:104');
      await respond(page, detail, { letterId: 'mail-detail-stale', claimedSignature: 'Second Envoy', receivedAt: null, body: 'STALE_DETAIL_SENTINEL', attachments: [], deliveryConfirmed: true });
      assert.equal(await page.getByText('STALE_DETAIL_SENTINEL', { exact: true }).count(), 0, 'a stale detail reply cannot cross recipients');
      assert.equal(await page.locator('#letter-detail-secondary').isHidden(), true);

      await page.getByRole('button', { name: 'Refresh mailbox' }).click();
      request = await latestRequest(page, 'correspondence.mailbox.read');
      await respond(page, request, { recipientActorKey: 'npc:104', letters: [], limited: true, nextCursor: null });
      assert.match(await page.locator('#mailbox-list-secondary').innerText(), /limited result/i);
      assert.match(await page.locator('#mailbox-limited-secondary').innerText(), /no older-page cursor/i);
      assert.doesNotMatch(await page.locator('#mailbox-limited-secondary').innerText(), /load older to continue/i);
      await page.close();
    });

    await test('mailbox removes an empty first-page message when older pages contain deliveries', async () => {
      const page = await authenticatedPage(browser, 'mailbox-empty-page', 'H'.repeat(43), { access: { compose: false } });
      const recipient = await prepareMailbox(page);
      await recipient.selectOption('npc:104');
      await page.getByRole('button', { name: 'Refresh mailbox' }).click();
      let request = await latestRequest(page, 'correspondence.mailbox.read');
      await respond(page, request, { recipientActorKey: 'npc:104', letters: [], limited: false, nextCursor: 'cursor-empty-page-2' });
      assert.match(await page.locator('#mailbox-list-secondary').innerText(), /no delivered letters on this page/i);
      await page.getByRole('button', { name: 'Load older' }).click();
      request = await latestRequest(page, 'correspondence.mailbox.read');
      await respond(page, request, { recipientActorKey: 'npc:104', letters: [{ letterId: 'letter-after-empty-page', claimedSignature: 'Retired Envoy',
        receivedAt: '2026-11-10T12:34:56Z', bodyPreview: 'Older delivery.', attachments: [], deliveryConfirmed: true }], limited: false, nextCursor: null });
      assert.equal(await page.locator('[data-letter-id="letter-after-empty-page"]').count(), 1);
      assert.equal(await page.locator('#mailbox-list-secondary .empty-row').count(), 0, 'the earlier empty-page message is removed when a row arrives');
      await page.close();
    });

    await test('inspector can discover mailbox recipients without composition and removed recipients clear old data', async () => {
      const page = await authenticatedPage(browser, 'mailbox-discovery', 'F'.repeat(43), { access: { compose: false } });
      await page.getByRole('tab', { name: 'Sealed Fates' }).click();
      await page.getByRole('button', { name: 'Mailboxes' }).click();
      assert.equal(await page.locator('#mailbox-recipient-secondary').isDisabled(), true);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((item) => item.operation.startsWith('correspondence.')).length), 0,
        'opening Mailboxes does not scan the catalog, inventory, or inbox automatically');
      const refreshRecipients = page.getByRole('button', { name: 'Refresh recipients' });
      assert.equal(await refreshRecipients.count(), 1, 'Mailboxes exposes its own read-only recipient refresh');
      await refreshRecipients.click();
      let catalog = await latestRequest(page, 'correspondence.catalog.read');
      assert.deepEqual(catalog.payload, { limit: 100 });
      assert.equal(await latestRequest(page, 'correspondence.inventory.read'), null, 'Inspector discovery never reads player inventory');
      await respond(page, catalog, catalogPage([{ actorKey: 'npc:104', label: 'Retired Envoy', canWrite: false, canReceive: false, canSignAs: false }], { nextCursor: 'catalog-page-2' }));
      const moreRecipients = page.getByRole('button', { name: 'Load more recipients' });
      assert.equal(await moreRecipients.isDisabled(), false);
      await moreRecipients.click();
      catalog = await latestRequest(page, 'correspondence.catalog.read');
      assert.deepEqual(catalog.payload, { limit: 100, cursor: 'catalog-page-2' });
      await respond(page, catalog, catalogPage([{ actorKey: 'npc:105', label: 'Second Envoy', canWrite: false, canReceive: false, canSignAs: false }]));
      const recipient = page.getByLabel('Recipient mailbox');
      assert.equal(await recipient.isDisabled(), false);
      await recipient.selectOption('npc:104');
      await page.getByRole('button', { name: 'Refresh mailbox' }).click();
      const mailbox = await latestRequest(page, 'correspondence.mailbox.read');
      await respond(page, mailbox, { recipientActorKey: 'npc:104', letters: [{ letterId: 'mail-removed-recipient', claimedSignature: 'Retired Envoy',
        receivedAt: null, bodyPreview: 'Old recipient data.', attachments: [], deliveryConfirmed: true }], limited: false, nextCursor: null });
      await page.locator('[data-letter-id="mail-removed-recipient"]').click();
      const detail = await latestRequest(page, 'correspondence.detail.read');
      await respond(page, detail, { letterId: 'mail-removed-recipient', claimedSignature: 'Retired Envoy', receivedAt: null, body: 'Old detail.', attachments: [], deliveryConfirmed: true });
      await page.getByText('Old detail.', { exact: true }).waitFor({ timeout: 1000 });
      assert.notEqual(await page.locator('#mailbox-read-state-secondary').textContent(), '');
      await page.getByRole('button', { name: 'Refresh recipients' }).click();
      catalog = await latestRequest(page, 'correspondence.catalog.read');
      await respond(page, catalog, catalogPage([]));
      assert.equal(await recipient.inputValue(), '', 'a catalog refresh removed the selected actor');
      assert.equal(await page.locator('[data-letter-id="mail-removed-recipient"]').count(), 0);
      assert.equal(await page.locator('#letter-detail-secondary').isHidden(), true);
      assert.equal(await page.locator('#mailbox-read-state-secondary').textContent(), '', 'removed-recipient status is cleared');
      assert.equal(await latestRequest(page, 'correspondence.inventory.read'), null);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.some((item) => item.operation === 'correspondence.compose')), false);
      await page.close();
    });

    await test('rejects response correlation mismatches and oversized JSON', async () => {
      const page = await openPage(browser);
      const bootstrap = await initialize(page);
      await respond(page, bootstrap, { authenticated: true, authRequired: false, serverContext: 'scope', scopeToken: 'A'.repeat(43), capabilities: { pcv: true, mp: true, sas: true, correspondence: true, brainwash: true }, access: { pcv: true, inspector: true, compose: true, authorDetail: false, brainwash: true }, perspectives: { mp: { choices: [], limited: false }, sas: { choices: [], limited: false } } }, { requestId: newUuid() });
      const receive = await page.evaluate(() => typeof window.departmentReceive);
      assert.equal(receive, 'function');
      const before = await page.getByRole('tab', { name: 'Mind Poisoning' }).getAttribute('aria-disabled');
      await page.evaluate(() => window.departmentReceive('x'.repeat(70000)));
      assert.equal(await page.getByRole('tab', { name: 'Mind Poisoning' }).getAttribute('aria-disabled'), before, 'mismatched or oversized response mutated authorization state');
      assert.deepEqual(await page.evaluate(() => window.__networkAttempts), []);
      await page.close();
    });

    await test('generates distinct UUID correlation IDs without Web Crypto', async () => {
      const page = await openPage(browser);
      await page.evaluate(() => Object.defineProperty(window, 'crypto', { configurable: true, value: undefined }));
      assert.equal(await page.evaluate(() => window.crypto), undefined);
      const bootstrap = await initialize(page);
      assert.match(bootstrap.requestId, /^[0-9a-f-]{36}$/i);
      await respond(page, bootstrap, authenticatedData());
      await page.getByRole('button', { name: /refresh cast and status/i }).click();
      await page.waitForFunction(() => window.__bridgeRequests.some((request) => request.operation === 'pcv.roster.read'));
      const ids = await page.evaluate(() => window.__bridgeRequests.map((request) => request.requestId));
      assert.equal(new Set(ids).size, ids.length, 'counter-derived IDs stay unique within one native view');
      assert.ok(ids.every((id) => /^[0-9a-f-]{36}$/i.test(id)));
      await page.close();
    });

    await test('lowercase authorization revocation clears private rows and ignores raw server prose', async () => {
      const page = await authenticatedPage(browser);
      await page.getByRole('tab', { name: 'Mind Poisoning' }).click();
      await page.getByRole('tabpanel', { name: 'Mind Poisoning' }).getByLabel('Perspective').selectOption('actor:mp-owner');
      await page.getByRole('button', { name: /refresh relationship history/i }).click();
      let request = await latestRequest(page, 'mp.relationships.read');
      await respond(page, request, { perspectiveActorKey: 'actor:mp-owner', records: [{ id: 'private-1', owner: 'Countess Example', target: 'Captain Snide', at: 'today', proposedDelta: 1, appliedDelta: 1, historicalBefore: 0, historicalAfter: 1, currentValue: 1, currentAsOf: 'now', sourceKind: 'review', fixedReason: 'PRIVATE_ROW_SENTINEL', kind: 'relationship', confirmation: 'confirmed' }], limited: false, nextCursor: null });
      await page.getByText('PRIVATE_ROW_SENTINEL', { exact: true }).waitFor();
      await page.getByRole('button', { name: /refresh relationship history/i }).click();
      request = await latestRequest(page, 'mp.relationships.read');
      await respond(page, request, null, { ok: false, error: { code: 'unauthorized', message: 'RAW_PRIVATE_BACKEND_PROSE_SENTINEL' } });
      await page.locator('#mp-state').getByText(/authentication is required/i).waitFor();
      assert.equal(await page.getByText('PRIVATE_ROW_SENTINEL', { exact: true }).count(), 0);
      assert.equal(await page.locator('body').innerText().then((value) => value.includes('RAW_PRIVATE_BACKEND_PROSE_SENTINEL')), false);
      await page.close();
    });

    await test('drops a just-resolved read when a fresh view initializes before Promise consumers run', async () => {
      const page = await authenticatedPage(browser);
      await page.getByRole('tab', { name: 'Mind Poisoning' }).click();
      await page.getByRole('tabpanel', { name: 'Mind Poisoning' }).getByLabel('Perspective').selectOption('actor:mp-owner');
      await page.getByRole('button', { name: /refresh relationship history/i }).click();
      const request = await latestRequest(page, 'mp.relationships.read');
      const row = { id: 'stale-row', owner: 'Countess Example', target: 'Captain Snide', at: 'now', proposedDelta: 0, appliedDelta: 0, historicalBefore: 0, historicalAfter: 0, currentValue: 0, currentAsOf: 'now', sourceKind: 'review', fixedReason: 'STALE_PRIVATE_SENTINEL', kind: 'relationship', confirmation: 'confirmed' };
      const response = { version: 1, requestId: request.requestId, operation: request.operation, context: request.context, ok: true,
        data: { perspectiveActorKey: 'actor:mp-owner', records: [row], limited: false, nextCursor: null } };
      const nextToken = newUuid();
      await page.evaluate(({ response, viewToken }) => {
        window.departmentReceive(JSON.stringify(response));
        window.departmentInitialize(JSON.stringify({ version: 1, viewToken, nativeGeneration: '1', serverContext: null }));
      }, { response, viewToken: nextToken });
      await page.waitForFunction(() => window.__bridgeRequests.filter((item) => item.operation === 'bootstrap').length === 2);
      await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 0)));
      assert.equal(await page.locator('body').innerText().then((value) => value.includes('STALE_PRIVATE_SENTINEL')), false);
      await page.close();
    });

    await test('MP keeps zero deltas and historical values separate from current; S&S separates types', async () => {
      const page = await authenticatedPage(browser);
      await page.getByRole('tab', { name: 'Mind Poisoning' }).click();
      await page.getByRole('tabpanel', { name: 'Mind Poisoning' }).getByLabel('Perspective').selectOption('actor:mp-owner');
      const targetFilter = page.getByLabel(/Target filter/);
      assert.equal(await targetFilter.evaluate((node) => node.tagName), 'SELECT', 'users choose a label; no raw actor-key text field is exposed');
      assert.equal(await targetFilter.locator('option').filter({ hasText: 'Captain Snide' }).count(), 1);
      await targetFilter.selectOption('npc:captain');
      await page.getByRole('button', { name: /refresh relationship history/i }).click();
      const request = await latestRequest(page, 'mp.relationships.read');
      assert.equal(request.payload.perspectiveActorKey, 'actor:mp-owner');
      assert.equal(request.payload.targetActorKey, 'npc:captain', 'the visible target label should submit only its internal bounded key');
      const mpRecord = { id: 'record-1', owner: 'Countess Example', target: 'Captain Snide', at: 'day 4', proposedDelta: 0, appliedDelta: 0, historicalBefore: 0, historicalAfter: 0, currentValue: -2, currentAsOf: 'day 9', sourceKind: 'review', fixedReason: 'Zero change', kind: 'arrangement', confirmation: 'confirmed' };
      await respond(page, request, { perspectiveActorKey: 'actor:mp-owner', records: [mpRecord, { ...mpRecord, id: 'record-2', proposedDelta: null, appliedDelta: null, historicalBefore: 'Acquaintance', historicalAfter: 'Friend', currentValue: 'Friend', kind: 'relationship' }, { ...mpRecord, id: 'record-3', historicalBefore: 'none', historicalAfter: 'active', currentValue: null }, { ...mpRecord, id: 'record-4', historicalBefore: 'active', historicalAfter: 'ended', currentValue: 'ended' }, { ...mpRecord, id: 'record-5', historicalBefore: 'active', historicalAfter: 'reaffirmed', currentValue: 'reaffirmed' }, { ...mpRecord, id: 'record-6', historicalBefore: null, historicalAfter: 'none', currentValue: 'none' }], limited: false, nextCursor: null });
      await page.locator('#mp-rows tr').first().getByText('Zero change', { exact: true }).waitFor();
      const mpRows = await page.locator('#mp-rows').innerText();
      assert.equal(await page.locator('#mp-rows tr').count(), 6, 'zero-delta and typed arrangement rows stay in the bounded result');
      assert.match(mpRows, /0 \/ 0/);
      assert.ok(mpRows.includes('Acquaintance → Friend'));
      assert.ok(mpRows.includes('Unknown (not recorded) → none'), 'unknown must stay distinct from the explicit none state');
      assert.ok(mpRows.includes('active → ended'));
      assert.ok(mpRows.includes('active → reaffirmed'));
      await page.getByRole('tab', { name: 'Sworn & Scorned' }).click();
      await page.getByRole('tabpanel', { name: 'Sworn & Scorned' }).getByLabel('Perspective').selectOption('actor:sas-owner');
      await page.getByRole('button', { name: /refresh grievances and promises/i }).click();
      const sas = await latestRequest(page, 'sas.issues.read');
      await respond(page, sas, { perspectiveActorKey: 'actor:sas-owner', issues: [{ id: 'issue-1', kind: 'grievance', owner: 'Captain Snide', counterpart: 'Baron Wit', direction: 'owed by counterpart', matter: 'Insult at court', nature: 'public insult', status: 'open', settlement: 'unknown' }, { id: 'issue-2', kind: 'promise', owner: 'Captain Snide', counterpart: 'Baron Wit', direction: 'owed by owner', matter: 'Escort promised', nature: 'service', status: 'open', settlement: 'not settled' }], limited: false, nextCursor: null });
      await page.getByText('Insult at court', { exact: true }).waitFor();
      await page.getByText('Escort promised', { exact: true }).waitFor();
      assert.equal(await page.getByRole('heading', { name: 'Grievances', exact: true }).count(), 1);
      assert.equal(await page.getByRole('heading', { name: 'Promises', exact: true }).count(), 1);
      await page.close();
    });

    await test('Sealed Fates uses authorized writer/recipient and does not equate queued with delivered', async () => {
      const page = await authenticatedPage(browser);
      await page.getByRole('tab', { name: 'Sealed Fates' }).click();
      await page.getByRole('button', { name: /refresh catalog and inventory/i }).click();
      const catalog = await latestRequest(page, 'correspondence.catalog.read');
      const inventory = await latestRequest(page, 'correspondence.inventory.read');
      await respond(page, catalog, catalogPage([{ actorKey: 'npc:1', label: 'Writer', canWrite: true, canReceive: true, canSignAs: true }, { actorKey: 'npc:2', label: 'Recipient', canWrite: false, canReceive: true, canSignAs: false }]));
      await respond(page, inventory, { inventoryRevision: 'inventory-1', items: [{ itemKey: 'form:plain', label: 'Plain parchment', availableQuantity: 1 }], gold: { available: 10 } });
      await page.getByLabel('Writer').selectOption('npc:1');
      await page.getByLabel('Recipient', { exact: true }).selectOption('npc:2');
      await page.getByLabel('Letter body').fill('A short letter.');
      await page.getByRole('button', { name: /review letter/i }).click();
      await page.getByText(/Payer: Player/i).waitFor();
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const compose = await latestRequest(page, 'correspondence.compose');
      assert.equal(compose.payload.writerActorKey, 'npc:1');
      assert.equal(compose.payload.recipientActorKey, 'npc:2');
      assert.ok(compose.payload.operationId);
      await respond(page, compose, { operationId: compose.payload.operationId, state: 'queued', receipt: { id: 'receipt-1', state: 'queued' } });
      await page.locator('#letter-receipt').getByText(/queued/i).waitFor();
      assert.equal(await page.getByText(/delivered/i).count(), 0);
      await page.close();
    });

    await test('scheduler-owned and operator-closed compose uncertainty stays locked until a receipt confirms delivery', async () => {
      const page = await authenticatedPage(browser, 'scope-letter-scheduler-owned', 'T'.repeat(43));
      await prepareComposer(page, 'A private scheduler-owned letter.');
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const compose = await latestRequest(page, 'correspondence.compose');
      await respond(page, compose, { operationId: compose.payload.operationId, state: 'queued', companionSchedulerOwned: true });

      let recovery = await page.locator('#letter-recovery-status').innerText();
      assert.match(recovery, /queued/i);
      assert.match(recovery, /Sealed Fates handles this letter automatically.*Do not send it again/i);
      assert.equal(await page.locator('#letter-operation').inputValue(), compose.payload.operationId);
      assert.equal(await page.getByLabel('Letter body').isDisabled(), true);
      assert.equal(await page.locator('#letter-send').isDisabled(), true);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 1,
        'scheduler ownership never sends a second compose request');

      await page.getByRole('button', { name: /refresh saved status/i }).click();
      let reconcile = await latestRequest(page, 'correspondence.reconcile');
      assert.equal(reconcile.payload.operationId, compose.payload.operationId);
      await respond(page, reconcile, { operationId: compose.payload.operationId, state: 'unknown', operatorClosed: true });
      recovery = await page.locator('#letter-recovery-status').innerText();
      assert.match(recovery, /Sealed Fates handles this letter automatically.*Do not send it again/i, 'an omitted optional field preserves prior trusted metadata');
      assert.match(recovery, /closed without a delivery confirmation.*check whether it arrived/i);
      assert.doesNotMatch(recovery, /scheduler|operator/i, 'internal ownership details are not exposed');
      assert.doesNotMatch(await page.locator('#letter-operation option:checked').innerText(), /closed/i,
        'operator closure is metadata, not a replacement operation state');
      assert.equal(await page.getByLabel('Letter body').isDisabled(), true);
      assert.equal(await page.locator('#letter-send').isDisabled(), true);
      await saveScreenshot(page, letterRecoveryScreenshotPath);

      await page.getByRole('button', { name: /refresh saved status/i }).click();
      reconcile = await latestRequest(page, 'correspondence.reconcile');
      await respond(page, reconcile, {
        operationId: compose.payload.operationId, state: 'unknown', companionSchedulerOwned: false, operatorClosed: 'closed',
      });
      recovery = await page.locator('#letter-recovery-status').innerText();
      assert.match(recovery, /Sealed Fates handles this letter automatically.*Do not send it again/i, 'invalid optional metadata cannot erase earlier valid metadata');
      assert.match(recovery, /closed without a delivery confirmation.*check whether it arrived/i);
      assert.equal(await page.locator('#letter-operation').inputValue(), compose.payload.operationId);
      assert.equal(await page.getByLabel('Letter body').isDisabled(), true);
      assert.equal(await page.locator('#letter-send').isDisabled(), true);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 1,
        'unknown and malformed results never trigger a retry');

      await page.getByRole('button', { name: /refresh saved status/i }).click();
      reconcile = await latestRequest(page, 'correspondence.reconcile');
      await respond(page, reconcile, { operationId: compose.payload.operationId, state: 'delivered', receipt: { deliveryConfirmed: true, receivedAt: 'day 20' } });
      assert.match(await page.locator('#letter-receipt').innerText(), /delivery receipt confirmed.*received day 20/i);
      assert.equal(await page.locator('#letter-reconcile').isHidden(), true, 'a valid late receipt resolves the original operation');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 1);

      await prepareComposer(page, 'A separate operation without scheduler ownership.');
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const nextCompose = await latestRequest(page, 'correspondence.compose');
      await respond(page, nextCompose, { operationId: nextCompose.payload.operationId, state: 'queued' });
      recovery = await page.locator('#letter-recovery-status').innerText();
      assert.doesNotMatch(recovery, /Sealed Fates handles this letter automatically|closed without a delivery confirmation/i, 'metadata does not carry into a new operation');
      await page.getByRole('button', { name: /refresh saved status/i }).click();
      reconcile = await latestRequest(page, 'correspondence.reconcile');
      await respond(page, reconcile, {
        operationId: compose.payload.operationId, state: 'unknown', companionSchedulerOwned: true, operatorClosed: true,
      });
      recovery = await page.locator('#letter-recovery-status').innerText();
      assert.doesNotMatch(recovery, /Sealed Fates handles this letter automatically|closed without a delivery confirmation/i, 'a stale result cannot attach metadata to another operation');
      assert.equal(await page.locator('#letter-operation').inputValue(), nextCompose.payload.operationId);
      assert.equal(await page.getByLabel('Letter body').isDisabled(), true);
      assert.equal(await page.locator('#letter-send').isDisabled(), true);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 2,
        'a stale result never replays either payload');
      await page.close();
    });

    await test('letter resume is an explicit retry of the existing operation', async () => {
      const page = await authenticatedPage(browser, 'scope-letter-resume-explicit', 'R'.repeat(43));
      await prepareComposer(page, 'A queued letter stays the same letter.');
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const compose = await latestRequest(page, 'correspondence.compose');
      const operationId = compose.payload.operationId;
      await respond(page, compose, {
        operationId, state: 'queued', canResume: true, queuedReason: 'executor_unavailable',
      });

      const resume = page.locator('#letter-resume');
      assert.equal(await resume.count(), 1, 'eligible queued letters expose a distinct Resume delivery action');
      assert.equal(await resume.isVisible(), true);
      assert.ok((await page.locator('#letter-recovery-status').innerText()).includes(executorUnavailableGuidance),
        'Resume shows the current fresh-game-activity guidance for the same saved letter');
      assert.equal(await page.getByLabel('Letter body').isDisabled(), true);
      assert.equal(await page.locator('#letter-send').isDisabled(), true, 'Resume never unlocks Send');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.resume').length), 0,
        'eligibility never starts a retry by itself');
      await resume.click();
      const firstResume = await latestRequest(page, 'correspondence.resume');
      assert.equal(firstResume.operation, 'correspondence.resume');
      assert.deepEqual(Object.keys(firstResume.payload).sort(), ['attemptId', 'operationId']);
      assert.equal(firstResume.payload.operationId, operationId);
      assert.match(firstResume.payload.attemptId, /^[0-9a-f-]{36}$/i);
      assert.notEqual(firstResume.payload.attemptId, operationId, 'each explicit retry has a separate attempt ID');
      assert.equal(await resume.isDisabled(), true, 'the action is disabled while its request is in flight');
      await resume.evaluate((button) => button.click());
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.resume').length), 1,
        'a second click cannot dispatch while the first attempt is in flight');
      await page.evaluate(() => document.getElementById('letter-send').click());
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 1,
        'the locked Send button cannot create a second letter');

      await respond(page, firstResume, {
        operationId, state: 'queued', canResume: true, queuedReason: 'not_dispatched',
      });
      await resume.waitFor({ state: 'visible' });
      await resume.click();
      const secondResume = await latestRequest(page, 'correspondence.resume');
      assert.equal(secondResume.payload.operationId, operationId, 'a later explicit click still targets the original letter');
      assert.notEqual(secondResume.payload.attemptId, firstResume.payload.attemptId, 'a later explicit click gets a fresh attempt ID');
      await respond(page, secondResume, { operationId, state: 'unknown', canResume: false, queuedReason: null });
      await resume.waitFor({ state: 'hidden' });
      assert.equal(await page.getByLabel('Letter body').isDisabled(), true);
      assert.equal(await page.locator('#letter-send').isDisabled(), true);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 1);
      await page.close();
    });

    await test('letter recovery actions stay blocked while another compose response is pending', async () => {
      const page = await authenticatedPage(browser, 'scope-letter-compose-pending-recovery', 'Z'.repeat(43));
      await prepareComposer(page, 'The first letter is queued and eligible for Resume.');
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const firstCompose = await latestRequest(page, 'correspondence.compose');
      const operationId = firstCompose.payload.operationId;
      await respond(page, firstCompose, { operationId, state: 'queued', canResume: true, queuedReason: 'executor_unavailable' });

      await page.getByRole('button', { name: /new letter/i }).click();
      await page.getByLabel('Writer').selectOption('npc:1');
      await page.getByLabel('Recipient', { exact: true }).selectOption('npc:2');
      await page.getByLabel('Letter body').fill('A different compose stays pending.');
      await page.getByRole('button', { name: /review letter/i }).click();
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const pendingCompose = await latestRequest(page, 'correspondence.compose');
      assert.notEqual(pendingCompose.payload.operationId, operationId);

      const reconcile = page.locator('#letter-reconcile');
      const resume = page.locator('#letter-resume');
      const disabledBeforeDispatch = {
        reconcile: await reconcile.isDisabled(),
        resume: await resume.isDisabled(),
      };
      const forceClick = async (button) => button.evaluate((node) => node.dispatchEvent(new MouseEvent('click', { bubbles: true })));
      await forceClick(resume);
      await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 0)));
      const resumeRequest = await latestRequest(page, 'correspondence.resume');
      const resumeCount = await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.resume').length);
      if (resumeRequest) {
        await respond(page, resumeRequest, { operationId, state: 'queued', canResume: true, queuedReason: 'executor_unavailable' });
        await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 0)));
      }

      await forceClick(reconcile);
      await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 0)));
      const reconcileCount = await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.reconcile').length);
      assert.deepEqual(disabledBeforeDispatch, { reconcile: true, resume: true }, 'both controls are disabled during a separate pending compose');
      assert.equal(resumeCount, 0, 'a synthetic click cannot enter the Resume handler while compose is pending');
      assert.equal(reconcileCount, 0, 'a synthetic click cannot enter the Reconcile handler while compose is pending');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 2,
        'the delayed compose remains the only new write');
      await page.close();
    });

    await test('letter resume requires authoritative status and clears legacy, malformed, mismatched, and failed results', async () => {
      const page = await authenticatedPage(browser, 'scope-letter-resume-authority', 'S'.repeat(43));
      await prepareComposer(page, 'A letter needs an authoritative status refresh.');
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const compose = await latestRequest(page, 'correspondence.compose');
      const operationId = compose.payload.operationId;
      await respond(page, compose, { operationId, state: 'queued' });
      const resume = page.locator('#letter-resume');
      assert.equal(await resume.isHidden(), true, 'legacy servers that omit resume metadata never expose Resume');

      const reconcile = async (data, overrides = {}) => {
        await page.getByRole('button', { name: /refresh saved status/i }).click();
        const request = await latestRequest(page, 'correspondence.reconcile');
        assert.deepEqual(request.payload, { operationId }, 'status refresh sends only the original operation ID');
        if (overrides.ok === false) await respond(page, request, null, { ok: false, error: overrides.error });
        else await respond(page, request, data, overrides);
        return request;
      };

      await reconcile({ operationId, state: 'queued', canResume: true, queuedReason: 'not_dispatched' });
      await resume.waitFor({ state: 'visible' });
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.resume').length), 0,
        'reconcile is read-only even when it reports that a guarded retry is eligible');

      await reconcile({ operationId, state: 'queued' });
      await resume.waitFor({ state: 'hidden' });
      assert.equal(await page.locator('#letter-operation').inputValue(), operationId, 'legacy status preserves the original unresolved ID');

      await reconcile({ operationId, state: 'queued', canResume: 'true', queuedReason: 'not_dispatched' });
      await resume.waitFor({ state: 'hidden' });
      await reconcile({ operationId, state: 'queued', canResume: true, queuedReason: 'private_exception' });
      await resume.waitFor({ state: 'hidden' });
      for (const queuedReason of [['executor_unavailable'], { code: 'executor_unavailable' }, 7]) {
        await reconcile({ operationId, state: 'queued', canResume: false, queuedReason });
        await resume.waitFor({ state: 'hidden' });
      }
      await reconcile({ operationId, state: 'queued', canResume: true });
      await resume.waitFor({ state: 'hidden' });
      await reconcile({ operationId, state: 'queued', canResume: true, queuedReason: null });
      await resume.waitFor({ state: 'hidden' });
      await reconcile({ operationId: newUuid(), state: 'queued', canResume: true, queuedReason: 'not_dispatched' });
      await resume.waitFor({ state: 'hidden' });

      await reconcile({ operationId, state: 'queued', canResume: true, queuedReason: 'not_dispatched' });
      await resume.waitFor({ state: 'visible' });
      await reconcile(null, { ok: false, error: { code: 'unavailable', message: 'Private server detail.' } });
      await resume.waitFor({ state: 'hidden' });
      assert.equal(await page.locator('#letter-operation').inputValue(), operationId);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.resume').length), 0);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 1);
      await page.close();
    });

    await test('letter resume shows fixed queued reasons and only offers an owner-eligible retry', async () => {
      const cases = [
        { code: 'executor_unavailable', copy: /CHIM delivery is waiting for fresh game activity/i, canResume: true },
        { code: 'renderer_unavailable', copy: /cannot prepare this letter for delivery/i },
        { code: 'identity_changed', copy: /character no longer matches the one for this letter/i },
        { code: 'mapping_unavailable', copy: /cannot confirm which character this letter is addressed to/i },
        { code: 'companion_owned', copy: /Sealed Fates handles this letter automatically/i },
        { code: 'operator_closed', copy: /closed without a delivery confirmation/i },
        { code: 'interaction_unavailable', copy: /cannot reach the intended character right now/i },
        { code: 'integrity_unavailable', copy: /could not verify the saved letter/i },
        { code: 'not_dispatched', copy: /has not started delivery for this letter/i, canResume: true },
        { code: 'operation_unavailable', copy: /cannot confirm a delivery path for this letter/i },
      ];
      const page = await authenticatedPage(browser, 'scope-letter-resume-reasons', 'U'.repeat(43));
      await prepareComposer(page, 'Readable reasons never create a retry.');
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const compose = await latestRequest(page, 'correspondence.compose');
      const operationId = compose.payload.operationId;
      const resume = page.locator('#letter-resume');

      for (const [index, item] of cases.entries()) {
        let request = compose;
        if (index > 0) {
          await page.getByRole('button', { name: /refresh saved status/i }).click();
          request = await latestRequest(page, 'correspondence.reconcile');
        }
        await respond(page, request, {
          operationId, state: 'queued', canResume: item.canResume || false, queuedReason: item.code,
          companionSchedulerOwned: item.code === 'companion_owned', operatorClosed: item.code === 'operator_closed',
        });
        const recoveryStatus = page.locator('#letter-recovery-status');
        await recoveryStatus.getByText(item.copy).waitFor();
        const statusText = await recoveryStatus.innerText();
        if (item.code === 'executor_unavailable') {
          assert.ok(statusText.includes(executorUnavailableGuidance), 'compose shows the full version-specific, non-resending guidance');
          await page.getByRole('button', { name: /refresh saved status/i }).click();
          const executorReconcile = await latestRequest(page, 'correspondence.reconcile');
          await respond(page, executorReconcile, { operationId, state: 'queued', canResume: true, queuedReason: 'executor_unavailable' });
          assert.ok((await recoveryStatus.innerText()).includes(executorUnavailableGuidance), 'reconcile shows the same guidance without auto-resuming');
        }
        assert.doesNotMatch(statusText, /executor_unavailable|renderer_unavailable|identity_changed|mapping_unavailable|companion_owned|operator_closed|interaction_unavailable|integrity_unavailable|not_dispatched|operation_unavailable/i,
          'fixed codes are never shown to players');
        assert.equal(await resume.isVisible(), item.canResume === true, item.code + ' eligibility is controlled by the server and ownership guards');
        assert.equal(await page.locator('#letter-send').isDisabled(), true);
        assert.equal(await page.getByLabel('Letter body').isDisabled(), true);
      }
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.resume').length), 0,
        'reason refreshes do not mutate delivery state');
      await page.close();
    });

    await test('letter resume is unavailable for uncertain, dispatched, owned, closed, and terminal states', async () => {
      const cases = [
        { name: 'unknown', result: { state: 'unknown', canResume: true, queuedReason: 'not_dispatched' } },
        { name: 'partial', result: { state: 'partial', canResume: true, queuedReason: 'not_dispatched' } },
        { name: 'dispatched', result: { state: 'dispatched', canResume: true, queuedReason: 'not_dispatched' } },
        { name: 'companion-owned', result: { state: 'queued', canResume: false, queuedReason: 'companion_owned', companionSchedulerOwned: true } },
        { name: 'operator-closed', result: { state: 'queued', canResume: false, queuedReason: 'operator_closed', operatorClosed: true } },
        { name: 'identity-changed', result: { state: 'queued', canResume: true, queuedReason: 'identity_changed' } },
        { name: 'integrity-unavailable', result: { state: 'queued', canResume: true, queuedReason: 'integrity_unavailable' } },
        { name: 'delivered', result: { state: 'delivered', receipt: { deliveryConfirmed: true } } },
        { name: 'rejected', result: { state: 'rejected' } },
      ];
      for (const [index, item] of cases.entries()) {
        const page = await authenticatedPage(browser, 'scope-letter-resume-guard-' + index, String.fromCharCode(65 + index).repeat(43));
        await prepareComposer(page, 'Guard case ' + item.name + '.');
        await page.getByRole('button', { name: /send sealed letter/i }).click();
        const compose = await latestRequest(page, 'correspondence.compose');
        await respond(page, compose, { operationId: compose.payload.operationId, ...item.result });
        assert.equal(await page.locator('#letter-resume').isHidden(), true, item.name + ' must not expose Resume delivery');
        assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.resume').length), 0);
        await page.close();
      }
    });

    await test('letter resume eligibility clears across a view context change until a fresh reconcile', async () => {
      const serverContext = 'scope-letter-resume-context';
      const scopeToken = 'V'.repeat(43);
      const page = await authenticatedPage(browser, serverContext, scopeToken);
      await prepareComposer(page, 'Reopen requires fresh status.');
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const compose = await latestRequest(page, 'correspondence.compose');
      const operationId = compose.payload.operationId;
      await respond(page, compose, { operationId, state: 'queued', canResume: true, queuedReason: 'not_dispatched' });
      assert.equal(await page.locator('#letter-resume').isVisible(), true);

      await page.locator('#letter-resume').click();
      const oldResume = await latestRequest(page, 'correspondence.resume');
      await page.getByRole('button', { name: 'Close' }).click();
      const reopened = await initialize(page, newUuid(), '2');
      await respond(page, reopened, authenticatedData(serverContext, scopeToken));
      await page.waitForFunction(() => window.__bridgeRequests.some((request) => request.operation === 'correspondence.pending.read'));
      const pending = await latestRequest(page, 'correspondence.pending.read');
      assert.deepEqual(pending.payload, {});
      await respond(page, pending, { operations: [{
        operationId, recipientLabel: 'Recipient', state: 'queued', hasTransfer: false,
        canResume: false, queuedReason: 'not_dispatched', operatorClosed: false,
      }], limited: false, nextCursor: null });
      assert.equal(await page.locator('#letter-resume').isHidden(), true, 'view reinitialization clears old resume eligibility');
      assert.equal(await respond(page, oldResume, { operationId, state: 'queued', canResume: true, queuedReason: 'not_dispatched' }), false,
        'a reply from the old view cannot restore eligibility');

      await page.getByRole('button', { name: /refresh saved status/i }).click();
      const reconcile = await latestRequest(page, 'correspondence.reconcile');
      await respond(page, reconcile, { operationId, state: 'queued', canResume: true, queuedReason: 'not_dispatched' });
      assert.equal(await page.locator('#letter-resume').isVisible(), true, 'only fresh status can requalify the retained operation');
      await page.close();
    });

    await test('letter resume restores the original queued transfer after a fresh UI restart', async () => {
      const operationId = newUuid();
      const page = await authenticatedPage(browser, 'scope-letter-resume-restart', 'Y'.repeat(43), {
        pendingReadData: {
          operations: [{
            operationId, recipientLabel: 'Restart recipient', state: 'queued', hasTransfer: true,
            canResume: true, queuedReason: 'executor_unavailable', operatorClosed: false,
          }],
          limited: false,
          nextCursor: null,
        },
      });
      const pendingRead = await latestRequest(page, 'correspondence.pending.read');
      assert.deepEqual(pendingRead.payload, {}, 'discovery is an empty read on the current scope');
      await page.getByRole('tab', { name: 'Sealed Fates' }).click();
      assert.deepEqual(await page.locator('#letter-operation option').evaluateAll((options) => options.map((option) => option.value).filter(Boolean)), [operationId]);
      assert.equal(await page.locator('#letter-operation').inputValue(), operationId, 'the discovered original ID is selected');
      assert.match(await page.locator('#letter-operation option:checked').innerText(), /Restart recipient.*queued/i);
      assert.ok((await page.locator('#letter-recovery-status').innerText()).includes(executorUnavailableGuidance),
        'a cold recovered pending operation shows the same explicit dev.31 and earlier-version guidance');
      assert.match(await page.locator('#letter-recovery-status').innerText(), /Resume uses the saved letter and its original attachments; the current draft is not used\./);
      assert.equal(await page.getByLabel('Letter body').inputValue(), '', 'restart discovery restores no private body text');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.some((request) => request.operation === 'correspondence.compose')), false);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.some((request) => request.operation === 'correspondence.resume')), false,
        'discovery never resumes a letter by itself');
      const resume = page.locator('#letter-resume');
      assert.equal(await resume.isVisible(), true);
      await saveScreenshot(page, letterResumeScreenshotPath);

      await resume.click();
      const request = await latestRequest(page, 'correspondence.resume');
      assert.deepEqual(Object.keys(request.payload).sort(), ['attemptId', 'operationId']);
      assert.equal(request.payload.operationId, operationId, 'restart recovery resumes the exact discovered letter');
      assert.notEqual(request.payload.attemptId, operationId);
      await respond(page, request, { operationId, state: 'queued', canResume: false, queuedReason: 'executor_unavailable' });
      assert.equal(await resume.isHidden(), true);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((item) => item.operation === 'correspondence.compose').length), 0);
      await page.close();
    });

    await test('letter resume leaves text-only Send available during pending discovery and keeps the new operation', async () => {
      const page = await authenticatedPage(browser, 'scope-letter-resume-read-race', 'Z'.repeat(43), { skipPendingReadReply: true });
      const initialRead = await latestRequest(page, 'correspondence.pending.read');
      assert.ok(initialRead, 'bootstrap starts the read-only discovery request');
      await prepareComposer(page, 'A text-only letter while waiting letters are being checked.');
      assert.equal(await page.locator('#letter-send').isDisabled(), false, 'only new transfer sends wait for discovery');

      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const compose = await latestRequest(page, 'correspondence.compose');
      assert.equal(compose.payload.attachments.length, 0);
      assert.equal(compose.payload.goldAmount, 0);
      await respond(page, compose, { operationId: compose.payload.operationId, state: 'queued' });
      assert.deepEqual(await page.locator('#letter-operation option').evaluateAll((options) => options.map((option) => option.value).filter(Boolean)),
        [compose.payload.operationId], 'the local operation is visible before the older pending snapshot returns');

      await respond(page, initialRead, { operations: [], limited: false, nextCursor: null });
      assert.deepEqual(await page.locator('#letter-operation option').evaluateAll((options) => options.map((option) => option.value).filter(Boolean)),
        [compose.payload.operationId], 'a read started before compose cannot erase the new text-only operation');
      assert.equal(await page.locator('#letter-operation').inputValue(), compose.payload.operationId,
        'the current operation remains selected after discovery completes');
      await page.close();
    });

    await test('letter resume imports all 25 unresolved operations without truncation', async () => {
      const states = ['stored', 'queued', 'dispatched', 'unknown', 'partial'];
      const operations = Array.from({ length: 25 }, (_, index) => {
        const state = states[index % states.length];
        return {
          operationId: newUuid(), recipientLabel: 'Waiting recipient ' + (index + 1), state,
          hasTransfer: index === 0, canResume: false, queuedReason: state === 'queued' ? 'not_dispatched' : null,
          operatorClosed: false,
        };
      });
      const page = await authenticatedPage(browser, 'scope-letter-resume-25', 'Z'.repeat(43), {
        pendingReadData: { operations, limited: false, nextCursor: null },
      });
      await page.getByRole('tab', { name: 'Sealed Fates' }).click();
      const ids = await page.locator('#letter-operation option').evaluateAll((options) => options.map((option) => option.value).filter(Boolean));
      assert.deepEqual(ids, operations.map((operation) => operation.operationId));
      assert.equal(await page.locator('#letter-operation').inputValue(), operations[0].operationId);
      assert.match(await page.locator('#letter-operation option:first-child').innerText(), /Waiting recipient 1.*stored/i);
      await prepareComposer(page, 'The three-operation cap cannot hide discovered waiting letters.');
      assert.equal(await page.locator('#letter-operation option').count(), 25);
      assert.equal(await page.locator('#letter-send').isDisabled(), true, 'the existing three-operation limit can still block new letters');
      await page.close();
    });

    await test('letter resume manually completes more than 26 empty candidate pages before enabling transfers', async () => {
      const pageCount = 27;
      const firstCursor = 'resolved-page-1';
      const page = await authenticatedPage(browser, 'scope-letter-resume-many-pages', 'b'.repeat(43), {
        pendingReadData: { operations: [], limited: false, nextCursor: firstCursor },
      });
      const firstRead = await latestRequest(page, 'correspondence.pending.read');
      assert.deepEqual(firstRead.payload, {});
      await prepareComposer(page, 'A paid letter waits for the whole current-scope scan.', {
        inventory: { inventoryRevision: 'many-pages-1', items: [], gold: { available: 10 } },
      });
      await page.locator('#gold-amount').fill('1');
      await page.getByRole('button', { name: /review letter/i }).click();
      assert.equal(await page.locator('#letter-send').isDisabled(), true, 'the first empty page does not prove the scan is complete');
      await saveScreenshot(page, letterResumePaginationScreenshotPath);

      let cursor = firstCursor;
      for (let pageIndex = 1; pageIndex < pageCount; pageIndex += 1) {
        const readCount = pageIndex;
        await page.getByRole('button', { name: /continue checking waiting letters/i }).click({ timeout: 1000 });
        await waitForOperationCount(page, 'correspondence.pending.read', readCount + 1);
        assert.equal(await page.locator('#letter-pending-continue').isDisabled(), true, 'the in-flight page disables another Continue action');
        assert.equal(await page.locator('#letter-pending-refresh').isDisabled(), true, 'the in-flight page disables a competing Refresh');
        const request = await latestRequest(page, 'correspondence.pending.read');
        assert.deepEqual(request.payload, { cursor }, 'page ' + (pageIndex + 1) + ' uses the exact opaque cursor from its predecessor');
        const nextCursor = pageIndex + 1 < pageCount ? 'resolved-page-' + (pageIndex + 1) : null;
        await respond(page, request, { operations: [], limited: false, nextCursor });
        if (nextCursor) {
          assert.equal(await page.locator('#letter-send').isDisabled(), true, 'intermediate empty pages keep transfers locked');
          assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((item) => item.operation === 'correspondence.pending.read').length), readCount + 1,
            'the UI never auto-fetches another page');
        }
        cursor = nextCursor;
      }
      assert.equal(await page.locator('#letter-send').isDisabled(), false, 'only the clean terminal page unlocks transfers');
      assert.equal(await page.locator('#letter-pending-continue').isHidden(), true);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((item) => item.operation === 'correspondence.pending.read').length), pageCount);
      await page.close();
    });

    await test('letter resume refresh restarts from the first page and retains known operations while scanning', async () => {
      const operationId = newUuid();
      const page = await authenticatedPage(browser, 'scope-letter-resume-refresh-pages', 'i'.repeat(43), {
        pendingReadData: { operations: [{
          operationId, recipientLabel: 'Known recipient', state: 'queued', hasTransfer: false,
          canResume: true, queuedReason: 'not_dispatched', operatorClosed: false,
        }], limited: false, nextCursor: 'old-scan-cursor' },
      });
      await page.getByRole('tab', { name: 'Sealed Fates' }).click();
      assert.equal(await page.locator('#letter-operation').inputValue(), operationId);

      await page.getByRole('button', { name: /refresh waiting letters/i }).click();
      await waitForOperationCount(page, 'correspondence.pending.read', 2);
      const restarted = await latestRequest(page, 'correspondence.pending.read');
      assert.deepEqual(restarted.payload, {}, 'Refresh starts at the first page instead of reusing the old cursor');
      assert.deepEqual(await page.locator('#letter-operation option').evaluateAll((options) => options.map((option) => option.value).filter(Boolean)),
        [operationId], 'known rows remain visible while the replacement scan is in flight');

      await respond(page, restarted, { operations: [], limited: false, nextCursor: 'replacement-page-2' });
      assert.deepEqual(await page.locator('#letter-operation option').evaluateAll((options) => options.map((option) => option.value).filter(Boolean)),
        [operationId], 'an empty intermediate page does not drop rows discovered by the previous scan');
      await page.getByRole('button', { name: /refresh waiting letters/i }).click();
      await waitForOperationCount(page, 'correspondence.pending.read', 3);
      const secondRestart = await latestRequest(page, 'correspondence.pending.read');
      assert.deepEqual(secondRestart.payload, {}, 'a second Refresh also starts a new scan');
      await respond(page, secondRestart, { operations: [{
        operationId, recipientLabel: 'Known recipient', state: 'queued', hasTransfer: false,
        canResume: true, queuedReason: 'not_dispatched', operatorClosed: false,
      }], limited: false, nextCursor: null });
      assert.deepEqual(await page.locator('#letter-operation option').evaluateAll((options) => options.map((option) => option.value).filter(Boolean)), [operationId]);
      assert.equal(await page.locator('#letter-pending-continue').isHidden(), true, 'only a complete terminal scan hides Continue');
      await page.close();
    });

    await test('letter resume finds an unknown transfer on candidate page 20 and keeps the transfer lock', async () => {
      const oldOperationId = newUuid();
      let cursor = 'candidate-page-2';
      const page = await authenticatedPage(browser, 'scope-letter-resume-old-candidate', 'c'.repeat(43), {
        pendingReadData: { operations: [], limited: false, nextCursor: cursor },
      });
      await prepareComposer(page, 'An older transfer must remain protected.', {
        inventory: { inventoryRevision: 'old-candidate-1', items: [], gold: { available: 10 } },
      });
      await page.locator('#gold-amount').fill('1');
      await page.getByRole('button', { name: /review letter/i }).click();
      for (let pageNumber = 2; pageNumber <= 20; pageNumber += 1) {
        const readCount = pageNumber - 1;
        await page.getByRole('button', { name: /continue checking waiting letters/i }).click({ timeout: 1000 });
        await waitForOperationCount(page, 'correspondence.pending.read', readCount + 1);
        const request = await latestRequest(page, 'correspondence.pending.read');
        assert.deepEqual(request.payload, { cursor });
        const isLast = pageNumber === 20;
        const nextCursor = isLast ? null : 'candidate-page-' + (pageNumber + 1);
        const operations = isLast ? [{
          operationId: oldOperationId, recipientLabel: 'Older recipient', state: 'unknown', hasTransfer: true,
          canResume: false, queuedReason: null, operatorClosed: false,
        }] : [];
        await respond(page, request, { operations, limited: false, nextCursor });
        cursor = nextCursor;
      }
      const ids = await page.locator('#letter-operation option').evaluateAll((options) => options.map((option) => option.value).filter(Boolean));
      assert.deepEqual(ids, [oldOperationId], 'the 500th candidate page contributes its unresolved operation');
      assert.equal(await page.locator('#letter-operation').inputValue(), oldOperationId);
      assert.equal(await page.locator('#letter-send').isDisabled(), true, 'the old hasTransfer flag blocks a duplicate payment after the scan completes');
      assert.match(await page.locator('#letter-recovery-status').innerText(), /transfer-bearing operation remains unresolved/i);
      assert.equal(await page.locator('#letter-resume').isHidden(), true, 'an unknown old operation cannot be resumed');
      await page.close();
    });

    await test('letter resume keeps the selected guarded action available during a page read and rejects stale results', async () => {
      const operationId = newUuid();
      const page = await authenticatedPage(browser, 'scope-letter-resume-during-pages', 'd'.repeat(43), {
        pendingReadData: { operations: [{
          operationId, recipientLabel: 'Selected recipient', state: 'queued', hasTransfer: false,
          canResume: true, queuedReason: 'not_dispatched', operatorClosed: false,
        }], limited: false, nextCursor: 'selected-page-next' },
      });
      const firstPage = await latestRequest(page, 'correspondence.pending.read');
      await page.getByRole('tab', { name: 'Sealed Fates' }).click();
      assert.equal(await page.locator('#letter-resume').isVisible(), true);
      assert.equal(await page.locator('#letter-resume').isDisabled(), false, 'queued Resume stays usable while more pages remain');
      assert.equal(await page.locator('#letter-reconcile').isDisabled(), false, 'read-only reconcile stays usable while more pages remain');

      await page.getByRole('button', { name: /continue checking waiting letters/i }).click({ timeout: 1000 });
      await waitForOperationCount(page, 'correspondence.pending.read', 2);
      const nextPage = await latestRequest(page, 'correspondence.pending.read');
      assert.deepEqual(nextPage.payload, { cursor: 'selected-page-next' });
      assert.equal(await page.locator('#letter-resume').isDisabled(), false, 'Resume remains enabled while the next bridge read is in flight');
      assert.equal(await page.locator('#letter-reconcile').isDisabled(), false, 'reconcile remains enabled while the next bridge read is in flight');

      await page.locator('#letter-resume').click();
      const resume = await latestRequest(page, 'correspondence.resume');
      assert.equal(resume.payload.operationId, operationId);
      await respond(page, resume, { operationId, state: 'unknown' });
      await respond(page, nextPage, { operations: [{
        operationId, recipientLabel: 'Selected recipient', state: 'queued', hasTransfer: false,
        canResume: true, queuedReason: 'not_dispatched', operatorClosed: false,
      }], limited: false, nextCursor: 'stale-next' });
      assert.equal(await page.locator('#letter-resume').isHidden(), true, 'an older page reply cannot restore permission after the explicit attempt');
      assert.equal(await page.locator('#letter-pending-continue').isHidden(), true, 'the invalidated snapshot cursor cannot be reused');
      assert.match(await page.locator('#letter-pending-status').innerText(), /refresh waiting letters/i);
      await page.close();
    });

    await test('letter resume ignores an older cursor response after a native context change', async () => {
      const operationId = newUuid();
      const serverContext = 'scope-letter-resume-cursor-context';
      const scopeToken = 'j'.repeat(43);
      const page = await authenticatedPage(browser, serverContext, scopeToken, {
        pendingReadData: { operations: [{
          operationId, recipientLabel: 'Old context recipient', state: 'queued', hasTransfer: true,
          canResume: true, queuedReason: 'not_dispatched', operatorClosed: false,
        }], limited: false, nextCursor: 'old-context-cursor' },
      });
      await page.getByRole('tab', { name: 'Sealed Fates' }).click();
      assert.equal(await page.locator('#letter-resume').isVisible(), true);
      await page.getByRole('button', { name: /continue checking waiting letters/i }).click({ timeout: 1000 });
      await waitForOperationCount(page, 'correspondence.pending.read', 2);
      const stalePage = await latestRequest(page, 'correspondence.pending.read');
      assert.deepEqual(stalePage.payload, { cursor: 'old-context-cursor' });

      await page.getByRole('button', { name: 'Close' }).click();
      const bootstrap = await initialize(page, newUuid(), '2');
      await respond(page, bootstrap, authenticatedData(serverContext, scopeToken));
      await waitForOperationCount(page, 'correspondence.pending.read', 3);
      const currentPage = await latestRequest(page, 'correspondence.pending.read');
      assert.deepEqual(currentPage.payload, {}, 'the new view starts a fresh current-context scan');
      assert.equal(await page.locator('#letter-resume').isHidden(), true, 'context initialization clears old resume eligibility');

      assert.equal(await respond(page, stalePage, { operations: [{
        operationId, recipientLabel: 'Old context recipient', state: 'queued', hasTransfer: true,
        canResume: true, queuedReason: 'not_dispatched', operatorClosed: false,
      }], limited: false, nextCursor: null }), false, 'the old cursor response is rejected by the native context fence');
      assert.equal(await page.locator('#letter-resume').isHidden(), true, 'an old page cannot unlock Resume in the new view');
      assert.deepEqual(await page.locator('#letter-operation option').evaluateAll((options) => options.map((option) => option.value).filter(Boolean)),
        [operationId], 'the retained unresolved row is not erased by the stale reply');
      await respond(page, currentPage, { operations: [{
        operationId, recipientLabel: 'Current recipient', state: 'queued', hasTransfer: true,
        canResume: false, queuedReason: 'not_dispatched', operatorClosed: false,
      }], limited: false, nextCursor: null });
      assert.equal(await page.locator('#letter-resume').isHidden(), true, 'only current-context metadata can qualify the row');
      await page.close();
    });

    await test('letter resume fails closed for legacy, tampered, repeated, and stale cursors', async () => {
      const legacyPage = await authenticatedPage(browser, 'scope-letter-resume-legacy-cursor', 'e'.repeat(43), { skipPendingReadReply: true });
      const legacyRead = await latestRequest(legacyPage, 'correspondence.pending.read');
      await respond(legacyPage, legacyRead, { operations: [], limited: false });
      assert.match(await legacyPage.locator('#letter-pending-status').innerText(), /could not be checked/i,
        'an old-server response without nextCursor is not treated as complete');
      await prepareComposer(legacyPage, 'A transfer waits for current cursor support.', {
        inventory: { inventoryRevision: 'legacy-cursor-1', items: [], gold: { available: 10 } },
      });
      await legacyPage.locator('#gold-amount').fill('1');
      await legacyPage.getByRole('button', { name: /review letter/i }).click();
      assert.equal(await legacyPage.locator('#letter-send').isDisabled(), true);
      await legacyPage.close();

      const tamperedPage = await authenticatedPage(browser, 'scope-letter-resume-tampered-cursor', 'f'.repeat(43), {
        pendingReadData: { operations: [], limited: false, nextCursor: 't'.repeat(513) },
      });
      assert.match(await tamperedPage.locator('#letter-pending-status').innerText(), /could not be checked/i,
        'an oversized cursor fails closed');
      await tamperedPage.close();

      const repeatedPage = await authenticatedPage(browser, 'scope-letter-resume-repeated-cursor', 'g'.repeat(43), {
        pendingReadData: { operations: [], limited: false, nextCursor: 'repeat-cursor' },
      });
      await repeatedPage.getByRole('tab', { name: 'Sealed Fates' }).click();
      await repeatedPage.getByRole('button', { name: /continue checking waiting letters/i }).click({ timeout: 1000 });
      await waitForOperationCount(repeatedPage, 'correspondence.pending.read', 2);
      const repeatedRequest = await latestRequest(repeatedPage, 'correspondence.pending.read');
      await respond(repeatedPage, repeatedRequest, { operations: [], limited: false, nextCursor: 'repeat-cursor' });
      assert.match(await repeatedPage.locator('#letter-pending-status').innerText(), /could not be checked/i,
        'a cursor already consumed by this scan cannot be reused');
      await repeatedPage.close();

      const stalePage = await authenticatedPage(browser, 'scope-letter-resume-stale-cursor', 'h'.repeat(43), {
        pendingReadData: { operations: [], limited: false, nextCursor: 'stale-cursor' },
      });
      await stalePage.getByRole('tab', { name: 'Sealed Fates' }).click();
      await stalePage.getByRole('button', { name: /continue checking waiting letters/i }).click({ timeout: 1000 });
      await waitForOperationCount(stalePage, 'correspondence.pending.read', 2);
      const staleRequest = await latestRequest(stalePage, 'correspondence.pending.read');
      await respond(stalePage, staleRequest, null, { ok: false, error: { code: 'stale_revision', message: 'opaque stale detail' } });
      assert.match(await stalePage.locator('#letter-pending-status').innerText(), /scan changed.*refresh waiting letters/i,
        'a backend-stale cursor tells the user to begin a new scan');
      assert.doesNotMatch(await stalePage.locator('#letter-pending-status').innerText(), /opaque stale detail/i);
      await stalePage.close();
    });

    await test('letter resume preserves retained operations after limited and failed pending reads', async () => {
      const page = await authenticatedPage(browser, 'scope-letter-resume-preserve', 'a'.repeat(43));
      await prepareComposer(page, 'Player-paid transfer that must remain listed.', {
        inventory: { inventoryRevision: 'resume-preserve-1', items: [], gold: { available: 10 } },
      });
      await page.locator('#gold-amount').fill('1');
      await page.getByRole('button', { name: /review letter/i }).click();
      await page.locator('#letter-send').click();
      const compose = await latestRequest(page, 'correspondence.compose');
      const originalId = compose.payload.operationId;
      assert.equal(compose.payload.goldAmount, 1);
      await respond(page, compose, { operationId: originalId, state: 'queued', canResume: false, queuedReason: 'executor_unavailable' });

      const discoveredId = newUuid();
      await page.getByRole('button', { name: /refresh waiting letters/i }).click();
      const limitedRead = await latestRequest(page, 'correspondence.pending.read');
      await respond(page, limitedRead, { operations: [{
        operationId: discoveredId, recipientLabel: 'Other recipient', state: 'queued', hasTransfer: false,
        canResume: false, queuedReason: 'not_dispatched', operatorClosed: false,
      }], limited: true, nextCursor: null });
      const retainedIds = await page.locator('#letter-operation option').evaluateAll((options) => options.map((option) => option.value).filter(Boolean));
      assert.deepEqual(retainedIds, [discoveredId, originalId], 'a truncated read merges known local operations instead of dropping them');
      assert.match(await page.locator('#letter-pending-status').innerText(), /scan ended at a limit.*incomplete/i);

      await page.getByRole('button', { name: /new letter/i }).click();
      await prepareComposer(page, 'A new transfer remains blocked.', {
        inventory: { inventoryRevision: 'resume-preserve-2', items: [], gold: { available: 10 } },
      });
      await page.locator('#gold-amount').fill('1');
      await page.getByRole('button', { name: /review letter/i }).click();
      assert.equal(await page.locator('#letter-send').isDisabled(), true, 'a discovered pending transfer lock blocks new transfers');
      assert.equal(await page.getByText(/waiting letters are not fully confirmed/i).count(), 1);

      await page.getByRole('button', { name: /new letter/i }).click();
      await prepareComposer(page, 'A text-only letter remains available.', {
        inventory: { inventoryRevision: 'resume-preserve-3', items: [], gold: { available: 10 } },
      });
      assert.equal(await page.locator('#letter-send').isDisabled(), false, 'incomplete discovery does not block a new text-only letter');

      await page.getByRole('button', { name: /refresh waiting letters/i }).click();
      const failedRead = await latestRequest(page, 'correspondence.pending.read');
      await respond(page, failedRead, null, { ok: false, error: { code: 'unsupported_operation', message: 'Private server detail.' } });
      assert.match(await page.locator('#letter-pending-status').innerText(), /could not be checked.*text-only letters remain available/i);
      assert.equal(await page.locator('#letter-send').isDisabled(), false, 'failed discovery still leaves text-only Send available');
      assert.deepEqual(await page.locator('#letter-operation option').evaluateAll((options) => options.map((option) => option.value).filter(Boolean)), [discoveredId, originalId]);
      assert.doesNotMatch(await page.locator('#letter-operation').innerText(), /No unresolved letters/i);
      assert.doesNotMatch(await page.locator('#letter-pending-status').innerText(), /Private server detail/);

      await page.getByRole('button', { name: /refresh waiting letters/i }).click();
      const malformedRead = await latestRequest(page, 'correspondence.pending.read');
      await respond(page, malformedRead, { operations: [{
        operationId: newUuid(), recipientLabel: 'Malformed row', state: 'queued', hasTransfer: 'unknown',
        canResume: false, queuedReason: null, operatorClosed: false,
      }], limited: false, nextCursor: null });
      assert.equal(await page.locator('#letter-operation option').count(), 2, 'malformed read preserves existing rows');
      assert.deepEqual(await page.locator('#letter-operation option').evaluateAll((options) => options.map((option) => option.value).filter(Boolean)), [discoveredId, originalId]);
      await page.getByRole('button', { name: /new letter/i }).click();
      await prepareComposer(page, 'A paid letter after an invalid pending read.');
      await page.locator('#gold-amount').fill('1');
      await page.getByRole('button', { name: /review letter/i }).click();
      assert.equal(await page.locator('#letter-send').isDisabled(), true, 'malformed discovery blocks new transfers');
      await page.close();
    });

    await test('unknown paid letter stays locked after a complete empty scan without a second compose', async () => {
      const page = await authenticatedPage(browser, 'scope-unknown-empty-scan', 'u'.repeat(43));
      const compose = await prepareUncertainPaidLetter(page, 'Same synthetic paid letter.');
      await page.locator('#letter-pending-refresh').click();
      const read = await latestRequest(page, 'correspondence.pending.read');
      await respond(page, read, { operations: [], limited: false, nextCursor: null });
      const afterScan = await page.evaluate(() => ({
        operationId: document.getElementById('letter-operation').value,
        locked: document.getElementById('letter-body').disabled,
      }));
      if (!afterScan.locked) {
        await page.locator('#letter-review').click();
        if (!await page.locator('#letter-send').isDisabled()) {
          await page.locator('#letter-send').click();
          await waitForOperationCount(page, 'correspondence.compose', 2);
        }
      }
      assert.deepEqual(afterScan, { operationId: compose.payload.operationId, locked: true },
        'a complete empty discovery scan cannot clear the original operation or paid draft lock');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 1,
        'discovering no waiting letters never makes a second compose request eligible');
      await page.close();
    });

    await test('unknown paid letter survives nonempty paginated omissions and keeps fingerprint and transfer reservations', async () => {
      const page = await authenticatedPage(browser, 'scope-unknown-paginated-scan', 'v'.repeat(43));
      const compose = await prepareUncertainPaidLetter(page, 'Same synthetic paid letter.');
      const discoveredId = newUuid();
      await page.locator('#letter-pending-refresh').click();
      const firstPage = await latestRequest(page, 'correspondence.pending.read');
      await respond(page, firstPage, { operations: [{
        operationId: discoveredId, recipientLabel: 'Other recipient', state: 'queued', hasTransfer: false,
        canResume: false, queuedReason: 'not_dispatched', operatorClosed: false,
      }], limited: true, nextCursor: 'omitted-operation-final-page' });
      await page.getByRole('button', { name: /continue checking waiting letters/i }).click();
      await waitForOperationCount(page, 'correspondence.pending.read', 3);
      const finalPage = await latestRequest(page, 'correspondence.pending.read');
      assert.deepEqual(finalPage.payload, { cursor: 'omitted-operation-final-page' });
      await respond(page, finalPage, { operations: [], limited: false, nextCursor: null });
      const afterScan = {
        operationId: await page.locator('#letter-operation').inputValue(),
        ids: await page.locator('#letter-operation option').evaluateAll((options) => options.map((option) => option.value).filter(Boolean)),
        locked: await page.getByLabel('Letter body').isDisabled(),
      };
      if (!afterScan.locked) {
        await page.locator('#letter-review').click();
        if (!await page.locator('#letter-send').isDisabled()) {
          await page.locator('#letter-send').click();
          await waitForOperationCount(page, 'correspondence.compose', 2);
        }
      }
      assert.equal(afterScan.operationId, compose.payload.operationId, 'a complete later page cannot replace the current local operation');
      assert.deepEqual(afterScan.ids, [discoveredId, compose.payload.operationId], 'completed pagination retains unrelated discoveries and the omitted local handle');
      assert.equal(afterScan.locked, true, 'the original uncertain draft stays locked');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 1,
        'pagination does not enable a second compose request');

      await page.getByRole('button', { name: /new letter/i }).click();
      await prepareComposer(page, 'Same synthetic paid letter.', {
        inventory: { inventoryRevision: 'uncertain-paid-2', items: [], gold: { available: 10 } },
      });
      assert.equal(await page.locator('#letter-send').isDisabled(), true, 'the retained fingerprint blocks the same writer, recipient, and body');
      assert.match(await page.locator('#letter-recovery-status').innerText(), /same writer, recipient, and normalized body/i);

      await page.getByRole('button', { name: /new letter/i }).click();
      await prepareComposer(page, 'A different paid letter.', {
        inventory: { inventoryRevision: 'uncertain-paid-3', items: [], gold: { available: 10 } },
      });
      await page.locator('#gold-amount').fill('5');
      await page.getByRole('button', { name: /review letter/i }).click();
      assert.equal(await page.locator('#letter-send').isDisabled(), true, 'the retained transfer reservation blocks a second paid letter');
      assert.match(await page.locator('#letter-recovery-status').innerText(), /transfer-bearing operation remains unresolved/i);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 1);
      await page.close();
    });

    await test('unknown paid letter remains locked across limited and stale reads', async () => {
      const page = await authenticatedPage(browser, 'scope-unknown-limited-stale', 'w'.repeat(43));
      const compose = await prepareUncertainPaidLetter(page, 'A paid letter stays unresolved.');
      const discoveredId = newUuid();
      await page.locator('#letter-pending-refresh').click();
      const limitedRead = await latestRequest(page, 'correspondence.pending.read');
      await respond(page, limitedRead, { operations: [{
        operationId: discoveredId, recipientLabel: 'Other recipient', state: 'queued', hasTransfer: false,
        canResume: false, queuedReason: 'not_dispatched', operatorClosed: false,
      }], limited: true, nextCursor: null });
      assert.deepEqual(await page.locator('#letter-operation option').evaluateAll((options) => options.map((option) => option.value).filter(Boolean)),
        [discoveredId, compose.payload.operationId], 'a limited scan preserves the local uncertain handle');
      assert.equal(await page.getByLabel('Letter body').isDisabled(), true, 'a limited scan does not unlock the current paid draft');

      await page.locator('#letter-pending-refresh').click();
      await waitForOperationCount(page, 'correspondence.pending.read', 3);
      const staleRead = await latestRequest(page, 'correspondence.pending.read');
      await respond(page, staleRead, null, { ok: false, error: { code: 'stale_revision', message: 'opaque stale detail' } });
      assert.match(await page.locator('#letter-pending-status').innerText(), /scan changed.*refresh waiting letters/i);
      assert.equal(await page.locator('#letter-operation').inputValue(), compose.payload.operationId, 'a stale read preserves the original operation ID');
      assert.equal(await page.getByLabel('Letter body').isDisabled(), true, 'a stale read does not unlock the paid draft');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 1);
      await page.close();
    });

    await test('unknown paid letter releases only after same-ID delivered or rejected reconciliation', async () => {
      for (const terminal of [
        { state: 'delivered', receipt: { deliveryConfirmed: true, receivedAt: 'synthetic time' } },
        { state: 'rejected' },
      ]) {
        const page = await authenticatedPage(browser, 'scope-unknown-terminal-' + terminal.state, 'x'.repeat(43));
        const compose = await prepareUncertainPaidLetter(page, 'A paid letter with a definitive result.');
        await page.locator('#letter-pending-refresh').click();
        const read = await latestRequest(page, 'correspondence.pending.read');
        await respond(page, read, { operations: [], limited: false, nextCursor: null });
        assert.equal(await page.locator('#letter-operation').inputValue(), compose.payload.operationId,
          'discovery absence keeps the same operation available for reconciliation');
        assert.equal(await page.getByLabel('Letter body').isDisabled(), true, 'discovery absence keeps the uncertain compose locked');

        await page.getByRole('button', { name: /refresh saved status/i }).click();
        const reconcile = await latestRequest(page, 'correspondence.reconcile');
        assert.deepEqual(reconcile.payload, { operationId: compose.payload.operationId }, 'reconciliation uses only the original ID');
        await respond(page, reconcile, { operationId: compose.payload.operationId, ...terminal });
        assert.equal(await page.locator('#letter-reconcile').isHidden(), true, terminal.state + ' releases the resolved operation');
        assert.equal(await page.getByLabel('Letter body').isDisabled(), false, terminal.state + ' unlocks the current editor');
        assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.compose').length), 1,
          'definitive same-ID reconciliation does not resend');
        await page.close();
      }
    });
    await test('Malpractice mounts on its authorized active tab and preserves an unfinished edit while hidden', async () => {
      const page = await authenticatedAfterUnauthenticatedBootstrap(browser, 'scope-brainwash-lazy-tab');
      const initialReads = await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation.startsWith('brainwash.')).length);
      assert.equal(initialReads, 0, 'authorized background tabs make no hidden Malpractice request');

      await page.getByRole('tab', { name: 'Malpractice Makes Perfect' }).click();
      await waitForOperationCount(page, 'brainwash.catalog.read', 1);
      let catalog = await latestRequest(page, 'brainwash.catalog.read');
      await respond(page, catalog, { actors: [{ actorKey: 'npc:42', label: 'Test NPC' }], limited: false,
        source: 'nearby', state: 'ready', observedAt: null });
      await waitForOperationCount(page, 'brainwash.card.read', 1);
      const cardRequest = await latestRequest(page, 'brainwash.card.read');
      await respond(page, cardRequest, { actorKey: 'npc:42', label: 'Test NPC', scope: 'player|save', revision: 'a'.repeat(64),
        fields: { core: 'Core', npc_static_bio: 'Original biography', personality: '', appearance: '', occupation: '', skills: '', speechstyle: '', goals: '' },
        beliefs: '', draftId: null, lastOperation: null });
      await page.locator('#brainwash-editor summary').click();
      const biography = page.locator('textarea[aria-label="npc static bio text"]');
      await biography.waitFor();
      await biography.fill('An unfinished biography edit.');
      const readCount = await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation.startsWith('brainwash.')).length);

      await page.getByRole('tab', { name: 'Sealed Fates' }).click();
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation.startsWith('brainwash.')).length), readCount,
        'hiding a loaded editor makes no new request');
      await page.getByRole('tab', { name: 'Malpractice Makes Perfect' }).click();
      assert.equal(await biography.inputValue(), 'An unfinished biography edit.', 'switching tabs preserves unsaved authoring text');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation.startsWith('brainwash.')).length), readCount,
        'reopening a loaded editor does not duplicate its catalog or card reads');
      await page.close();
    });

    await test('Malpractice blocks hidden card follow-up and rejects old-context profile responses', async () => {
      const page = await authenticatedAfterUnauthenticatedBootstrap(browser, 'scope-brainwash-hidden-card');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation.startsWith('brainwash.')).length), 0);
      await page.getByRole('tab', { name: 'Malpractice Makes Perfect' }).click();
      await waitForOperationCount(page, 'brainwash.catalog.read', 1);
      const oldCatalog = await latestRequest(page, 'brainwash.catalog.read');
      await page.getByRole('tab', { name: 'Sealed Fates' }).click();
      await respond(page, oldCatalog, { actors: [{ actorKey: 'npc:42', label: 'Old Scope NPC' }], limited: false,
        source: 'nearby', state: 'ready', observedAt: null });
      await page.evaluate(() => new Promise((resolve) => window.setTimeout(resolve, 0)));
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'brainwash.card.read').length), 0,
        'a catalog reply received while hidden cannot start its automatic card read');

      await page.getByRole('tab', { name: 'Malpractice Makes Perfect' }).click();
      await page.getByRole('button', { name: 'Refresh', exact: true }).click();
      await waitForOperationCount(page, 'brainwash.card.read', 1);
      const oldCard = await latestRequest(page, 'brainwash.card.read');
      const newBootstrap = await initialize(page, newUuid(), '2');
      assert.ok(newBootstrap);
      await respond(page, newBootstrap, authenticatedData('scope-brainwash-new', 'B'.repeat(43)));
      const newCatalogCount = await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'brainwash.catalog.read').length);
      assert.equal(newCatalogCount, 2, 'the new authenticated scope starts one fresh catalog read');
      assert.equal(await page.evaluate(({ request }) => window.departmentReceive(JSON.stringify({ version: 1, requestId: request.requestId,
        operation: request.operation, context: request.context, ok: true, data: { actorKey: 'npc:42', label: 'Old Scope NPC', scope: 'old',
          revision: 'c'.repeat(64), fields: { core: '', npc_static_bio: 'STALE_PROFILE_SENTINEL', personality: '', appearance: '', occupation: '', skills: '', speechstyle: '', goals: '' },
          beliefs: '', draftId: null, lastOperation: null } })), { request: oldCard }), false,
        'a profile response from the previous native/auth context is refused');
      assert.equal(await page.getByText('STALE_PROFILE_SENTINEL', { exact: true }).count(), 0);
      await page.close();
    });

    await test('Malpractice retains full bounded profiles, admits escaped draft requests, and keeps other response limits', async () => {
      const page = await authenticatedAfterUnauthenticatedBootstrap(browser, 'scope-brainwash-full-profile');
      await page.getByRole('tab', { name: 'Malpractice Makes Perfect' }).click();
      await waitForOperationCount(page, 'brainwash.catalog.read', 1);
      const catalog = await latestRequest(page, 'brainwash.catalog.read');
      await respond(page, catalog, { actors: [{ actorKey: 'npc:42', label: 'Large NPC' }], limited: false,
        source: 'nearby', state: 'ready', observedAt: null });
      await waitForOperationCount(page, 'brainwash.card.read', 1);
      const cardRequest = await latestRequest(page, 'brainwash.card.read');
      const fullField = 'P'.repeat(65536);
      const emptyFields = { personality: '', appearance: '', occupation: '', skills: '', speechstyle: '', goals: '' };
      assert.equal(await respond(page, cardRequest, { actorKey: 'npc:42', label: 'Large NPC', scope: 'player|save', revision: 'a'.repeat(64),
        fields: { core: fullField, npc_static_bio: fullField, ...emptyFields }, beliefs: '', draftId: null, lastOperation: null }), true,
        'the 131072-byte saved card passes the actual app response validator');
      await page.locator('#brainwash-editor summary').click();
      const biography = page.locator('textarea[aria-label="npc static bio text"]');
      await biography.waitFor();
      assert.equal((await biography.inputValue()).length, 65536, 'the full stored biography reaches the actual editor');
      const biographyGroup = page.locator('fieldset[data-field="npc_static_bio"]');
      await biographyGroup.locator('input[type="checkbox"]').check();
      const escapedText = '\n'.repeat(65536);
      await biography.evaluate((element, value) => { element.value = value; element.dispatchEvent(new Event('input', { bubbles: true })); }, escapedText);
      const manualDraftButton = page.locator('#brainwash-editor button').filter({ hasText: 'Create manual draft' });
      assert.equal(await manualDraftButton.count(), 1, `actual editor manual draft control is present: ${JSON.stringify(await page.locator('#brainwash-editor button').allTextContents())}`);
      await manualDraftButton.click();
      await waitForOperationCount(page, 'brainwash.draft', 1);
      const draftRequest = await latestRequest(page, 'brainwash.draft');
      assert.equal(draftRequest.payload.changes.npc_static_bio.length, 65536);
      const requestBytes = Buffer.byteLength(JSON.stringify(draftRequest), 'utf8');
      assert.ok(requestBytes > 65536 && requestBytes <= 2097152, `escaped draft envelope has a bounded size (${requestBytes} bytes)`);
      const draftId = newUuid();
      await respond(page, draftRequest, { actorKey: 'npc:42', scope: 'player|save', revision: 'b'.repeat(64), draftId, origin: 'manual',
        before: { npc_static_bio: fullField }, changes: { npc_static_bio: escapedText } });

      await biography.evaluate((element) => { element.value = 'X'.repeat(65537); element.dispatchEvent(new Event('input', { bubbles: true })); });
      const draftCount = await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'brainwash.draft').length);
      await page.locator('#brainwash-editor summary').click();
      await manualDraftButton.click();
      await page.evaluate(() => new Promise((resolve) => window.setTimeout(resolve, 0)));
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'brainwash.draft').length), draftCount,
        'one byte above the supported field limit is refused without sending');
      assert.match(await page.locator('#brainwash-editor .brainwash-status').innerText(), /65536 per field/i);

      await page.getByRole('tab', { name: 'Private Conversation' }).click();
      await page.getByRole('button', { name: /refresh cast and status/i }).click();
      const roster = await latestRequest(page, 'pcv.roster.read');
      const oversizedResponse = JSON.stringify({ version: 1, requestId: roster.requestId, operation: roster.operation, context: roster.context,
        ok: true, data: { padding: 'N'.repeat(65536) } });
      assert.equal(Buffer.byteLength(oversizedResponse, 'utf8') > 65536, true);
      assert.equal(await page.evaluate((raw) => window.departmentReceive(raw), oversizedResponse), false,
        'a normal operation remains inside its original 65536-byte response envelope');
      await page.close();
    });

    await test('nearby-cast guidance explains missing and stale CHIM reports without requiring a first message', async () => {
      const page = await authenticatedPage(browser);
      assert.equal(await page.locator('#connection-status').innerText(), 'Connected to CHIM');
      assert.match(await page.locator('#scope-footer').innerText(), /Connected to CHIM/);
      await page.getByRole('tab', { name: 'Private Conversation' }).click();
      await page.getByRole('button', { name: /refresh cast and status/i }).click();
      let roster = await latestRequest(page, 'pcv.roster.read');
      let status = await latestRequest(page, 'pcv.status.read');
      await respond(page, roster, { revision: 'missing-cast', state: 'missing', actors: [], limited: false });
      await respond(page, status, { state: 'unavailable', activeConfigId: null, pendingConfigId: null, pending: null, active: null });
      const missing = await page.locator('#pcv-state').innerText();
      assert.match(missing, /CHIM has not supplied a nearby-actor report yet/i);
      assert.match(missing, /updates automatically/i);
      assert.match(missing, /do not need to message CHIM first/i);

      await page.getByRole('button', { name: /refresh cast and status/i }).click();
      roster = await latestRequest(page, 'pcv.roster.read');
      status = await latestRequest(page, 'pcv.status.read');
      await respond(page, roster, { revision: 'stale-cast', state: 'stale', actors: [], limited: false });
      await respond(page, status, { state: 'unavailable', activeConfigId: null, pendingConfigId: null, pending: null, active: null });
      const stale = await page.locator('#pcv-state').innerText();
      assert.match(stale, /CHIM has not supplied a recent nearby-actor report/i);
      assert.match(stale, /updates automatically/i);
      assert.match(stale, /do not need to message CHIM first/i);
      await page.close();
    });

    await test('local inventory name filter preserves selected rows and outgoing attachments', async () => {
      const page = await authenticatedPage(browser, 'scope-inventory-name-filter');
      await page.getByRole('tab', { name: 'Sealed Fates' }).click();
      await page.getByRole('button', { name: /refresh catalog and inventory/i }).click();
      const catalog = await latestRequest(page, 'correspondence.catalog.read');
      const inventory = await latestRequest(page, 'correspondence.inventory.read');
      await respond(page, catalog, catalogPage([
        { actorKey: 'npc:401', label: 'Writer', canWrite: true, canReceive: false, canSignAs: false },
        { actorKey: 'npc:402', label: 'Recipient', canWrite: false, canReceive: true, canSignAs: false },
      ]));
      await respond(page, inventory, { inventoryRevision: 'inventory-name-filter', items: [
        { itemKey: 'fixture:iron-ore', label: 'Iron Ore', availableQuantity: 5 },
        { itemKey: 'fixture:iron-sword', label: 'Iron Sword', availableQuantity: 4 },
        { itemKey: 'fixture:salmon', label: 'Salmon', availableQuantity: 3 },
      ], gold: { available: 15 } });
      await page.getByLabel('Writer').selectOption('npc:401');
      await page.getByLabel('Recipient', { exact: true }).selectOption('npc:402');
      await page.getByLabel('Letter body').fill('A filtered attachment fixture.');
      await page.getByLabel('Attach Iron Ore').check();
      await page.getByLabel('Iron Ore quantity').fill('2');
      await page.getByLabel('Gold').fill('7');
      await page.getByRole('button', { name: /review letter/i }).click();
      const attachmentCountBeforeFilter = await page.locator('#attachment-count').innerText();
      assert.equal(await page.locator('#letter-review-summary').isVisible(), true, 'the draft has a review before filtering');
      await page.evaluate(() => { window.__inventoryRowsBeforeFilter = [...document.querySelectorAll('#inventory-items .inventory-row')]; });
      const readsBeforeFilter = await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.inventory.read').length);
      const filter = page.getByLabel('Filter items by name');
      assert.equal(await filter.count(), 1, 'the inventory name filter is available');
      await filter.fill('sALmOn');
      const filtered = await page.evaluate(() => {
        const rows = [...document.querySelectorAll('#inventory-items .inventory-row')];
        return {
          inventoryReads: window.__bridgeRequests.filter((request) => request.operation === 'correspondence.inventory.read').length,
          sameRows: rows.length === 3 && rows.every((row, index) => row === window.__inventoryRowsBeforeFilter[index]),
          rows: rows.map((row) => ({
            itemKey: ['fixture:iron-ore', 'fixture:iron-sword', 'fixture:salmon'][Number(row.dataset.inventoryIndex)],
            hidden: row.hidden,
            checked: row.querySelector('.inventory-check').checked,
            quantity: row.querySelector('.inventory-quantity').value,
          })),
        };
      });
      assert.equal(filtered.inventoryReads, readsBeforeFilter, 'filtering does not request another inventory snapshot');
      assert.equal(filtered.sameRows, true, 'filtering keeps the existing inventory rows');
      assert.deepEqual(filtered.rows, [
        { itemKey: 'fixture:iron-ore', hidden: false, checked: true, quantity: '2' },
        { itemKey: 'fixture:iron-sword', hidden: true, checked: false, quantity: '1' },
        { itemKey: 'fixture:salmon', hidden: false, checked: false, quantity: '1' },
      ], 'search is case-insensitive, hides unmatched unchecked items, and keeps the selected item editable');
      assert.equal(await page.getByLabel('Gold').inputValue(), '7', 'gold remains separate from item-name filtering');
      assert.equal(await page.locator('#attachment-count').innerText(), attachmentCountBeforeFilter, 'filtering preserves the selected attachment count');
      assert.equal(await page.locator('#letter-review-summary').isVisible(), true, 'filtering keeps the existing review');
      assert.equal(await page.locator('#letter-send').isDisabled(), false, 'filtering does not invalidate the reviewed draft');
      await page.getByRole('button', { name: /send sealed letter/i }).click();
      const compose = await latestRequest(page, 'correspondence.compose');
      assert.deepEqual(compose.payload.attachments, [{ itemKey: 'fixture:iron-ore', quantity: 2 }]);
      assert.equal(compose.payload.goldAmount, 7);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'correspondence.inventory.read').length), readsBeforeFilter,
        'review and send use the same checked snapshot');
      await respond(page, compose, { operationId: compose.payload.operationId, state: 'dispatched' });
      await page.locator('#close-view').click();
      assert.equal(await filter.inputValue(), '', 'view clear resets the local name query');
      await page.close();
    });
    await test('inventory name filter moves focus before hiding an unchecked selected row', async () => {
      const page = await authenticatedPage(browser, 'scope-inventory-filter-focus');
      await page.getByRole('tab', { name: 'Sealed Fates' }).click();
      await page.getByRole('button', { name: /refresh catalog and inventory/i }).click();
      const catalog = await latestRequest(page, 'correspondence.catalog.read');
      const inventory = await latestRequest(page, 'correspondence.inventory.read');
      await respond(page, catalog, catalogPage([
        { actorKey: 'npc:401', label: 'Writer', canWrite: true, canReceive: false, canSignAs: false },
        { actorKey: 'npc:402', label: 'Recipient', canWrite: false, canReceive: true, canSignAs: false },
      ]));
      await respond(page, inventory, { inventoryRevision: 'inventory-filter-focus', items: [
        { itemKey: 'fixture:iron-ore', label: 'Iron Ore', availableQuantity: 5 },
        { itemKey: 'fixture:salmon', label: 'Salmon', availableQuantity: 3 },
      ], gold: { available: 0 } });
      const selected = page.getByLabel('Attach Iron Ore');
      await selected.check();
      const filter = page.getByLabel('Filter items by name');
      assert.equal(await filter.count(), 1, 'the inventory name filter is available');
      await filter.fill('salmon');
      await selected.focus();
      await selected.uncheck();
      assert.equal(await page.locator('#inventory-items .inventory-row').first().isVisible(), false,
        'the now-unchecked nonmatching row is hidden');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'inventory-filter',
        'focus moves to the filter before its row is hidden');
      await page.close();
    });
    await test('full 128-item inventory scrolls independently, controller reveals focus, and review remains reachable', async () => {
      const page = await openPage(browser);
      const bootstrap = await initialize(page);
      await respond(page, bootstrap, authenticatedData('inventory-layout-scope', 'A'.repeat(43)));
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.getByRole('tab', { name: 'Sealed Fates' }).click();
      await page.getByRole('button', { name: /refresh catalog and inventory/i }).click();
      const catalog = await latestRequest(page, 'correspondence.catalog.read');
      const inventory = await latestRequest(page, 'correspondence.inventory.read');
      await respond(page, catalog, catalogPage([
        { actorKey: 'npc:1', label: 'Writer', canWrite: true, canReceive: false, canSignAs: false },
        { actorKey: 'npc:2', label: 'Recipient', canWrite: false, canReceive: true, canSignAs: false },
        { actorKey: 'npc:3', label: 'Baron Example', canWrite: false, canReceive: false, canSignAs: true },
      ]));
      const items = Array.from({ length: 128 }, (_, index) => ({
        itemKey: `form:fixture-${String(index + 1).padStart(3, '0')}`,
        label: `Bounded Item ${String(index + 1).padStart(3, '0')}`,
        availableQuantity: 3,
      }));
      await respond(page, inventory, { inventoryRevision: 'inventory-layout-128', items, gold: { available: 500 } });
      assert.equal(await page.locator('#inventory-status').innerText(), 'Inventory refreshed.');
      await page.getByLabel('Writer').selectOption('npc:1');
      await page.getByLabel('Recipient', { exact: true }).selectOption('npc:2');
      await page.getByLabel('Sign as someone else').check();
      await page.getByLabel('Signature shown on the letter').selectOption('npc:3');
      await page.getByLabel('Letter body').fill('A bounded fixture letter for review.');
      await page.getByLabel('Attach Bounded Item 001').check();
      await page.getByLabel('Gold').fill('12');

      const list = await page.locator('#inventory-items').evaluate((node) => ({
        rowCount: node.querySelectorAll('.inventory-row').length,
        maxHeight: getComputedStyle(node).maxHeight,
        overflowY: getComputedStyle(node).overflowY,
        clientHeight: node.clientHeight,
        scrollHeight: node.scrollHeight,
      }));
      assert.equal(list.rowCount, 128, 'the complete accepted inventory count is rendered');
      assert.equal(list.maxHeight, '220px');
      assert.equal(list.overflowY, 'auto');
      assert.ok(list.scrollHeight > list.clientHeight, `inventory has an independent vertical scroll area: ${JSON.stringify(list)}`);

      await page.evaluate(() => {
        const items = [...document.querySelectorAll('.inventory-check')];
        const list = document.getElementById('inventory-items');
        window.__focusRevealTargets = [];
        const original = Element.prototype.scrollIntoView;
        Element.prototype.scrollIntoView = function scrollIntoView(options) {
          window.__focusRevealTargets.push(this);
          return original.call(this, options);
        };
        items.at(-2).focus({ preventScroll: true });
        list.scrollTop = 0;
      });
      await page.evaluate(({ viewToken }) => window.departmentNavigate(JSON.stringify({
        version: 1, viewToken, nativeGeneration: '1', command: 'next',
      })), { viewToken: bootstrap.context.viewToken });
      const controllerFocus = await page.evaluate(() => {
        const items = [...document.querySelectorAll('.inventory-check')];
        const list = document.getElementById('inventory-items');
        const last = items.at(-1);
        const rect = last.getBoundingClientRect();
        const clip = list.getBoundingClientRect();
        return {
          focusedLastItem: document.activeElement === last,
          revealedByController: window.__focusRevealTargets.includes(last),
          listScrollTop: list.scrollTop,
          withinListViewport: rect.top >= clip.top && rect.bottom <= clip.bottom,
        };
      });
      assert.equal(controllerFocus.focusedLastItem, true, `controller advances to the final inventory item: ${JSON.stringify(controllerFocus)}`);
      assert.equal(controllerFocus.revealedByController, true, 'controller focus invokes the shared reveal behavior');
      assert.ok(controllerFocus.listScrollTop > 0, `focused inventory row scrolls its own list: ${JSON.stringify(controllerFocus)}`);
      assert.equal(controllerFocus.withinListViewport, true, `focused row is inside the inventory viewport: ${JSON.stringify(controllerFocus)}`);

      const review = page.locator('#letter-review');
      await review.scrollIntoViewIfNeeded();
      const reviewRect = await review.boundingBox();
      assert.ok(reviewRect && reviewRect.y >= 0 && reviewRect.y + reviewRect.height <= 720,
        `Review action is fully reachable at 1280x720: ${JSON.stringify(reviewRect)}`);
      await review.click();
      const summary = await page.locator('#letter-review-summary').innerText();
      assert.match(summary, /Payer: Player/);
      assert.match(summary, /Claimed signature: Baron Example/);
      assert.match(summary, /Items: Bounded Item 001 × 1/);
      assert.match(await page.locator('#signature-wrap').innerText(), /A signature is a claim/i);
      assert.equal(await page.evaluate(() => window.__bridgeRequests.some((item) => item.operation === 'correspondence.compose')), false,
        'reviewing a letter does not submit it');
      assert.equal(await page.evaluate(() => window.__bridgeRequests.some((item) => item.operation === 'correspondence.inventory.read')), true);
      await page.close();
    });

    await test('fifth Malpractice Makes Perfect tab and a sixth extension tab wrap, fit, and participate in keyboard navigation', async () => {
      const page = await openPage(browser, fifthTabDocument());
      await page.setViewportSize({ width: 1280, height: 720 });
      const wide = await page.locator('.tabs [role="tab"]').evaluateAll((nodes) => nodes.map((node) => {
        const rect = node.getBoundingClientRect();
        return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
      }));
      assert.equal(wide.length, 6, 'Malpractice Makes Perfect is the fifth built-in tab before the fixture extension tab');
      assert.equal(new Set(wide.map((rect) => rect.top)).size, 1, 'all six tabs fit on one row at 1280px');
      assert.ok(wide.every((rect) => rect.left >= 0 && rect.right <= 1280 && rect.bottom <= 720), `wide tabs remain in bounds: ${JSON.stringify(wide)}`);

      await page.setViewportSize({ width: 900, height: 720 });
      const compact = await page.locator('.tabs [role="tab"]').evaluateAll((nodes) => nodes.map((node) => {
        const rect = node.getBoundingClientRect();
        return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
      }));
      assert.ok(new Set(compact.map((rect) => rect.top)).size >= 2, `six tabs wrap at a narrower width: ${JSON.stringify(compact)}`);
      assert.ok(compact.every((rect) => rect.left >= 0 && rect.right <= 900 && rect.bottom <= 720), `wrapped tabs remain in bounds: ${JSON.stringify(compact)}`);

      await page.getByRole('tab', { name: 'Sealed Fates' }).focus();
      await page.keyboard.press('ArrowRight');
      const brainwashTab = page.getByRole('tab', { name: 'Malpractice Makes Perfect' });
      assert.equal(await brainwashTab.getAttribute('aria-selected'), 'true', 'Malpractice Makes Perfect follows the four existing built-in tabs');
      await page.keyboard.press('ArrowRight');
      const fixtureTab = page.getByRole('tab', { name: 'Field Notes' });
      assert.equal(await fixtureTab.getAttribute('aria-selected'), 'true');
      assert.equal(await page.getByRole('tabpanel', { name: 'Field Notes' }).isVisible(), true);
      await page.keyboard.press('ArrowRight');
      assert.equal(await page.getByRole('tab', { name: 'Private Conversation' }).getAttribute('aria-selected'), 'true', 'arrow navigation wraps around the registered tabs');
      await page.getByRole('tab', { name: 'Private Conversation' }).focus();
      await page.keyboard.press('End');
      assert.equal(await fixtureTab.getAttribute('aria-selected'), 'true', 'End reaches the sixth registered tab');
      await page.keyboard.press('ArrowLeft');
      assert.equal(await brainwashTab.getAttribute('aria-selected'), 'true', 'Malpractice Makes Perfect is immediately before the fixture extension tab');
      await page.close();
    });

    await test('Inspector can read a catalog-authorized inbox without composition eligibility', async () => {
      const page = await openPage(browser);
      const bootstrap = await initialize(page);
      await respond(page, bootstrap, authenticatedData('inspector-only', 'C'.repeat(43), {
        capabilities: { correspondence: true },
        access: { pcv: false, inspector: true, compose: false, authorDetail: false },
      }));
      await page.getByRole('tab', { name: 'Sealed Fates' }).click();
      await page.getByRole('button', { name: /refresh catalog and inventory/i }).click();
      const catalog = await latestRequest(page, 'correspondence.catalog.read');
      assert.ok(catalog);
      await respond(page, catalog, catalogPage([{ actorKey: 'npc:104', label: 'Retired Envoy', canWrite: false, canReceive: false, canSignAs: false }]));
      await page.getByRole('button', { name: 'Mailboxes' }).click();
      const mailbox = page.getByLabel('Recipient mailbox');
      assert.equal(await mailbox.isDisabled(), false);
      await mailbox.selectOption('npc:104');
      await page.getByRole('button', { name: 'Refresh mailbox' }).click();
      const request = await latestRequest(page, 'correspondence.mailbox.read');
      assert.equal(request.payload.recipientActorKey, 'npc:104');
      await respond(page, request, { recipientActorKey: 'npc:104', letters: [{ letterId: 'letter-archive-1', claimedSignature: 'Retired Envoy', receivedAt: 'day 12', bodyPreview: 'An archived note.', attachments: [], deliveryConfirmed: true }], limited: false, nextCursor: null });
      await page.getByText('An archived note.', { exact: true }).waitFor();
      await page.getByRole('button', { name: /letter signed as retired envoy/i }).click();
      const detail = await latestRequest(page, 'correspondence.detail.read');
      assert.equal(detail.payload.letterId, 'letter-archive-1');
      await respond(page, detail, { letterId: 'letter-archive-1', claimedSignature: 'Retired Envoy', receivedAt: 'day 12', body: 'An archived note with detail.', attachments: [], deliveryConfirmed: true });
      await page.getByText('An archived note with detail.', { exact: true }).waitFor();
      assert.equal(await page.evaluate(() => window.__bridgeRequests.some((item) => item.operation === 'correspondence.compose')), false);
      await page.close();
    });

    await test('catalog loads additional actors by revision-bound pages without replacing existing choices', async () => {
      const page = await authenticatedPage(browser, 'catalog-pagination', 'D'.repeat(43));
      await page.getByRole('tab', { name: 'Sealed Fates' }).click();
      await page.getByRole('button', { name: /refresh catalog and inventory/i }).click();
      const first = await latestRequest(page, 'correspondence.catalog.read');
      const inventory = await latestRequest(page, 'correspondence.inventory.read');
      assert.ok(inventory, 'compose access requests inventory alongside the actor catalog');
      assert.deepEqual(first.payload, { limit: 100 });
      const firstActors = Array.from({ length: 100 }, (_, index) => ({
        actorKey: `npc:${index + 1}`, label: `Eligible NPC ${String(index + 1).padStart(3, '0')}`,
        canWrite: true, canReceive: true, canSignAs: true,
      }));
      await respond(page, first, catalogPage(firstActors, { nextCursor: 'cursor-page-2' }));
      await respond(page, inventory, { inventoryRevision: 'catalog-pagination-inventory', items: [], gold: { available: 0 } });
      await page.getByLabel('Writer').selectOption('npc:1');
      const more = page.getByRole('button', { name: /load more actors/i });
      await more.waitFor();
      assert.equal(await more.isDisabled(), false);
      await more.click();
      const second = await latestRequest(page, 'correspondence.catalog.read');
      assert.deepEqual(second.payload, { limit: 100, cursor: 'cursor-page-2' });
      const secondActors = Array.from({ length: 3 }, (_, index) => ({
        actorKey: `npc:${index + 101}`, label: `Eligible NPC ${String(index + 101).padStart(3, '0')}`,
        canWrite: true, canReceive: true, canSignAs: true,
      }));
      await respond(page, second, catalogPage(secondActors, { nextCursor: null }));
      assert.equal(await page.locator('#letter-writer option').count(), 104, 'the second page appends all actors after the placeholder');
      assert.equal(await page.getByLabel('Writer').inputValue(), 'npc:1', 'an existing deliberate selection is preserved');
      await page.getByLabel('Writer').selectOption('npc:103');
      assert.equal(await page.getByLabel('Writer').inputValue(), 'npc:103', 'the final actor beyond the first 100 is reachable');
      assert.equal(await more.isDisabled(), true, 'a terminal page disables load-more');
      await page.close();
    });

    await test('catalog revision mismatch clears stale choices and pagination cursor', async () => {
      const page = await authenticatedPage(browser, 'catalog-stale-page', 'E'.repeat(43));
      await page.getByRole('tab', { name: 'Sealed Fates' }).click();
      await page.getByRole('button', { name: /refresh catalog and inventory/i }).click();
      const first = await latestRequest(page, 'correspondence.catalog.read');
      const inventory = await latestRequest(page, 'correspondence.inventory.read');
      assert.ok(inventory, 'compose access requests inventory alongside the actor catalog');
      const actors = [{ actorKey: 'npc:1', label: 'Old Actor', canWrite: true, canReceive: true, canSignAs: true }];
      await respond(page, first, catalogPage(actors, { nextCursor: 'cursor-stale' }));
      await respond(page, inventory, { inventoryRevision: 'catalog-stale-inventory', items: [], gold: { available: 0 } });
      await page.getByLabel('Writer').selectOption('npc:1');
      await page.getByRole('button', { name: /load more actors/i }).click();
      const second = await latestRequest(page, 'correspondence.catalog.read');
      await respond(page, second, catalogPage([{ actorKey: 'npc:2', label: 'New Actor', canWrite: true, canReceive: true, canSignAs: true }], {
        revision: 'b'.repeat(64), nextCursor: null,
      }));
      assert.equal(await page.locator('#letter-writer option').count(), 1, 'stale catalog entries are removed');
      assert.equal(await page.getByLabel('Writer').inputValue(), '', 'a stale selection cannot remain eligible');
      assert.equal(await page.getByRole('button', { name: /load more actors/i }).isDisabled(), true, 'stale cursor is discarded');
      assert.match(await page.locator('#mail-state').innerText(), /changed.*refresh/i);
      await page.close();
    });

    await test('supports arrow-key navigation across tab roles', async () => {
      const page = await openPage(browser);
      await page.getByRole('tab', { name: 'Private Conversation' }).focus();
      await page.keyboard.press('ArrowRight');
      assert.equal(await page.getByRole('tab', { name: 'Mind Poisoning' }).getAttribute('aria-selected'), 'true');
      await page.close();
    });

    await test('native navigation accepts only current view commands and close works without an authorized session', async () => {
      const page = await openPage(browser);
      const bootstrap = await initialize(page);
      await respond(page, bootstrap, { authenticated: false, authRequired: true, serverContext: null, scopeToken: null,
        capabilities: { pcv: false, mp: false, sas: false, correspondence: false, brainwash: false },
        access: { pcv: false, inspector: false, compose: false, authorDetail: false, brainwash: false },
      });
      await page.getByRole('button', { name: 'Hide scene settings' }).focus();
      await page.evaluate(({ viewToken }) => window.departmentNavigate(JSON.stringify({ version: 1, viewToken, nativeGeneration: '1', command: 'activate' })), { viewToken: bootstrap.context.viewToken });
      assert.equal(await page.locator('#pcv-settings-toggle').getAttribute('aria-expanded'), 'false', 'native Activate toggles the settings while the view is unpaired');
      await page.evaluate(({ viewToken }) => window.departmentNavigate(JSON.stringify({ version: 1, viewToken, nativeGeneration: '1', command: 'next' })), { viewToken: bootstrap.context.viewToken });
      assert.equal(await page.evaluate(() => document.getElementById('pcv-config-fields').contains(document.activeElement)), false, 'controller focus skips all hidden scene-setting descendants');
      await page.getByRole('tab', { name: 'Private Conversation' }).focus();
      const token = bootstrap.context.viewToken;
      await page.evaluate(({ viewToken, generation }) => window.departmentNavigate(JSON.stringify({ version: 1, viewToken, nativeGeneration: generation, command: 'right' })), { viewToken: token, generation: '1' });
      assert.equal(await page.getByRole('tab', { name: 'Mind Poisoning' }).getAttribute('aria-selected'), 'true');
      await page.evaluate(({ viewToken }) => window.departmentNavigate(JSON.stringify({ version: 1, viewToken, nativeGeneration: '0', command: 'right' })), { viewToken: token });
      assert.equal(await page.getByRole('tab', { name: 'Mind Poisoning' }).getAttribute('aria-selected'), 'true', 'stale native generation must not navigate');
      await page.getByRole('button', { name: 'Close' }).click();
      const close = await latestRequest(page, 'view.close');
      assert.ok(close, 'close must route through native bridge even when auth is unavailable');
      assert.equal(close.context.serverContext, null);
      await page.evaluate(({ viewToken }) => window.departmentNavigate(JSON.stringify({ version: 1, viewToken, nativeGeneration: '1', command: 'back' })), { viewToken: token });
      assert.equal(await page.evaluate(() => window.__bridgeRequests.filter((request) => request.operation === 'view.close').length), 1);
      await page.close();
    });

    await test('close remains local and callable after bootstrap authorization fails', async () => {
      const page = await openPage(browser);
      const bootstrap = await initialize(page);
      await respond(page, bootstrap, null, { ok: false, error: { code: 'unauthorized', message: 'Safe fixed denial.' } });
      await page.locator('#connection-status').getByText(/not authorized/i).waitFor();
      await page.getByRole('button', { name: 'Close' }).click();
      const close = await latestRequest(page, 'view.close');
      assert.ok(close);
      assert.equal(close.context.serverContext, null);
      assert.equal(await page.getByRole('button', { name: 'Close' }).isDisabled(), true);
      await page.close();
    });

    await browser.close();
  }

  const failed = results.filter((result) => result.status === 'failed');
  if (testFilter && !results.length) {
    process.stderr.write('UI_TEST_FILTER matched no tests: ' + testFilter + '\n');
    process.exitCode = 1;
  }
  const summary = { filter: testFilter || null, total: results.length, passed: results.length - failed.length, failed: failed.length,
    matchedCases: results.map((result) => result.name), tests: results };
  const serialized = `${JSON.stringify(summary, null, 2)}\n`;
  process.stdout.write(serialized);
  if (resultPath) fs.writeFileSync(resultPath, serialized, 'utf8');
  if (failed.length) process.exitCode = 1;
}

main().catch((error) => {
  process.stderr.write(`${error.stack || error}\n`);
  process.exitCode = 1;
});
