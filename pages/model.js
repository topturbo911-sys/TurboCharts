(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TurboModel = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const SYMBOLS = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'XRPUSDT'];
  const INTERVALS = ['1m', '5m', '15m', '1h', '4h', '1d', '1w'];
  const KINDS = ['Candlestick', 'Line', 'Bar', 'Heikin Ashi'];
  const DRAWING_TYPES = ['Trend', 'Rectangle', 'Fibonacci', 'Channel'];
  const finite = (value) => typeof value === 'number' && Number.isFinite(value);
  const price = (value) => finite(value) && value > 0 && value < 1e15;
  const timestamp = (value) => finite(value) && value > 0 && value < 1e14;
  const object = (value) => value && typeof value === 'object' && !Array.isArray(value);
  function point(value) {
    if (!object(value) || !timestamp(value.t) || !price(value.p)) throw new Error('invalidLayout');
    return { t: value.t, p: value.p };
  }
  function canonicalLayout(value) {
    if (!object(value) || !SYMBOLS.includes(value.symbol) || !INTERVALS.includes(value.interval) || !KINDS.includes(value.kind)) throw new Error('invalidLayout');
    if (!Number.isInteger(value.count) || value.count < 20 || value.count > 500 || typeof value.ma !== 'boolean' || !Array.isArray(value.marks) || value.marks.length > 100) throw new Error('invalidLayout');
    const marks = value.marks.map((mark) => {
      if (!object(mark) || !DRAWING_TYPES.includes(mark.type)) throw new Error('invalidLayout');
      return { type: mark.type, a: point(mark.a), b: point(mark.b) };
    });
    return { symbol: value.symbol, interval: value.interval, kind: value.kind, count: value.count, ma: value.ma, marks };
  }
  function validCandle(value) {
    return object(value) && timestamp(value.time) && ['open', 'high', 'low', 'close'].every((key) => price(value[key])) && finite(value.volume) && value.volume >= 0 && value.high >= Math.max(value.open, value.close, value.low) && value.low <= Math.min(value.open, value.close);
  }
  function unpackHistory(value) {
    if (!Array.isArray(value) || !value.length || value.length > 1000) throw new Error('unavailable');
    const candles = value.map((row) => {
      if (!Array.isArray(row) || row.length < 6) throw new Error('unavailable');
      const candle = { time: Number(row[0]) / 1000, open: Number(row[1]), high: Number(row[2]), low: Number(row[3]), close: Number(row[4]), volume: Number(row[5]) };
      if (!validCandle(candle)) throw new Error('unavailable');
      return candle;
    }).sort((a, b) => a.time - b.time);
    if (candles.some((c, i) => i > 0 && c.time <= candles[i - 1].time)) throw new Error('unavailable');
    return candles.slice(-500);
  }
  function unpackKline(message, symbol, interval) {
    const value = message && (message.data || message), k = value && value.k;
    if (!value || value.e !== 'kline' || !k || k.s !== symbol || k.i !== interval || !SYMBOLS.includes(symbol) || !INTERVALS.includes(interval)) return null;
    const candle = { time: Number(k.t) / 1000, open: Number(k.o), high: Number(k.h), low: Number(k.l), close: Number(k.c), volume: Number(k.v) };
    return validCandle(candle) ? candle : null;
  }
  function unpackTicker(message) {
    const value = message && (message.data || message);
    if (!value || value.e !== '24hrMiniTicker' || !SYMBOLS.includes(value.s) || !price(Number(value.c)) || !timestamp(Number(value.E))) return null;
    return { symbol: value.s, price: Number(value.c), eventTime: Number(value.E) };
  }
  function canonicalAlert(value) {
    if (!object(value) || typeof value.id !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(value.id) || !SYMBOLS.includes(value.symbol) || !price(value.price) || !['above', 'below'].includes(value.direction) || typeof value.hit !== 'boolean' || !timestamp(value.createdAt)) throw new Error('invalidInput');
    const result = { id: value.id, symbol: value.symbol, price: value.price, direction: value.direction, hit: value.hit, createdAt: value.createdAt };
    if (value.hit && timestamp(value.triggeredAt) && price(value.observedPrice)) { result.triggeredAt = value.triggeredAt; result.observedPrice = value.observedPrice; }
    return result;
  }
  function evaluateAlerts(alerts, symbol, currentPrice, now) {
    const triggered = [];
    if (!SYMBOLS.includes(symbol) || !price(currentPrice) || !timestamp(now)) return { alerts, triggered };
    const next = alerts.map((alert) => {
      if (alert.hit || alert.symbol !== symbol || now < alert.createdAt || (alert.direction === 'above' ? currentPrice < alert.price : currentPrice > alert.price)) return alert;
      const hit = { ...alert, hit: true, triggeredAt: now, observedPrice: currentPrice }; triggered.push(hit); return hit;
    });
    return { alerts: next, triggered };
  }
  return { SYMBOLS, INTERVALS, KINDS, DRAWING_TYPES, canonicalLayout, validCandle, unpackHistory, unpackKline, unpackTicker, canonicalAlert, evaluateAlerts };
});
