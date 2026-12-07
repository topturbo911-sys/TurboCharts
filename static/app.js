'use strict';

const $ = (id) => document.getElementById(id);
const chart = $('chart');
const symbols = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'XRPUSDT'];
const intervals = ['1m', '5m', '15m', '1h', '4h', '1d', '1w'];
const kinds = ['Candlestick', 'Line', 'Bar', 'Heikin Ashi'];
const drawingTypes = ['Trend', 'Rectangle', 'Fibonacci', 'Channel'];
const translations = {
  ar: {
    prototype: 'نسخة أولية', heading: 'مساحة لتحليلك.', subtitle: 'شارتات العملات الرقمية، بهوية مستقلة وكود مفتوح.', source: 'Binance · بيانات عامة',
    asset: 'الأصل', timeframe: 'الإطار الزمني', chartType: 'نوع الشارت', Candlestick: 'شموع', Line: 'خط', Bar: 'أعمدة', 'Heikin Ashi': 'هيكن آشي',
    retry: 'تحديث الاتصال', loading: 'جاري تحميل بيانات السوق…', drawing: 'أداة الرسم', None: 'المؤشر', Trend: 'خط اتجاه', Rectangle: 'مستطيل', Fibonacci: 'فيبوناتشي', Channel: 'قناة موازية تقريبية',
    clear: 'مسح الرسم', zoomIn: 'تكبير +', zoomOut: 'تصغير −', save: 'حفظ التخطيط', restore: 'استرجاع التخطيط', saveHint: 'سجّل الدخول لحفظ تحليلك في حسابك.',
    watchlist: 'قائمة المتابعة', add: '+ إضافة', localWatch: 'محفوظة على هذا المتصفح فقط.', account: 'حسابك', email: 'البريد الإلكتروني', password: 'كلمة المرور', passwordHint: '10 أحرف على الأقل',
    login: 'تسجيل الدخول', register: 'حساب جديد', logout: 'تسجيل الخروج', alerts: 'تنبيهات الأسعار', refresh: 'تحديث', alertsHint: 'فحص كل 20 ثانية أثناء عمل الخادم. تظهر التنبيهات هنا فقط.',
    target: 'السعر المستهدف', condition: 'الشرط', above: 'أعلى من أو يساوي', below: 'أقل من أو يساوي', setAlert: 'إضافة تنبيه للأصل الحالي',
    footer: 'TurboCharts · مشروع مفتوح المصدر بترخيص MIT', limits: 'الأسعار تُحدّث باستطلاع كل 5 ثوانٍ. قد تنقطع البيانات أو يتوقف الخادم المجاني مؤقتًا؛ تحقّق من المصدر قبل اتخاذ أي قرار.',
    feed: 'متصل · تحديث كل 5 ثوانٍ', connecting: 'جاري تحميل البيانات…', reconnecting: 'الاتصال متوقف · إعادة المحاولة تلقائيًا', unavailable: 'تعذّر تحميل بيانات السوق. سنحاول مرة أخرى.', historical: 'تم تحميل الشموع · انتظار التحديث',
    sessionHint: 'الجلسة الحالية فقط؛ إعادة تحميل الصفحة تستلزم تسجيل الدخول.', signedIn: 'متصل بالحساب: ', updated: 'آخر تحديث: ', pickFirst: 'اختَر النقطة الأولى على الشارت.', pickSecond: 'اختَر النقطة الثانية.',
    removed: 'حُذف التنبيه.', saved: 'حُفظ التخطيط في حسابك.', restored: 'استُرجع التخطيط.', noLayout: 'لم تحفظ تخطيطًا بعد.', invalidLayout: 'التخطيط المحفوظ غير متوافق؛ تعذّر استرجاعه.',
    created: 'أُنشئ الحساب. يمكنك تسجيل الدخول الآن.', loggedIn: 'تم تسجيل الدخول.', loggedOut: 'تم تسجيل الخروج.', alertAdded: 'أُضيف التنبيه.', pending: 'قيد المراقبة', triggered: 'تحقق الشرط',
    noAlerts: 'لا توجد تنبيهات محفوظة.', alertsLogin: 'سجّل الدخول لإدارة التنبيهات.', delete: 'حذف', removeWatch: 'حذف من قائمة المتابعة', chartLabel: 'شارت السعر وحجم التداول',
    invalidInput: 'راجع الحقول المطلوبة وقيمها.', unauthorized: 'بيانات الدخول غير صحيحة أو انتهت الجلسة.', exists: 'الحساب موجود بالفعل. جرّب تسجيل الدخول.', rateLimit: 'طلبات كثيرة. انتظر قليلًا ثم أعد المحاولة.',
    requestFailed: 'تعذّر إتمام الطلب. حاول مرة أخرى.', network: 'تعذّر الاتصال بالخادم. تحقّق من اتصالك وأعد المحاولة.', timeout: 'الخادم لم يستجب بعد؛ قد يكون يستيقظ من السكون. أعد المحاولة.',
    tooManyMarks: 'وصلت إلى 100 رسم. امسح الرسومات لإضافة غيرها.', minute: 'د', hour: 'س', day: 'يوم', week: 'أسبوع', watchAdded: 'أُضيف الأصل لقائمة المتابعة.',
    logoutLocal: 'أُغلقت الجلسة في هذا المتصفح. تعذّر تأكيد إبطالها على الخادم.',
  },
  en: {
    prototype: 'EARLY VERSION', heading: 'Space for your analysis.', subtitle: 'Independent, open-source cryptocurrency charts.', source: 'Binance · public market data',
    asset: 'Asset', timeframe: 'Timeframe', chartType: 'Chart type', Candlestick: 'Candlestick', Line: 'Line', Bar: 'Bar', 'Heikin Ashi': 'Heikin Ashi',
    retry: 'Reconnect', loading: 'Loading market data…', drawing: 'Drawing tool', None: 'Cursor', Trend: 'Trend line', Rectangle: 'Rectangle', Fibonacci: 'Fibonacci', Channel: 'Approx. parallel channel',
    clear: 'Clear drawings', zoomIn: 'Zoom +', zoomOut: 'Zoom −', save: 'Save layout', restore: 'Restore layout', saveHint: 'Sign in to save your analysis to your account.',
    watchlist: 'Watchlist', add: '+ Add', localWatch: 'Saved in this browser only.', account: 'Your account', email: 'Email address', password: 'Password', passwordHint: 'At least 10 characters',
    login: 'Sign in', register: 'Create account', logout: 'Sign out', alerts: 'Price alerts', refresh: 'Refresh', alertsHint: 'Checked every 20 seconds while the server runs. Alerts appear here only.',
    target: 'Target price', condition: 'Condition', above: 'At or above', below: 'At or below', setAlert: 'Add alert for current asset',
    footer: 'TurboCharts · Open source under the MIT license', limits: 'Prices use 5-second polling. Data may disconnect or the free server may sleep; verify the source before making decisions.',
    feed: 'Connected · 5-second updates', connecting: 'Loading market data…', reconnecting: 'Disconnected · retrying automatically', unavailable: 'Market data is unavailable. Retrying automatically.', historical: 'Candles loaded · awaiting update',
    sessionHint: 'Current session only; sign in again after reloading this page.', signedIn: 'Signed in: ', updated: 'Updated: ', pickFirst: 'Select the first point on the chart.', pickSecond: 'Select the second point.',
    removed: 'Alert deleted.', saved: 'Layout saved to your account.', restored: 'Layout restored.', noLayout: 'No saved layout yet.', invalidLayout: 'The saved layout is not compatible and could not be restored.',
    created: 'Account created. You can now sign in.', loggedIn: 'Signed in.', loggedOut: 'Signed out.', alertAdded: 'Alert created.', pending: 'Monitoring', triggered: 'Condition met',
    noAlerts: 'No saved alerts.', alertsLogin: 'Sign in to manage alerts.', delete: 'Delete', removeWatch: 'Remove from watchlist', chartLabel: 'Price and trading volume chart',
    invalidInput: 'Check the required fields and values.', unauthorized: 'Invalid credentials or your session has expired.', exists: 'Account already exists. Try signing in.', rateLimit: 'Too many requests. Wait a little and try again.',
    requestFailed: 'The request could not be completed. Try again.', network: 'Could not reach the server. Check your connection and retry.', timeout: 'The server has not responded yet. It may be waking from sleep; try again.',
    tooManyMarks: 'You have 100 drawings. Clear them before adding more.', minute: 'm', hour: 'h', day: 'day', week: 'week', watchAdded: 'Asset added to your watchlist.',
    logoutLocal: 'Signed out in this browser. Server-side revocation could not be confirmed.',
  },
};

let language = readLocal('turbocharts-language', 'ar') === 'en' ? 'en' : 'ar';
let watchlist = readLocal('turbocharts-watchlist', ['BTCUSDT', 'ETHUSDT', 'SOLUSDT']);
if (!Array.isArray(watchlist)) watchlist = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT'];
watchlist = [...new Set(watchlist.filter((s) => symbols.includes(s)))];
let data = [], socket = null, token = '', accountEmail = '', count = 100, ma = false;
let marks = [], first = null, geo = null, hover = null, version = 0;
let retryTimer, retryDelay = 2000, alertTimer, noticeTimer, drawFrame, staleTimer;
let feedKey = 'connecting', feedState = '', updatedAt = null, currentAlerts = [];
const t = (key) => translations[language][key] || key;

function readLocal(key, fallback) {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; }
  catch { return fallback; }
}
function writeLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Storage can be disabled. */ }
}
function formatPrice(value) {
  return Number(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: value < 1 ? 8 : value < 10 ? 4 : 2 });
}
function notice(key, error = false) {
  clearTimeout(noticeTimer);
  $('notice').textContent = t(key);
  $('notice').classList.toggle('error', error);
  $('notice').hidden = false;
  noticeTimer = setTimeout(() => { $('notice').hidden = true; }, error ? 12000 : 6000);
}
function setFeed(key, state = '') {
  feedKey = key; feedState = state;
  $('market-status').textContent = t(key);
  $('market-status').dataset.state = state;
  $('chart-empty').textContent = t(data.length ? 'loading' : key === 'connecting' ? 'loading' : 'unavailable');
  $('chart-empty').hidden = data.length > 0;
  $('updated').textContent = updatedAt ? t('updated') + updatedAt.toLocaleTimeString(language === 'ar' ? 'ar-EG' : 'en-GB') : '';
}
function renderLanguage() {
  document.documentElement.lang = language;
  document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.placeholder); });
  $('lang').textContent = language === 'ar' ? 'English' : 'العربية';
  $('chart').setAttribute('aria-label', t('chartLabel'));
  for (const option of $('interval').options) {
    const value = option.value, unit = value.endsWith('m') ? 'minute' : value.endsWith('h') ? 'hour' : value.endsWith('d') ? 'day' : 'week';
    option.textContent = language === 'ar' ? value.slice(0, -1) + ' ' + t(unit) : value;
  }
  renderAccount(); renderWatchlist(); renderAlerts(); setFeed(feedKey, feedState); drawingHint(); draw();
}
function renderAccount() {
  document.querySelectorAll('[data-auth]').forEach((el) => { el.disabled = !token; });
  $('account-form').hidden = Boolean(token);
  $('logout').hidden = !token;
  $('account-status').textContent = token ? t('signedIn') + accountEmail + ' · ' + t('sessionHint') : t('sessionHint');
}
function clearSession() {
  token = ''; accountEmail = ''; currentAlerts = [];
  clearInterval(alertTimer); renderAccount(); renderAlerts();
}
async function api(path, method = 'GET', body) {
  const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 60000);
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = 'Bearer ' + token;
  try {
    const response = await fetch('/api/' + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: controller.signal, cache: 'no-store' });
    const payload = response.status === 204 ? null : await response.json().catch(() => null);
    if (!response.ok) {
      if (response.status === 401 && token) clearSession();
      const key = response.status === 401 ? 'unauthorized' : response.status === 409 ? 'exists' : response.status === 429 ? 'rateLimit' : [400, 413, 422].includes(response.status) ? 'invalidInput' : response.status === 503 ? 'unavailable' : 'requestFailed';
      const error = new Error(key); error.status = response.status; throw error;
    }
    return payload;
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('timeout');
    if (error instanceof TypeError) throw new Error('network');
    throw error;
  } finally { clearTimeout(timeout); }
}
async function action(button, handler, successKey) {
  button.disabled = true;
  try { await handler(); if (successKey) notice(successKey); }
  catch (error) { notice(translations.en[error.message] ? error.message : 'requestFailed', true); }
  finally { button.disabled = button.hasAttribute('data-auth') && !token; }
}
function validCandle(c) {
  return c && ['time', 'open', 'high', 'low', 'close', 'volume'].every((k) => Number.isFinite(c[k])) && c.time > 0 && c.low > 0 && c.high >= c.low && c.volume >= 0;
}
function scheduleRetry(v) {
  if (v !== version) return;
  clearTimeout(retryTimer);
  retryTimer = setTimeout(() => { if (v === version) load(false); }, retryDelay);
  retryDelay = Math.min(retryDelay * 2, 30000);
}
function armFeedTimeout(v) {
  clearTimeout(staleTimer);
  staleTimer = setTimeout(() => {
    if (v !== version || !socket) return;
    setFeed('reconnecting', 'error'); socket.close();
  }, 25000);
}
async function load(clearData = true) {
  const v = ++version;
  clearTimeout(retryTimer); clearTimeout(staleTimer);
  if (socket) { socket.onclose = null; socket.close(); socket = null; }
  geo = null; hover = null; first = null; drawingHint();
  if (clearData) { data = []; updatedAt = null; $('price').textContent = '—'; $('ohlc').textContent = ''; }
  const symbol = $('symbol').value, interval = $('interval').value;
  $('chart-title').textContent = symbol.replace('USDT', ' / USDT');
  renderWatchlist(); setFeed(clearData ? 'connecting' : 'reconnecting'); draw();
  try {
    const candles = await api('candles?symbol=' + encodeURIComponent(symbol) + '&interval=' + encodeURIComponent(interval));
    if (v !== version) return;
    if (!Array.isArray(candles) || !candles.length || !candles.every(validCandle)) throw new Error('unavailable');
    data = candles.slice(-500).sort((a, b) => a.time - b.time);
    updatedAt = new Date(); setFeed('historical'); draw();
    socket = new WebSocket((location.protocol === 'https:' ? 'wss:' : 'ws:') + '//' + location.host + '/ws/' + symbol + '/' + interval);
    socket.onopen = () => { if (v === version) armFeedTimeout(v); };
    socket.onmessage = (event) => {
      if (v !== version) return;
      let candle; try { candle = JSON.parse(event.data); } catch { return; }
      if (!validCandle(candle)) return;
      const last = data.at(-1);
      if (candle.time === last?.time) data[data.length - 1] = candle;
      else if (!last || candle.time > last.time) data.push(candle);
      else return;
      data = data.slice(-500); updatedAt = new Date(); retryDelay = 2000;
      armFeedTimeout(v);
      setFeed('feed', 'ok'); draw();
    };
    socket.onclose = () => { if (v === version) { setFeed('reconnecting', 'error'); scheduleRetry(v); } };
    socket.onerror = () => { if (v === version) setFeed('reconnecting', 'error'); };
  } catch (error) {
    if (v !== version) return;
    setFeed('unavailable', 'error'); scheduleRetry(v);
  }
}
function drawingHint() {
  $('drawing-hint').textContent = $('tool').value === 'None' ? '' : t(first ? 'pickSecond' : 'pickFirst');
}
function requestDraw() {
  if (!drawFrame) drawFrame = requestAnimationFrame(() => { drawFrame = null; draw(); });
}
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
  for (const symbol of watchlist) {
    const row = document.createElement('li'), button = document.createElement('button'), name = document.createElement('span'), quote = document.createElement('small'), remove = document.createElement('button');
    button.type = remove.type = 'button'; name.textContent = symbol.replace('USDT', ' / USDT'); quote.textContent = 'USDT'; button.append(name, quote);
    button.classList.toggle('selected', symbol === $('symbol').value);
    button.onclick = () => { if ($('symbol').value !== symbol) { $('symbol').value = symbol; changeMarket(); } };
    remove.className = 'remove'; remove.textContent = '×'; remove.setAttribute('aria-label', t('removeWatch') + ' ' + symbol);
    remove.onclick = () => { watchlist = watchlist.filter((s) => s !== symbol); writeLocal('turbocharts-watchlist', watchlist); renderWatchlist(); };
    row.append(button, remove); $('watchlist').append(row);
  }
}
function renderAlerts() {
  $('alerts').replaceChildren();
  if (!token || !currentAlerts.length) { const row = document.createElement('li'); row.textContent = t(token ? 'noAlerts' : 'alertsLogin'); row.className = 'muted'; $('alerts').append(row); return; }
  for (const alert of currentAlerts) {
    const row = document.createElement('li'), text = document.createElement('span'), state = document.createElement('small'), remove = document.createElement('button');
    text.className = 'alert-description'; text.textContent = alert.symbol + ' ' + (alert.direction === 'above' ? '≥' : '≤') + ' ' + formatPrice(alert.price); text.dir = 'ltr';
    state.textContent = t(alert.hit ? 'triggered' : 'pending'); text.append(state); row.classList.toggle('hit', Boolean(alert.hit));
    remove.type = 'button'; remove.className = 'quiet'; remove.textContent = t('delete');
    remove.onclick = () => action(remove, async () => { await api('alerts/' + alert.id, 'DELETE'); await refreshAlerts(); }, 'removed');
    row.append(text, remove); $('alerts').append(row);
  }
}
async function refreshAlerts() {
  if (!token) return;
  const requestedSession = token;
  const payload = await api('alerts');
  if (token !== requestedSession) return;
  if (!Array.isArray(payload)) throw new Error('requestFailed');
  currentAlerts = payload.filter((a) => a && Number.isInteger(a.id) && symbols.includes(a.symbol) && Number.isFinite(a.price)); renderAlerts();
}
function validPoint(p) { return p && Number.isFinite(p.t) && p.t > 0 && Number.isFinite(p.p) && p.p > 0; }
function restoreLayout(layout) {
  if (!layout || !Object.keys(layout).length) throw new Error('noLayout');
  if (!symbols.includes(layout.symbol) || !intervals.includes(layout.interval) || !kinds.includes(layout.kind) || !Array.isArray(layout.marks)) throw new Error('invalidLayout');
  if (layout.marks.length > 100 || !layout.marks.every((m) => m && drawingTypes.includes(m.type) && validPoint(m.a) && validPoint(m.b))) throw new Error('invalidLayout');
  $('symbol').value = layout.symbol; $('interval').value = layout.interval; $('kind').value = layout.kind;
  count = Number.isFinite(layout.count) ? Math.max(20, Math.min(500, Math.round(layout.count))) : 100;
  ma = layout.ma === true; marks = layout.marks; first = null;
  $('ma').setAttribute('aria-pressed', String(ma));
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
$('lang').onclick = () => { language = language === 'ar' ? 'en' : 'ar'; writeLocal('turbocharts-language', language); renderLanguage(); };
$('addwatch').onclick = () => { const symbol = $('symbol').value; if (!watchlist.includes(symbol)) { watchlist.push(symbol); writeLocal('turbocharts-watchlist', watchlist); renderWatchlist(); } notice('watchAdded'); };
chart.onpointermove = (event) => { const r = chart.getBoundingClientRect(); hover = { x: event.clientX - r.left, y: event.clientY - r.top }; requestDraw(); };
chart.onpointerleave = () => { hover = null; requestDraw(); };
chart.onclick = (event) => {
  if (!geo || $('tool').value === 'None') return;
  const r = chart.getBoundingClientRect(), x = event.clientX - r.left, y = event.clientY - r.top, i = Math.floor(x / geo.step);
  if (x < 0 || x >= geo.plotWidth || y < geo.top || y > geo.top + geo.plotHeight || !geo.raw[i]) return;
  if (marks.length >= 100) { notice('tooManyMarks', true); return; }
  const point = { t: geo.raw[i].time, p: geo.high - (y - geo.top) / geo.plotHeight * (geo.high - geo.low) };
  if (point.p <= 0) return;
  if (!first) first = point;
  else { marks.push({ a: first, b: point, type: $('tool').value }); first = null; }
  drawingHint(); draw();
};
const credentials = () => ({ email: $('email').value.trim(), password: $('password').value });
$('account-form').onsubmit = (event) => {
  event.preventDefault();
  action($('login'), async () => {
    const entered = credentials(), result = await api('login', 'POST', entered);
    if (!result || typeof result.token !== 'string') throw new Error('requestFailed');
    token = result.token; accountEmail = result.email || entered.email; $('password').value = ''; renderAccount();
    await refreshAlerts().catch(() => {});
    clearInterval(alertTimer); alertTimer = setInterval(() => refreshAlerts().catch(() => {}), 30000);
  }, 'loggedIn');
};
$('register').onclick = () => { if ($('account-form').reportValidity()) action($('register'), () => api('register', 'POST', credentials()), 'created'); };
$('logout').onclick = () => action($('logout'), async () => {
  try { await api('logout', 'POST'); clearSession(); notice('loggedOut'); }
  catch { clearSession(); notice('logoutLocal', true); }
});
$('save').onclick = () => action($('save'), () => api('layout', 'PUT', { symbol: $('symbol').value, interval: $('interval').value, kind: $('kind').value, marks, count, ma }), 'saved');
$('restore').onclick = () => action($('restore'), async () => {
  const requestedSession = token, layout = await api('layout');
  if (token !== requestedSession) throw new Error('unauthorized');
  restoreLayout(layout); await load();
}, 'restored');
$('alert-form').onsubmit = (event) => { event.preventDefault(); action($('alert'), async () => { await api('alerts', 'POST', { symbol: $('symbol').value, price: Number($('target').value), direction: $('direction').value }); await refreshAlerts(); }, 'alertAdded'); };
$('refresh').onclick = () => action($('refresh'), refreshAlerts);
window.addEventListener('online', () => { retryDelay = 2000; load(false); });
window.addEventListener('pagehide', () => { clearTimeout(retryTimer); clearTimeout(staleTimer); clearInterval(alertTimer); if (socket) { socket.onclose = null; socket.close(); } });
new ResizeObserver(requestDraw).observe(chart.parentElement);
renderLanguage(); load();
