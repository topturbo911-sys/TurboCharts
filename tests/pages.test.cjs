'use strict';

// No build tools or network required: node --test tests/pages.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const model = require('../pages/model.js');

const exampleLayout = () => ({
  symbol: 'BTCUSDT', interval: '1h', kind: 'Candlestick', count: 100, ma: true,
  marks: [{ type: 'Trend', a: { t: 1700000000, p: 25000 }, b: { t: 1700003600, p: 26000 } }],
});
const exampleAlert = (overrides = {}) => ({
  id: 'alert_1', symbol: 'BTCUSDT', price: 25000, direction: 'above',
  hit: false, createdAt: 1700000000000, ...overrides,
});
const exampleKline = (overrides = {}) => ({
  e: 'kline', E: 1700000100000, s: 'BTCUSDT',
  k: { t: 1700000000000, T: 1700003599999, s: 'BTCUSDT', i: '1h',
    o: '25000.0', h: '26000.0', l: '24000.0', c: '25500.0', v: '100.0', x: false, ...overrides },
});

test('saved layout round-trips with exact allowed fields and independent objects', () => {
  const input = exampleLayout();
  input.accessToken = 'must-never-be-imported';
  input.marks[0].html = '<script>untrusted()</script>';
  const actual = model.canonicalLayout(JSON.parse(JSON.stringify(input)));
  assert.deepEqual(actual, exampleLayout());
  actual.marks[0].a.p = 30000;
  assert.equal(input.marks[0].a.p, 25000);
  const polluted = JSON.parse(JSON.stringify(exampleLayout()).slice(0, -1) + ',"__proto__":{"polluted":true}}');
  assert.equal(Object.hasOwn(model.canonicalLayout(polluted), '__proto__'), false);
  assert.equal({}.polluted, undefined);
});

test('layout rejects malformed values, unsupported assets, out-of-range zoom and excessive drawings', () => {
  for (const value of [null, [], 'text', {}, { ...exampleLayout(), symbol: 'INVALID' },
    { ...exampleLayout(), interval: '1D' }, { ...exampleLayout(), count: 19 },
    { ...exampleLayout(), count: 501 }, { ...exampleLayout(), count: 100.5 },
    { ...exampleLayout(), ma: 'true' }, { ...exampleLayout(), marks: Array(101).fill(exampleLayout().marks[0]) },
    { ...exampleLayout(), marks: [{ type: 'Script', a: { t: 1, p: 1 }, b: { t: 2, p: 2 } }] },
    { ...exampleLayout(), marks: [{ type: 'Trend', a: { t: 1, p: NaN }, b: { t: 2, p: 2 } }] }]) {
    assert.throws(() => model.canonicalLayout(value), /invalidLayout/);
  }
  assert.equal(model.canonicalLayout({ ...exampleLayout(), marks: Array(100).fill(exampleLayout().marks[0]) }).marks.length, 100);
});

test('all enabled intervals are the exact case-sensitive native Binance values', () => {
  assert.deepEqual(model.INTERVALS, ['1m', '5m', '15m', '1h', '4h', '1d', '1w']);
  for (const interval of model.INTERVALS) {
    assert.equal(model.canonicalLayout({ ...exampleLayout(), interval }).interval, interval);
  }
});

test('REST history conversion changes milliseconds to seconds and orders candles', () => {
  const history = [[1700003600000, '25500', '26500', '24500', '26000', '50'],
    [1700000000000, '25000', '26000', '24000', '25500', '100']];
  assert.deepEqual(model.unpackHistory(history), [
    { time: 1700000000, open: 25000, high: 26000, low: 24000, close: 25500, volume: 100 },
    { time: 1700003600, open: 25500, high: 26500, low: 24500, close: 26000, volume: 50 },
  ]);
  const many = Array.from({ length: 600 }, (_, i) => [1700000000000 + i * 60000, '1', '2', '.5', '1.5', '10']);
  const retained = model.unpackHistory(many);
  assert.equal(retained.length, 500);
  assert.equal(retained[0].time, many[100][0] / 1000);
});

test('bad or missing provider data is rejected instead of producing invented prices', () => {
  for (const history of [[], null, { code: -1121 }, ['invalid'],
    [[1700000000000, 'NaN', '2', '1', '1.5', '0']],
    [[1700000000000, '1.5', '1', '2', '1.5', '0']],
    [[1700000000000, '1.5', '2', '1', '1.5', '-1']],
    [[1700000000000, '1', '2', '.5', '1.5', '0'], [1700000000000, '1', '2', '.5', '1.5', '0']]]) {
    assert.throws(() => model.unpackHistory(history), /unavailable/);
  }
});

test('native raw and combined kline messages produce the same candle', () => {
  const expected = { time: 1700000000, open: 25000, high: 26000, low: 24000, close: 25500, volume: 100 };
  assert.deepEqual(model.unpackKline(exampleKline(), 'BTCUSDT', '1h'), expected);
  assert.deepEqual(model.unpackKline({ stream: 'btcusdt@kline_1h', data: exampleKline() }, 'BTCUSDT', '1h'), expected);
  assert.equal(model.unpackKline(exampleKline(), 'ETHUSDT', '1h'), null);
  assert.equal(model.unpackKline(exampleKline(), 'BTCUSDT', '4h'), null);
  assert.equal(model.unpackKline(exampleKline({ c: 'Infinity' }), 'BTCUSDT', '1h'), null);
  assert.equal(model.unpackKline({ result: null, id: 1 }, 'BTCUSDT', '1h'), null);
});

test('combined mini-tickers validate supported symbol and finite current price', () => {
  const ticker = { e: '24hrMiniTicker', E: 1700000100000, s: 'ETHUSDT', c: '1800.25' };
  assert.deepEqual(model.unpackTicker({ stream: 'ethusdt@miniTicker', data: ticker }),
    { symbol: 'ETHUSDT', price: 1800.25, eventTime: 1700000100000 });
  for (const value of [null, {}, { ...ticker, e: 'error' }, { ...ticker, s: 'UNKNOWN' },
    { ...ticker, c: '-1' }, { ...ticker, c: 'NaN' }, { ...ticker, E: 0 }]) {
    assert.equal(model.unpackTicker(value), null);
  }
});

test('locally stored alerts reject malformed or injected fields', () => {
  assert.deepEqual(model.canonicalAlert({ ...exampleAlert(), html: '<script>' }), exampleAlert());
  for (const value of [null, [], {}, exampleAlert({ id: '<img>' }), exampleAlert({ price: '25000' }),
    exampleAlert({ price: Infinity }), exampleAlert({ direction: 'execute' }), exampleAlert({ hit: 'yes' }),
    exampleAlert({ symbol: 'INVALID' }), exampleAlert({ createdAt: -1 })]) {
    assert.throws(() => model.canonicalAlert(value), /invalidInput/);
  }
});

test('alerts trigger at inclusive thresholds only for the received market and only once', () => {
  const originals = [exampleAlert(), exampleAlert({ id: 'below', price: 25000, direction: 'below' }),
    exampleAlert({ id: 'higher', price: 30000 }), exampleAlert({ id: 'other', symbol: 'ETHUSDT', price: 1000 })];
  const first = model.evaluateAlerts(originals, 'BTCUSDT', 25000, 1700000100000);
  assert.deepEqual(first.triggered.map((a) => a.id), ['alert_1', 'below']);
  assert.equal(first.alerts.find((a) => a.id === 'higher').hit, false);
  assert.equal(first.alerts.find((a) => a.id === 'other').hit, false);
  assert.equal(originals[0].hit, false);
  assert.equal(first.triggered[0].observedPrice, 25000);
  assert.equal(first.triggered[0].triggeredAt, 1700000100000);
  const repeated = model.evaluateAlerts(first.alerts, 'BTCUSDT', 25000, 1700000102000);
  assert.equal(repeated.triggered.length, 0);
  assert.equal(repeated.alerts[0].triggeredAt, 1700000100000);
});

test('invalid price events leave pending alerts unchanged', () => {
  const original = [exampleAlert()];
  for (const [symbol, price, time] of [['BTCUSDT', NaN, 1700000100000], ['BTCUSDT', -1, 1700000100000],
    ['UNKNOWN', 30000, 1700000100000], ['BTCUSDT', 30000, 0]]) {
    const result = model.evaluateAlerts(original, symbol, price, time);
    assert.equal(result.alerts, original);
    assert.deepEqual(result.triggered, []);
  }
});

test('an event from before alert creation cannot retroactively trigger it', () => {
  const alert = exampleAlert({ createdAt: 1700000100000 });
  assert.equal(model.evaluateAlerts([alert], 'BTCUSDT', 30000, 1700000099999).triggered.length, 0);
  assert.equal(model.evaluateAlerts([alert], 'BTCUSDT', 30000, 1700000100001).triggered.length, 1);
});

// DOM/network fixtures below exercise the real application script. They do not claim
// pixel rendering or browser layout coverage, and never contact a live provider.
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const crypto = require('node:crypto');
const pagePath = path.resolve(__dirname, '../pages');
const pageHTML = fs.readFileSync(path.join(pagePath, 'index.html'), 'utf8');
const pageScript = fs.readFileSync(path.join(pagePath, 'app.js'), 'utf8');

function makeBrowser(storage = new Map()) {
  class Element {
    constructor(tag = 'div', attributes = {}) {
      this.tag = tag; this.attributes = attributes; this.value = attributes.value || '';
      this.textContent = ''; this.children = []; this.options = []; this.dataset = {};
      this.disabled = false; this.hidden = false; this.style = {}; this.files = [];
      this.clientWidth = 900; this.clientHeight = 420; this.parentElement = {};
      for (const key of Object.keys(attributes)) if (key.startsWith('data-')) this.dataset[key.slice(5)] = attributes[key];
      const classes = new Set();
      this.classList = { toggle: (name, on) => { if (on) classes.add(name); else classes.delete(name); }, contains: (name) => classes.has(name) };
    }
    setAttribute(key, value) { this.attributes[key] = value; }
    hasAttribute(key) { return Object.hasOwn(this.attributes, key); }
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = [...children]; this.options = []; if (this.tag === 'select') this.value = ''; }
    add(option) { this.options.push(option); if (!this.value) this.value = option.value; }
    click() { return this.onclick?.(); }
    remove() { this.removed = true; }
    getContext() { return new Proxy({}, { get: (target, key) => target[key] || (() => {}), set: (target, key, value) => { target[key] = value; return true; } }); }
    getBoundingClientRect() { return { left: 0, top: 0, width: this.clientWidth, height: this.clientHeight }; }
    reportValidity() { return true; }
  }
  const nodes = [], byId = {};
  for (const match of pageHTML.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*)>/g)) {
    const attrs = {};
    for (const part of match[2].matchAll(/([a-zA-Z-]+)(?:="([^"]*)")?/g)) attrs[part[1]] = part[2] || '';
    const element = new Element(match[1], attrs); nodes.push(element); if (attrs.id) byId[attrs.id] = element;
  }
  byId.kind.value = 'Candlestick'; byId.tool.value = 'None'; byId.direction.value = 'above';
  const document = { documentElement: { lang: 'ar', dir: 'rtl' }, body: new Element('body'),
    getElementById: (id) => byId[id], createElement: (tag) => new Element(tag),
    querySelectorAll: (selector) => nodes.filter((node) => node.hasAttribute(selector.slice(1, -1))) };
  const state = { now: 1796675646000, marketFail: false, storageFail: false, fetches: [], timers: new Map(), sockets: [], blobs: [], confirmations: true };
  let nextTimer = 0;
  const timer = (fn, ms) => { const id = ++nextTimer; state.timers.set(id, { fn, ms }); return id; };
  const clearTimer = (id) => state.timers.delete(id);
  const localStorage = { getItem: (key) => storage.get(key) || null, setItem: (key, value) => {
    if (state.storageFail) throw new Error('Storage disabled'); storage.set(key, value);
  } };
  class ClockDate extends Date { constructor(...args) { super(...(args.length ? args : [state.now])); } static now() { return state.now; } }
  class LocalURL extends URL { static createObjectURL(blob) { state.blobs.push(blob); return 'blob:test-' + state.blobs.length; } static revokeObjectURL() {} }
  class Socket {
    constructor(url) { this.url = url; this.closed = false; state.sockets.push(this); }
    close() { this.closed = true; this.onclose?.(); }
    message(value) { this.onmessage?.({ data: typeof value === 'string' ? value : JSON.stringify(value) }); }
  }
  const history = Array.from({ length: 100 }, (_, index) => [
    Math.floor(state.now / 3600000) * 3600000 - (99 - index) * 3600000,
    '25000', '26000', '24000', '25500', '100',
  ]);
  async function fetch(url, options) {
    state.fetches.push({ url, options });
    return { ok: !state.marketFail, status: state.marketFail ? 451 : 200, json: async () => state.marketFail ? { message: 'Unavailable' } : history };
  }
  const listeners = {};
  const context = vm.createContext({
    TurboModel: model, document, localStorage, Date: ClockDate, URL: LocalURL, Blob, crypto,
    window: { devicePixelRatio: 1, confirm: () => state.confirmations, addEventListener: (name, fn) => { listeners[name] = fn; } },
    Option: function Option(text, value) { this.textContent = text; this.value = value; },
    ResizeObserver: class { constructor(fn) { this.fn = fn; } observe() { this.fn(); } },
    requestAnimationFrame: (fn) => setImmediate(fn), WebSocket: Socket, fetch, AbortController,
    setTimeout: timer, clearTimeout: clearTimer, console,
  });
  vm.runInContext(pageScript, context, { filename: 'pages/app.js' });
  return { state, byId, document, nodes, storage, context, listeners,
    evaluate: (source) => vm.runInContext(source, context),
    flush: async () => { for (let count = 0; count < 8; count++) await new Promise(setImmediate); },
    close: () => listeners.pagehide(),
    ticker: () => state.sockets.findLast((socket) => !socket.closed && socket.url.includes('/stream?')),
    kline: () => state.sockets.findLast((socket) => !socket.closed && socket.url.includes('/ws/')),
  };
}

test('browser startup, local layout/watchlist/language persistence and JSON export', async () => {
  const browser = makeBrowser();
  try {
    await browser.flush();
    assert.equal(browser.document.documentElement.dir, 'rtl');
    assert.equal(browser.byId.save.disabled, false);
    assert.equal(browser.byId['chart-empty'].hidden, true);
    assert(browser.state.fetches.every((request) => request.url.startsWith('https://data-api.binance.vision/api/v3/klines?')));
    assert.equal(browser.state.fetches[0].options.credentials, 'omit');
    assert.equal(browser.byId.email, undefined);
    browser.byId.lang.onclick();
    browser.byId['layout-name'].value = 'My analysis';
    browser.byId.ma.onclick();
    await browser.byId.save.onclick();
    assert.equal(JSON.parse(browser.storage.get('turbocharts-pages-layouts-v1'))[0].layout.ma, true);
    browser.byId.symbol.value = 'XRPUSDT'; browser.byId.symbol.onchange(); await browser.flush();
    browser.byId.addwatch.onclick();
    assert(JSON.parse(browser.storage.get('turbocharts-pages-watchlist-v1')).includes('XRPUSDT'));
    await browser.byId.export.onclick();
    const exported = JSON.parse(await browser.state.blobs[0].text());
    assert.equal(exported.format, 'turbocharts-layout');
    assert.equal(exported.version, 1);
    assert.equal(exported.layout.symbol, 'XRPUSDT');
    browser.close();
    const restarted = makeBrowser(browser.storage);
    try {
      await restarted.flush();
      assert.equal(restarted.document.documentElement.dir, 'ltr');
      assert.equal(restarted.byId['layout-list'].value, 'My analysis');
      await restarted.byId.restore.onclick();
      assert.equal(restarted.byId.symbol.value, 'BTCUSDT');
      assert.equal(restarted.evaluate('ma'), true);
      assert(restarted.evaluate('watchlist.includes("XRPUSDT")'));
    } finally { restarted.close(); }
  } finally { browser.close(); }
});

test('malformed and oversized JSON imports preserve the active analysis; valid import round-trips', async () => {
  const browser = makeBrowser();
  try {
    await browser.flush(); browser.byId.lang.onclick();
    const before = JSON.stringify(browser.evaluate('currentLayout()'));
    for (const text of ['not-json', 'null', '{"format":"other","version":1}', JSON.stringify({ format: 'turbocharts-layout', version: 1, name: 'Bad', layout: { symbol: 'INVALID' } })]) {
      browser.byId['import-file'].files = [{ size: text.length, text: async () => text }];
      await browser.byId['import-file'].onchange();
      assert.equal(JSON.stringify(browser.evaluate('currentLayout()')), before);
      assert.match(browser.byId.notice.textContent, /invalid|incompatible/);
    }
    browser.byId['import-file'].files = [{ size: 1000001, text: async () => { throw new Error('Must not read oversized input'); } }];
    await browser.byId['import-file'].onchange();
    assert.equal(JSON.stringify(browser.evaluate('currentLayout()')), before);
    assert.match(browser.byId.notice.textContent, /1 MB/);
    const payload = JSON.stringify({ format: 'turbocharts-layout', version: 1, name: 'Imported', layout: { ...exampleLayout(), symbol: 'ETHUSDT' } });
    browser.byId['import-file'].files = [{ size: payload.length, text: async () => payload }];
    await browser.byId['import-file'].onchange();
    assert.equal(browser.byId.symbol.value, 'ETHUSDT');
    assert.equal(browser.byId['layout-name'].value, 'Imported');
    assert.equal(browser.storage.has('turbocharts-pages-layouts-v1'), false);
    await browser.byId.save.onclick();
    assert.equal(JSON.parse(browser.storage.get('turbocharts-pages-layouts-v1'))[0].layout.symbol, 'ETHUSDT');
  } finally { browser.close(); }
});

test('browser alerts persist, ignore stale events and stop processing after pagehide', async () => {
  const browser = makeBrowser();
  try {
    await browser.flush();
    browser.byId.target.value = '25000';
    browser.byId['alert-form'].onsubmit({ preventDefault() {} }); await browser.flush();
    const saved = JSON.parse(browser.storage.get('turbocharts-pages-alerts-v1'));
    assert.equal(saved.length, 1); assert.equal(saved[0].hit, false);
    // History at 25500 did not trigger the newly created alert.
    const ticker = browser.ticker();
    const send = (symbol, price, eventTime) => ticker.message({ stream: symbol.toLowerCase() + '@miniTicker', data: { e: '24hrMiniTicker', E: eventTime, s: symbol, c: String(price) } });
    send('BTCUSDT', 30000, browser.state.now - 61000);
    send('ETHUSDT', 30000, browser.state.now);
    assert.equal(browser.evaluate('currentAlerts[0].hit'), false);
    browser.state.now += 2000; send('BTCUSDT', 25000, browser.state.now);
    assert.equal(JSON.parse(browser.storage.get('turbocharts-pages-alerts-v1'))[0].hit, true);
    browser.byId.target.value = '30000'; browser.byId['alert-form'].onsubmit({ preventDefault() {} }); await browser.flush();
    browser.close();
    browser.state.now += 2000; send('BTCUSDT', 35000, browser.state.now);
    const final = JSON.parse(browser.storage.get('turbocharts-pages-alerts-v1'));
    assert.equal(final[1].hit, false);
    assert(browser.state.sockets.every((socket) => socket.closed));
    const restarted = makeBrowser(browser.storage);
    try { await restarted.flush(); assert.equal(restarted.evaluate('currentAlerts.length'), 2); assert.equal(restarted.evaluate('currentAlerts[1].hit'), false); }
    finally { restarted.close(); }
  } finally { browser.close(); }
});

test('local alert/layout caps and storage failures are surfaced without losing saved state', async () => {
  const browser = makeBrowser();
  try {
    await browser.flush(); browser.byId.lang.onclick();
    browser.byId.target.value = '90000';
    for (let i = 0; i < 30; i++) { browser.byId['alert-form'].onsubmit({ preventDefault() {} }); await browser.flush(); }
    browser.byId['alert-form'].onsubmit({ preventDefault() {} }); await browser.flush();
    assert.equal(browser.evaluate('currentAlerts.length'), 30);
    assert.match(browser.byId.notice.textContent, /30 active/);
    for (let i = 0; i < 20; i++) { browser.byId['layout-name'].value = 'Layout ' + i; await browser.byId.save.onclick(); }
    browser.byId['layout-name'].value = 'Too many'; await browser.byId.save.onclick();
    assert.equal(browser.evaluate('layouts.length'), 20);
    assert.match(browser.byId.notice.textContent, /20 layouts/);
    const persisted = browser.storage.get('turbocharts-pages-layouts-v1');
    browser.byId['layout-name'].value = 'Layout 0'; browser.state.storageFail = true;
    await browser.byId.save.onclick();
    assert.equal(browser.storage.get('turbocharts-pages-layouts-v1'), persisted);
    assert.match(browser.byId.notice.textContent, /storage is unavailable/);
  } finally { browser.close(); }
});

test('provider errors show an unavailable state and retain no fabricated history', async () => {
  const browser = makeBrowser();
  try {
    await browser.flush();
    browser.state.marketFail = true; browser.byId.reload.onclick(); await browser.flush();
    assert.equal(browser.evaluate('data.length'), 0);
    assert.equal(browser.byId['market-status'].dataset.state, 'error');
    assert.equal(browser.byId['chart-empty'].hidden, false);
    browser.state.marketFail = false; browser.byId.reload.onclick(); await browser.flush();
    assert.equal(browser.evaluate('data.length'), 100);
    assert.equal(browser.byId['chart-empty'].hidden, true);
    for (const node of browser.nodes.filter((element) => element.hasAttribute('data-i18n'))) {
      assert(browser.evaluate('Object.hasOwn(translations.en, ' + JSON.stringify(node.dataset.i18n) + ')'));
      assert(browser.evaluate('Object.hasOwn(translations.ar, ' + JSON.stringify(node.dataset.i18n) + ')'));
    }
  } finally { browser.close(); }
});
