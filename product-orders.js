/* QFORM — نقطة استقبال طلبات المواقع.
   كل طلب بيتحفظ في شيت عند صاحب المواقع، وبيوصله بريد من حسابه هو نفسه.
   مفيش وسيط بريد تالت طرف، فمفيش سبام. */
var QFORM = (function () {
  var URL = 'https://script.google.com/macros/s/AKfycbw3fU9VHVd9YzD7nPCxQSh5SZqvLqXXOEkNzSjlmUiDmdhr5C62ba9LsJzamLESYcUy/exec';
  var T = 'qf-2026-9c41d7b2';
  function send(site, form, fields) {
    var f = {}, k;
    fields = fields || {};
    for (k in fields) {
      if (!Object.prototype.hasOwnProperty.call(fields, k)) continue;
      if (k === 'access_key' || k === 'from_name' || k === 'subject') continue;
      f[k] = fields[k];
    }
    var name = form || fields.subject || 'طلب جديد';
    return fetch(URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ t: T, site: site, form: name, fields: f })
    }).then(function (r) {
      if (!r.ok) return bad(r.status);
      return r.json().then(function (j) {
        var ok = !!(j && j.ok);
        return { ok: ok, status: r.status, json: function () { return Promise.resolve({ success: ok }); } };
      }, function () {
        return { ok: true, status: r.status, json: function () { return Promise.resolve({ success: true }); } };
      });
    }).catch(function () { return bad(0); });
  }
  function bad(status) {
    return { ok: false, status: status, json: function () { return Promise.resolve({ success: false }); } };
  }
  return { send: send };
})();

// -*- coding: utf-8 -*-
// نَسيج — طلبات التيشيرت والكاب: نفس مسار الهودي (بريد + قاعدة بيانات)
(function () {
  'use strict';
  var SB = 'https://looepytttvyowhtenmnp.supabase.co';
  var KEY = 'sb_publishable_plh7kOsXIUyhygzfOLwrGA_udznt6Df';
  var FORMKEY = '8169150d-bd31-4844-a226-1fa0f63580bf';
  var PRICES = { hoodie: { us: 49.90, eu: 49.90, row: 49.90 }, cap: { us: 34.90, eu: 34.90, row: 41.90 }, crest: { us: 49.90, eu: 49.90, row: 59.90 } };
  /* نفس أرقام الشحن اللي في index.html — المكان الوحيد اللي بتتغيّر فيه */
  var SHIP = { us: 12.90, eu: 12.90, row: 21.90 };
  var NAMES = { hoodie: { ar: 'هودي أوفر سايز بطبعة شعار نَسيج', en: 'Oversized hoodie with the NASEEJ logo' }, cap: { ar: 'كاب نَسيج مطرز', en: 'NASEEJ embroidered cap' }, crest: { ar: 'هودي أوفر سايز بنقشة باروك ناعمة', en: 'Oversized hoodie with a soft baroque crest' } };
  var REGIONS = [
    { code: 'us', ar: 'الولايات المتحدة', en: 'United States' },
    { code: 'eu', ar: 'أوروبا', en: 'Europe' },
    { code: 'row', ar: 'باقي العالم', en: 'Rest of world' }
  ];
  function money(n) { return '$' + Number(n).toFixed(2); }
  function isEn() { return window.NWL_LANG === 'en'; }
  function makeRef() {
    var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '', r, i;
    try { r = crypto.getRandomValues(new Uint8Array(6)); }
    catch (e) { r = []; for (i = 0; i < 6; i++) r.push(Math.floor(Math.random() * 256)); }
    for (i = 0; i < 6; i++) s += a[r[i] % a.length];
    return 'NWL-' + s;
  }
  function labelOptions() {
    document.querySelectorAll('form.pform select[name=region] option').forEach(function (o) {
      o.textContent = isEn() ? o.getAttribute('data-en') : o.getAttribute('data-ar');
    });
  }
  var btn = document.getElementById('langBtn');
  if (btn) btn.addEventListener('click', function () { setTimeout(labelOptions, 0); });

  document.querySelectorAll('form.pform').forEach(function (form) {
    var prod = form.getAttribute('data-product');
    var sel = form.querySelector('select[name=region]');
    if (sel && sel.options.length === 0) {
      REGIONS.forEach(function (r) {
        var o = document.createElement('option');
        o.value = r.code; o.textContent = r.ar;
        o.setAttribute('data-ar', r.ar); o.setAttribute('data-en', r.en);
        sel.appendChild(o);
      });
    }
    var total = form.querySelector('.ptotal');
    var shipEl = form.querySelector('.pship');
    var priceEl = form.querySelector('.pprice');
    function refresh() {
      var c = (sel && sel.value) || 'us';
      var p = (PRICES[prod] || {})[c] || 0;
      var sh = SHIP[c] || SHIP.us;
      if (priceEl) priceEl.textContent = money(p);
      if (shipEl) shipEl.textContent = money(sh);
      if (total) total.textContent = money(p + sh);
    }
    if (sel) sel.addEventListener('change', refresh);
    refresh();

    var ok = form.querySelector('.ok'), err = form.querySelector('.err');
    form.addEventListener('submit', function (e) {
      if (e && e.preventDefault) e.preventDefault();
      var d = new FormData(form);
      var get = function (k) { return (d.get(k) || '').toString(); };
      if (!get('contact').trim()) {
        if (err) { err.style.display = 'block'; }
        return;
      }
      var c = get('region') || 'us';
      var price = (PRICES[prod] || {})[c] || 0;
      var ship = SHIP[c] || SHIP.us;
      var name = NAMES[prod] ? NAMES[prod].ar : prod;
      var ref = makeRef();
      var REGION_AR = { us: 'الولايات المتحدة', eu: 'أوروبا', row: 'باقي العالم' };
      var payload = {
        access_key: FORMKEY,
        subject: 'طلب ' + name + ' — نَسيج',
        'المنتج': name,
        'وسيلة التواصل': get('contact'),
        'المنطقة': (REGION_AR[c] || c) + ' (' + c + ')',
        'رقم الطلب': ref,
        'المقاس': get('size') || '-',
        'اللون': get('color') || '-',
        'ملاحظات': get('notes') || '-',
        'سعر المنتج': money(price),
        'الشحن': money(ship),
        'الإجمالي': money(price + ship)
      };
      QFORM.send('store', null, payload).then(function (r) { return r.ok; }).catch(function () { return false; }).then(function (sent) {
        if (!sent) { if (err) err.style.display = 'block'; return; }
        fetch(SB + '/rest/v1/nawl_orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: KEY, Authorization: 'Bearer ' + KEY, Prefer: 'return=minimal'
          },
          body: JSON.stringify({
            ref: ref,
            phone: get('contact') ? get('contact').slice(0, 160) : null,
            governorate: c,
            size: get('size') || null,
            color: get('color') || null,
            notes: [(get('notes') || '').trim(), 'product: ' + prod].filter(Boolean).join(' · ') || null,
            shipping: ship,
            total: price + ship
          })
        }).catch(function () {});
        if (err) err.style.display = 'none';
        if (ok) {
          ok.style.display = 'block';
          var p = document.createElement('div');
          p.style.cssText = 'margin-top:10px;font-size:15px;opacity:.9';
          p.textContent = (isEn() ? 'Order number: ' : 'رقم طلبك: ') + ref;
          ok.appendChild(p);
        }
        var b = form.querySelector('button.order');
        if (b) { b.disabled = true; b.textContent = isEn() ? 'Request received' : 'وصلنا طلبك'; }
      });
    });
  });
})();
