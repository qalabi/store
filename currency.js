/* نَسيج — عرض الأسعار بعملة الزائر، والأساس دولار أمريكي.
   السعر الحقيقي بالدولار وبيظهر دايمًا. التحويل للعرض بس. */
(function () {
  'use strict';

  var CACHE_KEY = 'naseej-fx-v1';
  var CUR_KEY = 'naseej-cur';
  var TTL = 6 * 60 * 60 * 1000;      // نعيد الجلب بعد ٦ ساعات
  var STALE = 60 * 60 * 1000;        // لو الصفحة فضلت مفتوحة ساعة، نحدّث في الخلفية

  var SOURCES = [
    {
      url: 'https://open.er-api.com/v6/latest/USD',
      parse: function (d) {
        if (!d || d.result !== 'success' || !d.rates) return null;
        return { rates: d.rates, at: (d.time_last_update_unix || 0) * 1000 || Date.now() };
      }
    },
    {
      url: 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json',
      parse: function (d) {
        if (!d || !d.usd) return null;
        var out = {};
        Object.keys(d.usd).forEach(function (k) { out[k.toUpperCase()] = d.usd[k]; });
        return { rates: out, at: Date.now() };
      }
    }
  ];

  var REGION = {
    US: 'USD', GB: 'GBP', IE: 'EUR', DE: 'EUR', FR: 'EUR', ES: 'EUR', IT: 'EUR', NL: 'EUR',
    PT: 'EUR', AT: 'EUR', BE: 'EUR', FI: 'EUR', GR: 'EUR', SK: 'EUR', SI: 'EUR', LT: 'EUR',
    LV: 'EUR', EE: 'EUR', LU: 'EUR', CY: 'EUR', MT: 'EUR', HR: 'EUR',
    SA: 'SAR', AE: 'AED', QA: 'QAR', KW: 'KWD', BH: 'BHD', OM: 'OMR', JO: 'JOD', LB: 'LBP', IQ: 'IQD',
    CA: 'CAD', AU: 'AUD', NZ: 'NZD', TR: 'TRY', JP: 'JPY', IN: 'INR', PK: 'PKR', ID: 'IDR',
    MY: 'MYR', SG: 'SGD', PH: 'PHP', TH: 'THB', VN: 'VND', CN: 'CNY', HK: 'HKD', KR: 'KRW',
    BR: 'BRL', MX: 'MXN', AR: 'ARS', CL: 'CLP', CO: 'COP', PE: 'PEN',
    SE: 'SEK', NO: 'NOK', DK: 'DKK', CH: 'CHF', PL: 'PLN', CZ: 'CZK', HU: 'HUF', RO: 'RON',
    ZA: 'ZAR', NG: 'NGN', KE: 'KES', MA: 'MAD', DZ: 'DZD', TN: 'TND',
    IL: 'ILS', RU: 'RUB', UA: 'UAH', KZ: 'KZT',
    EG: 'USD'   // مفيش جنيه مصري على المتجر: العميل المصري يشوف الدولار
  };

  var EU = ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT',
            'LU','MT','NL','PL','PT','RO','SK','SI','ES','SE'];

  function detectCountry() {
    var langs = [];
    try {
      if (navigator.languages && navigator.languages.length) langs = navigator.languages.slice();
      if (navigator.language) langs.push(navigator.language);
    } catch (e) {}
    for (var i = 0; i < langs.length; i++) {
      var m = String(langs[i]).toUpperCase().match(/[-_]([A-Z]{2})\b/);
      if (m) return m[1];
    }
    return '';
  }

  function regionFor(cc) {
    if (!cc) return '';
    if (cc === 'US') return 'us';
    if (EU.indexOf(cc) > -1) return 'eu';
    return 'row';
  }

  var LIST = ['USD', 'EUR', 'GBP', 'SAR', 'AED', 'QAR', 'KWD', 'CAD', 'AUD', 'TRY',
              'JPY', 'INR', 'SEK', 'NOK', 'DKK', 'CHF', 'PLN', 'BRL', 'MXN', 'ZAR'];

  var state = { rates: null, at: 0, cur: 'USD', busy: false, region: '', rendering: false };
  var REGION_KEY = 'naseej-region';
  var observer = null;

  function isEn() { return window.NWL_LANG === 'en'; }
  function t(ar, en) { return isEn() ? en : ar; }

  function loadCache() {
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return;
      var d = JSON.parse(raw);
      if (d && d.rates && d.at) { state.rates = d.rates; state.at = d.at; }
    } catch (e) {}
  }

  function saveCache() {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ rates: state.rates, at: state.at }));
    } catch (e) {}
  }

  function storedCur() {
    try { return localStorage.getItem(CUR_KEY) || ''; } catch (e) { return ''; }
  }

  function guessCur() {
    var s = storedCur();
    if (s) return s;
    var langs = [];
    try {
      if (navigator.languages && navigator.languages.length) langs = navigator.languages.slice();
      if (navigator.language) langs.push(navigator.language);
    } catch (e) {}
    for (var i = 0; i < langs.length; i++) {
      var m = String(langs[i]).toUpperCase().match(/[-_]([A-Z]{2})\b/);
      if (m && REGION[m[1]]) return REGION[m[1]];
    }
    return 'USD';
  }

  function fetchRates(cb) {
    if (state.busy) { if (cb) cb(); return; }
    state.busy = true;
    var i = 0;
    function next() {
      if (i >= SOURCES.length) { state.busy = false; if (cb) cb(); return; }
      var src = SOURCES[i++];
      var ctrl = window.AbortController ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 8000) : null;
      fetch(src.url, ctrl ? { signal: ctrl.signal, cache: 'no-store' } : { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (timer) clearTimeout(timer);
          var parsed = src.parse(d);
          if (!parsed) { next(); return; }
          state.rates = parsed.rates;
          state.at = parsed.at || Date.now();
          saveCache();
          state.busy = false;
          render();
          if (cb) cb();
        })
        .catch(function () { if (timer) clearTimeout(timer); next(); });
    }
    next();
  }

  function money(code, usd) {
    var rate = state.rates && state.rates[code];
    if (!rate) return '';
    var v = usd * rate;
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency', currency: code,
        minimumFractionDigits: (code === 'JPY' ? 0 : 2),
        maximumFractionDigits: (code === 'JPY' ? 0 : 2)
      }).format(v);
    } catch (e) {
      return code + ' ' + v.toFixed(2);
    }
  }

  function skipNode(node) {
    var p = node.parentNode;
    while (p && p !== document.body) {
      var tag = p.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'OPTION' || tag === 'TEXTAREA' || tag === 'NOSCRIPT' || tag === 'SMALL') return true;
      if (p.id === 'fxSel' || p.id === 'fxNote' || p.className === 'fx') return true;
      p = p.parentNode;
    }
    return false;
  }

  function clearFx() {
    var pairs = document.querySelectorAll('span.fxpair');
    for (var j = 0; j < pairs.length; j++) {
      var p = pairs[j];
      var orig = p.getAttribute('data-usd') || '';
      if (p.parentNode) p.parentNode.replaceChild(document.createTextNode(orig), p);
    }
    var spans = document.querySelectorAll('span.fx');
    for (var i = 0; i < spans.length; i++) {
      var s = spans[i];
      if (s.parentNode) s.parentNode.removeChild(s);
    }
  }

  var RE = /\$\s?(\d{1,3}(?:,\d{3})+|\d+)(\.\d{2})/g;

  function convertAll() {
    if (state.cur === 'USD' || !state.rates || !state.rates[state.cur]) { clearFx(); return; }
    clearFx();
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
    var nodes = [];
    var n;
    while ((n = walker.nextNode())) {
      if (n.nodeValue && n.nodeValue.indexOf('$') !== -1 && RE.test(n.nodeValue)) nodes.push(n);
      RE.lastIndex = 0;
    }
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      if (skipNode(node)) continue;
      var text = node.nodeValue;
      var frag = document.createDocumentFragment();
      var last = 0;
      var m;
      RE.lastIndex = 0;
      while ((m = RE.exec(text))) {
        var usd = parseFloat(m[1].replace(/,/g, '') + m[2]);
        var conv = money(state.cur, usd);
        if (!conv) break;
        frag.appendChild(document.createTextNode(text.slice(last, m.index)));
        var pair = document.createElement('span');
        pair.className = 'fxpair';
        pair.setAttribute('dir', 'ltr');
        pair.setAttribute('data-usd', m[0]);
        pair.appendChild(document.createTextNode(m[0]));
        var span = document.createElement('span');
        span.className = 'fx';
        span.textContent = ' \u2248 ' + conv;
        pair.appendChild(span);
        frag.appendChild(pair);
        last = m.index + m[0].length;
      }
      RE.lastIndex = 0;
      if (last > 0) {
        frag.appendChild(document.createTextNode(text.slice(last)));
        node.parentNode.replaceChild(frag, node);
      }
    }
  }

  function regionPrice(el) {
    var r = state.region || 'us';
    return el.getAttribute('data-usd-' + r) || el.getAttribute('data-usd-us');
  }

  function rewriteRegionPrices() {
    var els = document.querySelectorAll('[data-usd-us]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var v = regionPrice(el);
      if (!v) continue;
      var stale = el.querySelectorAll('span.fxpair,span.fx');
      for (var k = stale.length - 1; k >= 0; k--) { if (stale[k].parentNode) stale[k].parentNode.removeChild(stale[k]); }
      var done = false;
      for (var c = 0; c < el.childNodes.length; c++) {
        var tn = el.childNodes[c];
        if (!tn || tn.nodeType !== 3) continue;
        var txt = tn.nodeValue || '';
        if (/\$[\d.,]+/.test(txt)) { tn.nodeValue = txt.replace(/\$[\d.,]+/g, '$' + v); done = true; }
      }
      if (!done) {
        el.insertBefore(document.createTextNode('$' + v + ' '), el.firstChild);
      }
    }
  }

  function regionLabel() {
    if (state.region === 'us') return t('الولايات المتحدة', 'the United States');
    if (state.region === 'eu') return t('أوروبا', 'Europe');
    if (state.region === 'row') return t('باقي العالم', 'the rest of the world');
    return '';
  }

  function syncForms() {
    if (!state.region) return;
    var sels = document.querySelectorAll('form select[name=region]');
    for (var i = 0; i < sels.length; i++) {
      var s2 = sels[i];
      if (!s2.options || !s2.options.length) continue;
      if (s2.value !== state.region) {
        s2.value = state.region;
        s2.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
  }

  function wireFormRegions() {
    var sels = document.querySelectorAll('form select[name=region]');
    for (var i = 0; i < sels.length; i++) {
      if (sels[i].getAttribute('data-fx-wired') === '1') continue;
      sels[i].setAttribute('data-fx-wired', '1');
      sels[i].addEventListener('change', function () {
        var v = this.value;
        if (!v) return;
        state.region = v;
        try { localStorage.setItem(REGION_KEY, v); } catch (e) {}
        render();
      });
    }
  }

  function renderNote() {
    var el = document.getElementById('fxNote');
    if (!el) return;
    if (!state.rates) {
      el.textContent = t('سعر التحويل مش متاح دلوقتي، والأسعار بالدولار.',
        'Live conversion is unavailable right now; prices are in USD.');
      return;
    }
    if (state.cur === 'USD' || !state.rates[state.cur]) {
      el.textContent = t('الأسعار بالدولار الأمريكي.', 'Prices are in US dollars.');
      return;
    }
    var d = state.at ? new Date(state.at) : null;
    var when = d ? d.toLocaleDateString(isEn() ? 'en-GB' : 'ar-EG', { day: 'numeric', month: 'long' }) : '';
    var reg = regionLabel();
    el.textContent = t(
      (reg ? 'الأسعار المعروضة لـ' + reg + ' · ' : '') +
        'التحويل من الدولار بسعر ' + when + ' · السعر النهائي والدفع بالدولار الأمريكي.',
      (reg ? 'Prices shown for ' + reg + ' · ' : '') +
        'converted from USD at the ' + when + ' rate · the final price and payment are in US dollars.'
    );
  }

  function fixSticky() {
    var sp = document.getElementById('stickyPrice');
    if (!sp) return;
    var label = isEn() ? ' · shipping included' : ' · \u0634\u0627\u0645\u0644 \u0627\u0644\u0634\u062d\u0646';
    for (var i = 0; i < sp.childNodes.length; i++) {
      var tn = sp.childNodes[i];
      if (tn.nodeType !== 3) continue;
      var v = tn.nodeValue || '';
      if (v.indexOf('\u00b7') === -1) continue;
      tn.nodeValue = v.replace(/\s*\u00b7[\s\S]*$/, '') + label;
    }
  }

  function render() {
    state.rendering = true;
    window.NWL_REGION = state.region || 'us';
    if (observer) observer.disconnect();
    clearFx();
    fixSticky();
    rewriteRegionPrices();
    syncForms();
    convertAll();
    renderNote();
    if (typeof window.NWL_REFRESH === 'function') {
      try { window.NWL_REFRESH(); } catch (e) {}
      convertAll();
    }
    var sel = document.getElementById('fxSel');
    if (sel && sel.value !== state.cur) sel.value = state.cur;
    setTimeout(function () {
      state.rendering = false;
      if (observer && document.body) {
        observer.observe(document.body, { childList: true, subtree: true, characterData: true });
      }
    }, 40);
  }

  function buildUi() {
    var head = document.querySelector('.hdr-right');
    if (head && !document.getElementById('fxSel')) {
      var sel = document.createElement('select');
      sel.id = 'fxSel';
      sel.className = 'fxsel';
      sel.setAttribute('aria-label', t('العملة', 'Currency'));
      var auto = document.createElement('option');
      auto.value = '__auto';
      auto.textContent = t('تلقائي', 'Auto');
      sel.appendChild(auto);
      LIST.forEach(function (c) {
        var o = document.createElement('option');
        o.value = c;
        o.textContent = c;
        sel.appendChild(o);
      });
      sel.value = storedCur() || '__auto';
      sel.addEventListener('change', function () {
        var v = sel.value;
        try {
          if (v === '__auto') localStorage.removeItem(CUR_KEY); else localStorage.setItem(CUR_KEY, v);
        } catch (e) {}
        state.cur = (v === '__auto') ? guessCur() : v;
        render();
      });
      head.insertBefore(sel, head.firstChild);
    }
    var price = document.getElementById('priceLine');
    if (price && !document.getElementById('fxNote')) {
      var note = document.createElement('div');
      note.id = 'fxNote';
      note.className = 'fxnote';
      price.parentNode.insertBefore(note, price.nextSibling);
    }
  }

  function start() {
    state.cur = guessCur();
    var storedRegion = '';
    try { storedRegion = localStorage.getItem(REGION_KEY) || ''; } catch (e) {}
    state.region = storedRegion || regionFor(detectCountry());
    loadCache();
    buildUi();
    wireFormRegions();
    render();
    var fresh = state.rates && (Date.now() - state.at) < TTL;
    if (!fresh) fetchRates();
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && state.rates && (Date.now() - state.at) > STALE) fetchRates();
    });
    var lb = document.getElementById('langBtn');
    if (lb) lb.addEventListener('click', function () { setTimeout(render, 60); });
    if (document.body) {
      observer = new MutationObserver(function () {
        if (state.rendering) return;
        if (observer) observer.disconnect();
        convertAll();
        if (observer) observer.observe(document.body, { childList: true, subtree: true, characterData: true });
      });
      observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
