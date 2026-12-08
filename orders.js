/* نول — كل طلب بيتسجل في قاعدة بيانات المتجر، مش في البريد بس.
   لو النت قطع أو قاعدة البيانات وقعت، الطلب لسه بيوصل على البريد زي الأول. */
(function () {
  'use strict';
  var SB = 'https://looepytttvyowhtenmnp.supabase.co';
  var KEY = 'sb_publishable_plh7kOsXIUyhygzfOLwrGA_udznt6Df';
  var form = document.getElementById('orderForm');
  if (!form) return;

  function num(el) {
    if (!el) return null;
    var t = (el.textContent || '').replace(/[\u0660-\u0669]/g, function (d) {
      return String(d.charCodeAt(0) - 1632);
    });
    var n = parseInt(t.replace(/[^0-9]/g, ''), 10);
    return isNaN(n) ? null : n;
  }

  function makeRef() {
    var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '', r, i;
    try { r = crypto.getRandomValues(new Uint8Array(6)); }
    catch (e) { r = []; for (i = 0; i < 6; i++) r.push(Math.floor(Math.random() * 256)); }
    for (i = 0; i < 6; i++) s += a[r[i] % a.length];
    return 'NWL-' + s;
  }

  form.addEventListener('submit', function () {
    var d;
    try { d = Object.fromEntries(new FormData(form).entries()); } catch (e) { return; }
    if (!d.name || !d.phone) return;
    var ref = makeRef();
    var body = {
      ref: ref,
      name: String(d.name).slice(0, 120),
      phone: String(d.phone).slice(0, 40),
      governorate: d.governorate || null,
      address: d.address || null,
      size: d.size || null,
      color: d.color || null,
      notes: d.notes || null,
      shipping: num(document.getElementById('sumShip')),
      total: num(document.getElementById('sumTotal'))
    };
    fetch(SB + '/rest/v1/nawl_orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: KEY,
        Authorization: 'Bearer ' + KEY,
        Prefer: 'return=minimal'
      },
      body: JSON.stringify(body)
    }).then(function (r) {
      if (!r.ok) throw new Error('db ' + r.status);
      var ok = document.getElementById('okMsg');
      if (ok && !document.getElementById('orderRef')) {
        var p = document.createElement('div');
        p.id = 'orderRef';
        p.style.cssText = 'margin-top:12px;font-size:15px;opacity:.9';
        p.textContent = 'رقم طلبك: ' + ref;
        ok.appendChild(p);
      }
    }).catch(function () { /* البريد لسه بيتبعت */ });
  });
})();
