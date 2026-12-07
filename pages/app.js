'use strict';

const $ = (id) => document.getElementById(id);
const chart = $('chart');
const { SYMBOLS: symbols, INTERVALS: intervals, KINDS: kinds, DRAWING_TYPES: drawingTypes,
  canonicalLayout, validCandle, unpackHistory, unpackKline, unpackTicker, canonicalAlert, evaluateAlerts } = TurboModel;
const REST_ORIGIN = 'https://data-api.binance.vision';
const STREAM_ORIGIN = 'wss://data-stream.binance.vision:443';
const STORE = { language: 'turbocharts-pages-language-v1', watchlist: 'turbocharts-pages-watchlist-v1', layouts: 'turbocharts-pages-layouts-v1', alerts: 'turbocharts-pages-alerts-v1' };
const translations = {
  ar: {
    browserMode: 'نسخة المتصفح', heading: 'مساحة لتحليلك.', subtitle: 'شارتات العملات الرقمية، بهوية مستقلة وكود مفتوح.', source: 'Binance · بيانات عامة',
    asset: 'الأصل', timeframe: 'الإطار الزمني', chartType: 'نوع الشارت', Candlestick: 'شموع', Line: 'خط', Bar: 'أعمدة', 'Heikin Ashi': 'هيكن آشي',
    retry: 'تحديث الاتصال', loading: 'جاري تحميل بيانات السوق…', drawing: 'أداة الرسم', None: 'المؤشر', Trend: 'خط اتجاه', Rectangle: 'مستطيل', Fibonacci: 'فيبوناتشي', Channel: 'قناة موازية تقريبية',
    clear: 'مسح الرسم', zoomIn: 'تكبير +', zoomOut: 'تصغير −', save: 'حفظ محلي', restore: 'استرجاع', saveHint: 'الحفظ في هذا المتصفح؛ نزّل نسخة للاحتفاظ بها.',
    watchlist: 'قائمة المتابعة', add: '+ إضافة', localWatch: 'محفوظة على هذا المتصفح فقط.', alerts: 'تنبيهات الأسعار', refresh: 'إعادة الاتصال',
    alertsHint: 'تراقب الأسعار أثناء فتح الصفحة واتصالها بالمصدر. تظهر هنا فقط، ولا تعمل بعد إغلاق الصفحة.', target: 'السعر المستهدف', condition: 'الشرط', above: 'أعلى من أو يساوي', below: 'أقل من أو يساوي', setAlert: 'إضافة تنبيه للأصل الحالي',
    footer: 'TurboCharts · مشروع مفتوح المصدر بترخيص MIT', limits: 'البيانات من Binance مباشرة. قد يقيّد المصدر الوصول حسب موقعك. التنبيهات المحلية تحتاج صفحة مفتوحة واتصالًا نشطًا، وقد يؤخّرها المتصفح في الخلفية.',
    feed: 'متصل · بث مباشر من المصدر', connecting: 'جاري تحميل البيانات…', reconnecting: 'الاتصال متوقف · إعادة المحاولة تلقائيًا', unavailable: 'تعذّر الوصول لبيانات السوق. قد يكون المصدر غير متاح في منطقتك؛ سنحاول مجددًا.', historical: 'تم تحميل الشموع · انتظار البث',
    updated: 'آخر تحديث: ', pickFirst: 'اختَر النقطة الأولى على الشارت.', pickSecond: 'اختَر النقطة الثانية.', removed: 'حُذف التنبيه من هذا المتصفح.', saved: 'حُفظ التخطيط على هذا المتصفح.', restored: 'استُرجع التخطيط.',
    noLayout: 'لا توجد تخطيطات محفوظة.', invalidLayout: 'ملف التحليل غير صالح أو غير متوافق.', alertAdded: 'أُضيف تنبيه محلي. يعمل ما دامت الصفحة مفتوحة ومتصلة.', pending: 'قيد المراقبة أثناء الاتصال', triggered: 'تحقق الشرط',
    noAlerts: 'لا توجد تنبيهات محلية.', delete: 'حذف', removeWatch: 'حذف من قائمة المتابعة', chartLabel: 'شارت السعر وحجم التداول', invalidInput: 'راجع الحقول المطلوبة وقيمها.',
    requestFailed: 'تعذّر إتمام العملية. حاول مرة أخرى.', network: 'تعذّر الاتصال بالمصدر. تحقّق من اتصالك وأعد المحاولة.', timeout: 'لم يستجب مصدر البيانات. أعد المحاولة.',
    tooManyMarks: 'وصلت إلى 100 رسم. امسح الرسومات لإضافة غيرها.', minute: 'د', hour: 'س', day: 'يوم', week: 'أسبوع', watchAdded: 'أُضيف الأصل لقائمة المتابعة.',
    localTitle: 'تحليلاتك على جهازك', localDescription: 'التخطيطات وقائمة المتابعة والتنبيهات محفوظة في هذا المتصفح، بدون حساب. مسح بيانات المتصفح يزيلها؛ نزّل نسخة JSON من تحليلك.',
    layoutName: 'اسم التخطيط', layoutNameHint: 'تحليل جديد', savedLayouts: 'التخطيطات المحفوظة', export: 'تنزيل التحليل JSON', import: 'استيراد تحليل', exported: 'جُهّز ملف التحليل للتنزيل.', imported: 'استُورد التحليل؛ اضغط حفظ للاحتفاظ به في المتصفح.',
    layoutDeleted: 'حُذف التخطيط المحلي.', storageUnavailable: 'تعذّر الحفظ في المتصفح. استخدم تنزيل التحليل للاحتفاظ بنسخة.', tooManyLayouts: 'يمكن حفظ 20 تخطيطًا. احذف أحدها أو استخدم اسمًا موجودًا لتحديثه.', overwriteLayout: 'يوجد تخطيط بهذا الاسم. هل تريد تحديثه؟',
    confirmDeleteLayout: 'هل تريد حذف هذا التخطيط من المتصفح؟', alertLimit: 'الحد الأقصى 30 تنبيهًا نشطًا و100 تنبيه محفوظ. احذف بعض التنبيهات أولًا.', alertLive: 'المراقبة متصلة · الصفحة الحالية فقط', alertConnecting: 'جاري الاتصال ببث التنبيهات…', alertOffline: 'المراقبة متوقفة · إعادة الاتصال تلقائيًا',
    alertHit: 'تحقق تنبيه محلي: ', observed: 'السعر المرصود: ', noSymbol: 'لا توجد أصول في القائمة.', fileTooLarge: 'حجم ملف التحليل يجب أن يكون أقل من 1 ميجابايت.',
  },
  en: {
    browserMode: 'BROWSER EDITION', heading: 'Space for your analysis.', subtitle: 'Independent, open-source cryptocurrency charts.', source: 'Binance · public market data',
    asset: 'Asset', timeframe: 'Timeframe', chartType: 'Chart type', Candlestick: 'Candlestick', Line: 'Line', Bar: 'Bar', 'Heikin Ashi': 'Heikin Ashi',
    retry: 'Reconnect', loading: 'Loading market data…', drawing: 'Drawing tool', None: 'Cursor', Trend: 'Trend line', Rectangle: 'Rectangle', Fibonacci: 'Fibonacci', Channel: 'Approx. parallel channel',
    clear: 'Clear drawings', zoomIn: 'Zoom +', zoomOut: 'Zoom −', save: 'Save locally', restore: 'Restore', saveHint: 'Saved in this browser. Download a copy to keep it.',
    watchlist: 'Watchlist', add: '+ Add', localWatch: 'Saved in this browser only.', alerts: 'Price alerts', refresh: 'Reconnect',
    alertsHint: 'Monitors prices while this page is open and connected. Alerts appear here only and stop when you close the page.', target: 'Target price', condition: 'Condition', above: 'At or above', below: 'At or below', setAlert: 'Add alert for current asset',
    footer: 'TurboCharts · Open source under the MIT license', limits: 'Data comes directly from Binance; regional access restrictions can apply. Local alerts need an open, connected page, and background browser tabs may be delayed.',
    feed: 'Connected · native market stream', connecting: 'Loading market data…', reconnecting: 'Disconnected · retrying automatically', unavailable: 'Market data cannot be reached. The provider may be unavailable in your region. Retrying automatically.', historical: 'Candles loaded · awaiting stream',
    updated: 'Updated: ', pickFirst: 'Select the first point on the chart.', pickSecond: 'Select the second point.', removed: 'Alert deleted from this browser.', saved: 'Layout saved in this browser.', restored: 'Layout restored.',
    noLayout: 'No saved layouts.', invalidLayout: 'The analysis file is invalid or incompatible.', alertAdded: 'Local alert created. It runs while this page is open and connected.', pending: 'Monitoring while connected', triggered: 'Condition met',
    noAlerts: 'No local alerts.', delete: 'Delete', removeWatch: 'Remove from watchlist', chartLabel: 'Price and trading volume chart', invalidInput: 'Check the required fields and values.',
    requestFailed: 'The action could not be completed. Try again.', network: 'Could not reach the data provider. Check your connection and retry.', timeout: 'The data provider did not respond. Try again.',
    tooManyMarks: 'You have 100 drawings. Clear them before adding more.', minute: 'm', hour: 'h', day: 'day', week: 'week', watchAdded: 'Asset added to your watchlist.',
    localTitle: 'Your analysis, on your device', localDescription: 'Layouts, watchlist, and alerts are stored in this browser without an account. Clearing browser data removes them; download a JSON copy of your analysis.',
    layoutName: 'Layout name', layoutNameHint: 'New analysis', savedLayouts: 'Saved layouts', export: 'Download analysis JSON', import: 'Import analysis', exported: 'Your analysis file is ready to download.', imported: 'Analysis imported. Save it to keep it in this browser.',
    layoutDeleted: 'Local layout deleted.', storageUnavailable: 'Browser storage is unavailable. Download your analysis to keep a copy.', tooManyLayouts: 'Up to 20 layouts can be saved. Delete one or update an existing name.', overwriteLayout: 'A layout with this name exists. Replace it?',
    confirmDeleteLayout: 'Delete this layout from this browser?', alertLimit: 'Up to 30 active alerts and 100 saved alerts. Delete some alerts first.', alertLive: 'Monitoring connected · current page only', alertConnecting: 'Connecting alert stream…', alertOffline: 'Monitoring stopped · reconnecting automatically',
    alertHit: 'Local alert triggered: ', observed: 'Observed price: ', noSymbol: 'Your watchlist is empty.', fileTooLarge: 'The analysis file must be smaller than 1 MB.',
  },
};

function readLocal(key, fallback) {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; }
  catch { return fallback; }
}
function writeLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { return false; }
}
let language = readLocal(STORE.language, 'ar') === 'en' ? 'en' : 'ar';
let watchlist = readLocal(STORE.watchlist, ['BTCUSDT', 'ETHUSDT', 'SOLUSDT']);
watchlist = Array.isArray(watchlist) ? [...new Set(watchlist.filter((s) => symbols.includes(s)))] : ['BTCUSDT', 'ETHUSDT', 'SOLUSDT'];
let layouts = readLocal(STORE.layouts, []);
layouts = Array.isArray(layouts) ? layouts.slice(0, 20).flatMap((entry) => {
  try { if (!entry || typeof entry.name !== 'string' || !entry.name.trim() || entry.name.length > 80) return []; return [{ name: entry.name.trim(), layout: canonicalLayout(entry.layout) }]; }
  catch { return []; }
}) : [];
let currentAlerts = readLocal(STORE.alerts, []);
currentAlerts = Array.isArray(currentAlerts) ? currentAlerts.slice(0, 100).flatMap((entry) => { try { return [canonicalAlert(entry)]; } catch { return []; } }) : [];
let data = [], socket = null, tickerSocket = null, count = 100, ma = false;
let marks = [], first = null, geo = null, hover = null, version = 0, tickerVersion = 0;
let retryTimer, retryDelay = 2000, noticeTimer, drawFrame, staleTimer, tickerRetryTimer, tickerStaleTimer, tickerRetryDelay = 2000, historyController;
let feedKey = 'connecting', feedState = '', updatedAt = null, tickerKey = 'alertConnecting', tickerState = '';
const latestPrices = new Map();
const t = (key) => translations[language][key] || key;

function formatPrice(value) {
  return Number(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: value < 1 ? 8 : value < 10 ? 4 : 2 });
}
function notice(key, error = false, suffix = '') {
  clearTimeout(noticeTimer);
  $('notice').textContent = t(key) + suffix;
  $('notice').classList.toggle('error', error);
  $('notice').hidden = false;
  noticeTimer = setTimeout(() => { $('notice').hidden = true; }, error ? 12000 : 7000);
}
function setFeed(key, state = '') {
  feedKey = key; feedState = state;
  $('market-status').textContent = t(key); $('market-status').dataset.state = state;
  $('chart-empty').textContent = t(data.length ? 'loading' : key === 'connecting' ? 'loading' : 'unavailable');
  $('chart-empty').hidden = data.length > 0;
  $('updated').textContent = updatedAt ? t('updated') + updatedAt.toLocaleTimeString(language === 'ar' ? 'ar-EG' : 'en-GB') : '';
}
function setTickerStatus(key, state = '') {
  tickerKey = key; tickerState = state;
  $('alerts-status').textContent = t(key); $('alerts-status').dataset.state = state;
}
function renderLanguage() {
  document.documentElement.lang = language; document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.placeholder); });
  $('lang').textContent = language === 'ar' ? 'English' : 'العربية'; $('chart').setAttribute('aria-label', t('chartLabel'));
  for (const option of $('interval').options) {
    const value = option.value, unit = value.endsWith('m') ? 'minute' : value.endsWith('h') ? 'hour' : value.endsWith('d') ? 'day' : 'week';
    option.textContent = language === 'ar' ? value.slice(0, -1) + ' ' + t(unit) : value;
  }
  renderLayoutList(); renderWatchlist(); renderAlerts(); setFeed(feedKey, feedState); setTickerStatus(tickerKey, tickerState); drawingHint(); draw();
}
async function action(button, handler, successKey) {
  button.disabled = true;
  try { await handler(); if (successKey) notice(successKey); }
  catch (error) { notice(translations.en[error.message] ? error.message : 'requestFailed', true); }
  finally { button.disabled = false; renderLayoutButtons(); }
}
function scheduleRetry(v) {
  if (v !== version) return;
  clearTimeout(retryTimer); retryTimer = setTimeout(() => { if (v === version) load(false); }, retryDelay);
  retryDelay = Math.min(retryDelay * 2, 30000);
}
function armFeedTimeout(v) {
  clearTimeout(staleTimer);
  staleTimer = setTimeout(() => { if (v === version && socket) { setFeed('reconnecting', 'error'); socket.close(); } }, 30000);
}
async function load(clearData = true) {
  const v = ++version;
  clearTimeout(retryTimer); clearTimeout(staleTimer);
  if (historyController) historyController.abort();
  if (socket) { socket.onclose = null; socket.close(); socket = null; }
  geo = null; hover = null; first = null; drawingHint();
  if (clearData) { data = []; updatedAt = null; $('price').textContent = '—'; $('ohlc').textContent = ''; }
  const symbol = $('symbol').value, interval = $('interval').value;
  $('chart-title').textContent = symbol.replace('USDT', ' / USDT');
  renderWatchlist(); setFeed(clearData ? 'connecting' : 'reconnecting'); draw();
  const controller = new AbortController(); historyController = controller;
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const url = REST_ORIGIN + '/api/v3/klines?symbol=' + encodeURIComponent(symbol) + '&interval=' + encodeURIComponent(interval) + '&limit=500';
    const response = await fetch(url, { signal: controller.signal, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer' });
    if (!response.ok) throw new Error('unavailable');
    const candles = unpackHistory(await response.json());
    if (v !== version) return;
    data = candles; updatedAt = null; setFeed('historical'); draw();
    socket = new WebSocket(STREAM_ORIGIN + '/ws/' + symbol.toLowerCase() + '@kline_' + interval);
    socket.onopen = () => { if (v === version) armFeedTimeout(v); };
    socket.onmessage = (event) => {
      if (v !== version) return;
      let message; try { message = JSON.parse(event.data); } catch { return; }
      const candle = unpackKline(message, symbol, interval); if (!candle) return;
      const last = data.at(-1), duration = { '1m': 60, '5m': 300, '15m': 900, '1h': 3600, '4h': 14400, '1d': 86400, '1w': 604800 }[interval];
      if (last && candle.time > last.time + duration) { load(false); return; }
      if (candle.time === last?.time) data[data.length - 1] = candle;
      else if (!last || candle.time > last.time) data.push(candle);
      else return;
      data = data.slice(-500); updatedAt = new Date(Number(message.E) || Date.now()); retryDelay = 2000;
      armFeedTimeout(v); setFeed('feed', 'ok'); draw();
    };
    socket.onclose = () => { if (v === version) { setFeed('reconnecting', 'error'); scheduleRetry(v); } };
    socket.onerror = () => { if (v === version) setFeed('reconnecting', 'error'); };
  } catch {
    if (v !== version) return;
    setFeed('unavailable', 'error'); scheduleRetry(v);
  } finally { clearTimeout(timeout); if (historyController === controller) historyController = null; }
}
function connectTickers() {
  const v = ++tickerVersion;
  clearTimeout(tickerRetryTimer); clearTimeout(tickerStaleTimer);
  if (tickerSocket) { tickerSocket.onclose = null; tickerSocket.close(); tickerSocket = null; }
  latestPrices.clear(); setTickerStatus('alertConnecting');
  function reconnect() {
    if (v !== tickerVersion) return;
    setTickerStatus('alertOffline', 'error'); clearTimeout(tickerRetryTimer);
    tickerRetryTimer = setTimeout(() => { if (v === tickerVersion) connectTickers(); }, tickerRetryDelay);
    tickerRetryDelay = Math.min(30000, tickerRetryDelay * 2);
  }
  function watchdog() {
    clearTimeout(tickerStaleTimer);
    tickerStaleTimer = setTimeout(() => { if (v === tickerVersion && tickerSocket) { setTickerStatus('alertOffline', 'error'); tickerSocket.close(); } }, 30000);
  }
  try {
    const streams = symbols.map((symbol) => symbol.toLowerCase() + '@miniTicker').join('/');
    tickerSocket = new WebSocket(STREAM_ORIGIN + '/stream?streams=' + streams);
    tickerSocket.onopen = () => { if (v === tickerVersion) watchdog(); };
    tickerSocket.onmessage = (event) => {
      if (v !== tickerVersion) return;
      let message; try { message = JSON.parse(event.data); } catch { return; }
      const ticker = unpackTicker(message); if (!ticker) return;
      // Reject queued or replayed stale events; local alerts cannot fill gaps while the page slept.
      if (Date.now() - ticker.eventTime > 60000 || ticker.eventTime > Date.now() + 60000) return;
      const previous = latestPrices.get(ticker.symbol); if (previous && ticker.eventTime < previous.eventTime) return;
      latestPrices.set(ticker.symbol, ticker); tickerRetryDelay = 2000; watchdog(); setTickerStatus('alertLive', 'ok');
      checkAlerts(ticker.symbol, ticker.price, ticker.eventTime); renderWatchlist();
    };
    tickerSocket.onclose = reconnect;
    tickerSocket.onerror = () => { if (v === tickerVersion) setTickerStatus('alertOffline', 'error'); };
  } catch { reconnect(); }
}
function drawingHint() { $('drawing-hint').textContent = $('tool').value === 'None' ? '' : t(first ? 'pickSecond' : 'pickFirst'); }
function requestDraw() { if (!drawFrame) drawFrame = requestAnimationFrame(() => { drawFrame = null; draw(); }); }

function draw() {
  const width = chart.clientWidth, height = chart.clientHeight, ratio = Math.min(window.devicePixelRatio || 1, 2);
  if (width < 90 || height < 90) return;
  chart.width = Math.round(width * ratio); chart.height = Math.round(height * ratio);
  const ctx = chart.getContext('2d'); ctx.scale(ratio, ratio);
  if (!data.length) { geo = null; return; }
  const start = Math.max(0, data.length - count), raw = data.slice(start), kind = $('kind').value;
  let plotData = data;
  if (kind === 'Heikin Ashi') {
    plotData = []; data.forEach((c, i) => {
      const close = (c.open + c.high + c.low + c.close) / 4;
      const open = i ? (plotData[i - 1].open + plotData[i - 1].close) / 2 : (c.open + c.close) / 2;
      plotData.push({ ...c, open, close, high: Math.max(c.high, open, close), low: Math.min(c.low, open, close) });
    });
  }
  const visible = plotData.slice(start), plotWidth = width - 82, plotHeight = height - 82, top = 12;
  let low = Math.min(...visible.map((c) => c.low)), high = Math.max(...visible.map((c) => c.high));
  const padding = (high - low) * .12 || high * .01 || 1; low -= padding; high += padding;
  const step = plotWidth / raw.length, X = (i) => (i + .5) * step, Y = (p) => top + (high - p) / (high - low) * plotHeight;
  geo = { raw, plotWidth, plotHeight, step, low, high, top };
  ctx.font = '10px system-ui'; ctx.lineWidth = 1;
  for (let i = 0; i <= 5; i++) {
    const y = top + i * plotHeight / 5;
    ctx.strokeStyle = '#243040'; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(plotWidth, y); ctx.stroke();
    ctx.fillStyle = '#8da0b9'; ctx.fillText(formatPrice(high - i * (high - low) / 5), plotWidth + 6, y + 3);
  }
  const dateFormat = ['1d', '1w'].includes($('interval').value) ? { day: '2-digit', month: 'short' } : { hour: '2-digit', minute: '2-digit', hour12: false };
  for (let j = 0; j < 4; j++) {
    const i = Math.min(raw.length - 1, Math.floor(j * raw.length / 4));
    ctx.strokeStyle = '#1c2735'; ctx.beginPath(); ctx.moveTo(X(i), 0); ctx.lineTo(X(i), height - 23); ctx.stroke();
    ctx.fillStyle = '#8497af'; ctx.fillText(new Date(raw[i].time * 1000).toLocaleString('en-GB', dateFormat), X(i) + 2, height - 7);
  }
  const maxVolume = Math.max(...raw.map((c) => c.volume), 1);
  visible.forEach((c, i) => {
    const x = X(i); ctx.strokeStyle = ctx.fillStyle = c.close >= c.open ? '#4bdfb3' : '#ff8291';
    if (kind !== 'Line') {
      ctx.beginPath(); ctx.moveTo(x, Y(c.high)); ctx.lineTo(x, Y(c.low)); ctx.stroke();
      if (kind === 'Bar') { ctx.beginPath(); ctx.moveTo(x - step * .32, Y(c.open)); ctx.lineTo(x, Y(c.open)); ctx.moveTo(x, Y(c.close)); ctx.lineTo(x + step * .32, Y(c.close)); ctx.stroke(); }
      else ctx.fillRect(x - step * .3, Math.min(Y(c.open), Y(c.close)), Math.max(1, step * .6), Math.max(1, Math.abs(Y(c.open) - Y(c.close))));
    }
    const volumeHeight = c.volume / maxVolume * 36; ctx.globalAlpha = .35;
    ctx.fillRect(x - step * .3, height - 25 - volumeHeight, Math.max(1, step * .6), volumeHeight); ctx.globalAlpha = 1;
  });
  function line(values, color) {
    ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.beginPath();
    values.forEach((value, i) => { if (value === null) return; if (i === 0 || values[i - 1] === null) ctx.moveTo(X(i), Y(value)); else ctx.lineTo(X(i), Y(value)); });
    ctx.stroke(); ctx.lineWidth = 1;
  }
  if (kind === 'Line') line(raw.map((c) => c.close), '#4bdfb3');
  if (ma) line(raw.map((c, i) => { const n = start + i; return n < 19 ? null : data.slice(n - 19, n + 1).reduce((sum, a) => sum + a.close, 0) / 20; }), '#f2c56a');
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, plotWidth, top + plotHeight); ctx.clip();
  for (const mark of marks) {
    const i1 = raw.findIndex((c) => c.time === mark.a.t), i2 = raw.findIndex((c) => c.time === mark.b.t);
    if (i1 < 0 || i2 < 0) continue;
    const x1 = X(i1), x2 = X(i2), y1 = Y(mark.a.p), y2 = Y(mark.b.p);
    ctx.strokeStyle = '#a5b4fc'; ctx.fillStyle = '#a5b4fc';
    if (mark.type === 'Rectangle') {
      ctx.globalAlpha = .1; ctx.fillRect(x1, y1, x2 - x1, y2 - y1); ctx.globalAlpha = 1; ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
    } else if (mark.type === 'Fibonacci') {
      for (const r of [0, .236, .382, .5, .618, .786, 1]) { const y = y1 + (y2 - y1) * r; ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke(); ctx.fillText(String(r), Math.min(x1, x2) + 3, y - 3); }
    } else {
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
      if (mark.type === 'Channel') { const offset = Math.max(Math.abs(mark.a.p - mark.b.p) * .25, mark.a.p * .005); ctx.moveTo(x1, Y(mark.a.p - offset)); ctx.lineTo(x2, Y(mark.b.p - offset)); }
      ctx.stroke();
    }
  }
  if (first) {
    const i = raw.findIndex((c) => c.time === first.t); if (i >= 0) { ctx.fillStyle = '#f2c56a'; ctx.beginPath(); ctx.arc(X(i), Y(first.p), 4, 0, 2 * Math.PI); ctx.fill(); }
  }
  if (hover && hover.x < plotWidth) {
    ctx.strokeStyle = '#667b94'; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(hover.x, 0); ctx.lineTo(hover.x, top + plotHeight); ctx.moveTo(0, hover.y); ctx.lineTo(plotWidth, hover.y); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.restore();
  const last = data.at(-1), viewed = hover ? raw[Math.max(0, Math.min(raw.length - 1, Math.floor(hover.x / step)))] : last;
  $('price').textContent = formatPrice(last.close);
  $('ohlc').textContent = 'O ' + formatPrice(viewed.open) + '   H ' + formatPrice(viewed.high) + '   L ' + formatPrice(viewed.low) + '   C ' + formatPrice(viewed.close);
}
function renderWatchlist() {
  $('watchlist').replaceChildren();
  if (!watchlist.length) { const row = document.createElement('li'); row.textContent = t('noSymbol'); row.className = 'muted small'; $('watchlist').append(row); }
  for (const symbol of watchlist) {
    const row = document.createElement('li'), button = document.createElement('button'), name = document.createElement('span'), quote = document.createElement('small'), remove = document.createElement('button');
    button.type = remove.type = 'button'; name.textContent = symbol.replace('USDT', ' / USDT');
    const ticker = latestPrices.get(symbol); quote.textContent = ticker && Date.now() - ticker.eventTime < 60000 ? formatPrice(ticker.price) : '—';
    button.append(name, quote); button.classList.toggle('selected', symbol === $('symbol').value);
    button.onclick = () => { if ($('symbol').value !== symbol) { $('symbol').value = symbol; changeMarket(); } };
    remove.className = 'remove'; remove.textContent = '×'; remove.setAttribute('aria-label', t('removeWatch') + ' ' + symbol);
    remove.onclick = () => { watchlist = watchlist.filter((s) => s !== symbol); if (!writeLocal(STORE.watchlist, watchlist)) notice('storageUnavailable', true); renderWatchlist(); };
    row.append(button, remove); $('watchlist').append(row);
  }
}
function renderAlerts() {
  $('alerts').replaceChildren();
  if (!currentAlerts.length) { const row = document.createElement('li'); row.textContent = t('noAlerts'); row.className = 'muted'; $('alerts').append(row); return; }
  for (const alert of [...currentAlerts].reverse()) {
    const row = document.createElement('li'), text = document.createElement('span'), state = document.createElement('small'), remove = document.createElement('button');
    text.className = 'alert-description'; text.textContent = alert.symbol + ' ' + (alert.direction === 'above' ? '≥' : '≤') + ' ' + formatPrice(alert.price); text.dir = 'ltr';
    state.textContent = t(alert.hit ? 'triggered' : 'pending');
    if (alert.hit && alert.triggeredAt && alert.observedPrice) state.textContent += ' · ' + new Date(alert.triggeredAt).toLocaleString(language === 'ar' ? 'ar-EG' : 'en-GB') + ' · ' + t('observed') + formatPrice(alert.observedPrice);
    text.append(state); row.classList.toggle('hit', Boolean(alert.hit));
    remove.type = 'button'; remove.className = 'quiet'; remove.textContent = t('delete');
    remove.onclick = () => {
      const remaining = currentAlerts.filter((a) => a.id !== alert.id);
      if (!writeLocal(STORE.alerts, remaining)) { notice('storageUnavailable', true); return; }
      currentAlerts = remaining; renderAlerts(); notice('removed');
    };
    row.append(text, remove); $('alerts').append(row);
  }
}
function checkAlerts(symbol, price, eventTime) {
  const result = evaluateAlerts(currentAlerts, symbol, price, eventTime);
  if (!result.triggered.length) return;
  currentAlerts = result.alerts;
  const stored = writeLocal(STORE.alerts, currentAlerts);
  renderAlerts();
  notice('alertHit', false, result.triggered.map((alert) => alert.symbol + ' ' + formatPrice(alert.price)).join(' · '));
  if (!stored) setTimeout(() => notice('storageUnavailable', true), 7500);
}
function renderLayoutButtons() {
  const available = layouts.length > 0;
  $('restore').disabled = !available; $('delete-layout').disabled = !available; $('layout-list').disabled = !available;
}
function renderLayoutList(selectedName) {
  const previous = selectedName || $('layout-list').value;
  $('layout-list').replaceChildren();
  if (!layouts.length) $('layout-list').add(new Option(t('noLayout'), ''));
  for (const entry of layouts) $('layout-list').add(new Option(entry.name, entry.name));
  if (layouts.some((entry) => entry.name === previous)) $('layout-list').value = previous;
  renderLayoutButtons();
}
function currentLayout() {
  return canonicalLayout({ symbol: $('symbol').value, interval: $('interval').value, kind: $('kind').value, marks, count, ma });
}
function restoreLayout(value) {
  const layout = canonicalLayout(value);
  $('symbol').value = layout.symbol; $('interval').value = layout.interval; $('kind').value = layout.kind;
  count = layout.count; ma = layout.ma; marks = layout.marks; first = null; hover = null; geo = null;
  $('ma').setAttribute('aria-pressed', String(ma));
}
function saveLayout() {
  const name = $('layout-name').value.trim().slice(0, 80) || 'Default';
  const existing = layouts.findIndex((entry) => entry.name === name);
  if (existing < 0 && layouts.length >= 20) throw new Error('tooManyLayouts');
  if (existing >= 0 && !window.confirm(t('overwriteLayout'))) return false;
  const saved = { name, layout: currentLayout() }, next = layouts.slice();
  if (existing < 0) next.push(saved); else next[existing] = saved;
  if (!writeLocal(STORE.layouts, next)) throw new Error('storageUnavailable');
  layouts = next; $('layout-name').value = name; renderLayoutList(name); notice('saved'); return true;
}
function exportLayout() {
  const payload = { format: 'turbocharts-layout', version: 1, name: $('layout-name').value.trim().slice(0, 80) || 'Default', layout: currentLayout() };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href = url; link.download = 'turbocharts-analysis-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
}
async function importLayout(file) {
  if (!file) return;
  if (file.size > 1000000) throw new Error('fileTooLarge');
  let payload; try { payload = JSON.parse(await file.text()); } catch { throw new Error('invalidLayout'); }
  if (!payload || payload.format !== 'turbocharts-layout' || payload.version !== 1 || typeof payload.name !== 'string' || !payload.name.trim() || payload.name.length > 80) throw new Error('invalidLayout');
  const layout = canonicalLayout(payload.layout);
  restoreLayout(layout); $('layout-name').value = payload.name.trim(); await load();
}
function addAlert() {
  if (currentAlerts.length >= 100 || currentAlerts.filter((a) => !a.hit).length >= 30) throw new Error('alertLimit');
  const id = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : Date.now().toString(36) + '_' + Math.random().toString(36).slice(2);
  const alert = canonicalAlert({ id, symbol: $('symbol').value, price: Number($('target').value), direction: $('direction').value, hit: false, createdAt: Date.now() });
  const next = [...currentAlerts, alert];
  if (!writeLocal(STORE.alerts, next)) throw new Error('storageUnavailable');
  currentAlerts = next; renderAlerts();
  // Existing quotes are never used to trigger a newly created alert; wait for its next live event.
}
function changeMarket() { marks = []; first = null; hover = null; geo = null; retryDelay = 2000; load(); }
for (const symbol of symbols) $('symbol').add(new Option(symbol.replace('USDT', ' / USDT'), symbol));
for (const interval of intervals) $('interval').add(new Option(interval, interval));
$('interval').value = '1h';
for (const id of ['symbol', 'interval']) $(id).onchange = changeMarket;
$('kind').onchange = () => { first = null; drawingHint(); draw(); };
$('tool').onchange = () => { first = null; drawingHint(); chart.style.cursor = $('tool').value === 'None' ? 'crosshair' : 'copy'; };
$('ma').onclick = () => { ma = !ma; $('ma').setAttribute('aria-pressed', String(ma)); draw(); };
$('zoom').onclick = () => { count = Math.max(20, count - 20); draw(); };
$('out').onclick = () => { count = Math.min(500, count + 20); draw(); };
$('clear').onclick = () => { marks = []; first = null; drawingHint(); draw(); };
$('reload').onclick = () => { retryDelay = 2000; load(); };
$('refresh').onclick = () => { tickerRetryDelay = 2000; connectTickers(); };
$('lang').onclick = () => { language = language === 'ar' ? 'en' : 'ar'; writeLocal(STORE.language, language); renderLanguage(); };
$('addwatch').onclick = () => {
  const symbol = $('symbol').value;
  if (!watchlist.includes(symbol)) { watchlist.push(symbol); if (!writeLocal(STORE.watchlist, watchlist)) { notice('storageUnavailable', true); renderWatchlist(); return; } renderWatchlist(); }
  notice('watchAdded');
};
chart.onpointermove = (event) => { const r = chart.getBoundingClientRect(); hover = { x: event.clientX - r.left, y: event.clientY - r.top }; requestDraw(); };
chart.onpointerleave = () => { hover = null; requestDraw(); };
chart.onclick = (event) => {
  if (!geo || $('tool').value === 'None') return;
  const r = chart.getBoundingClientRect(), x = event.clientX - r.left, y = event.clientY - r.top, i = Math.floor(x / geo.step);
  if (x < 0 || x >= geo.plotWidth || y < geo.top || y > geo.top + geo.plotHeight || !geo.raw[i]) return;
  if (marks.length >= 100) { notice('tooManyMarks', true); return; }
  const point = { t: geo.raw[i].time, p: geo.high - (y - geo.top) / geo.plotHeight * (geo.high - geo.low) };
  if (point.p <= 0) return;
  if (!first) first = point; else { marks.push({ a: first, b: point, type: $('tool').value }); first = null; }
  drawingHint(); draw();
};
$('save').onclick = () => action($('save'), saveLayout);
$('restore').onclick = () => action($('restore'), async () => {
  const entry = layouts.find((candidate) => candidate.name === $('layout-list').value);
  if (!entry) throw new Error('noLayout');
  restoreLayout(entry.layout); $('layout-name').value = entry.name; await load();
}, 'restored');
$('layout-list').onchange = () => { $('layout-name').value = $('layout-list').value; };
$('delete-layout').onclick = () => action($('delete-layout'), () => {
  if (!window.confirm(t('confirmDeleteLayout'))) return;
  const next = layouts.filter((entry) => entry.name !== $('layout-list').value);
  if (!writeLocal(STORE.layouts, next)) throw new Error('storageUnavailable');
  layouts = next; renderLayoutList(); notice('layoutDeleted');
});
$('export').onclick = () => action($('export'), exportLayout, 'exported');
$('import').onclick = () => $('import-file').click();
$('import-file').onchange = async () => {
  const file = $('import-file').files && $('import-file').files[0];
  if (file) await action($('import'), () => importLayout(file), 'imported');
  $('import-file').value = '';
};
$('alert-form').onsubmit = (event) => { event.preventDefault(); action($('alert'), addAlert, 'alertAdded'); };
function stopConnections() {
  version++; tickerVersion++;
  clearTimeout(retryTimer); clearTimeout(staleTimer); clearTimeout(tickerRetryTimer); clearTimeout(tickerStaleTimer);
  if (historyController) historyController.abort();
  for (const connection of [socket, tickerSocket]) if (connection) { connection.onclose = null; connection.close(); }
  socket = null; tickerSocket = null;
}
window.addEventListener('online', () => { retryDelay = tickerRetryDelay = 2000; load(false); connectTickers(); });
window.addEventListener('offline', () => { stopConnections(); latestPrices.clear(); setFeed('reconnecting', 'error'); setTickerStatus('alertOffline', 'error'); renderWatchlist(); });
window.addEventListener('pagehide', stopConnections);
window.addEventListener('pageshow', (event) => { if (event.persisted) { load(false); connectTickers(); } });
new ResizeObserver(requestDraw).observe(chart.parentElement);
renderLanguage(); load(); connectTickers();
