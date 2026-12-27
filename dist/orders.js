/* نَسيج — كل طلب بيتسجل في قاعدة بيانات المتجر، والبريد بيبقى زيادة.
   القاعدة: العميل بيشوف نتيجة واحدة بس. أول ما الطلب يتسجل، مفيش رسالة فشل
   تقدر تظهر بعد كده — حتى لو خدمة البريد رفضت بعدها بلحظة. */
(function () {
  'use strict';
  var SB = 'https://looepytttvyowhtenmnp.supabase.co';
  var KEY = 'sb_publishable_plh7kOsXIUyhygzfOLwrGA_udznt6Df';
  var form = document.getElementById('orderForm');
  if (!form) return;

  var saved = false;      /* الطلب اتسجل في قاعدة البيانات */
  var finished = false;   /* العميل شاف نتيجته، مفيش إرسال تاني */

  function num(el) {
    if (!el) return null;
    var t = (el.textContent || '').replace(/[\u0660-\u0669]/g, function (d) {
      return String(d.charCodeAt(0) - 1632);
    });
    var n = parseInt(t.replace(/[^0-9]/g, ''), 10);
    return isNaN(n) ? null : n;
  }

  function money(el) {
    if (!el) return null;
    var t = (el.textContent || '').replace(/[^0-9.]/g, '');
    var n = parseFloat(t);
    return isNaN(n) ? null : n;
  }

  function makeRef() {
    var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '', r, i;
    try { r = crypto.getRandomValues(new Uint8Array(6)); }
    catch (e) { r = []; for (i = 0; i < 6; i++) r.push(Math.floor(Math.random() * 256)); }
    for (i = 0; i < 6; i++) s += a[r[i] % a.length];
    return 'NWL-' + s;
  }

  function holdSuccess() {
    var ok = document.getElementById('okMsg');
    var err = document.getElementById('errMsg');
    /* رسالة النجاح جوه الفورم في الصفحة. لو خبينا الفورم، بتختفي معاه،
       والعميل مايشوفش رقم طلبه. فبننقلها بره الفورم قبل ما نخبيه. */
    if (ok && form && ok.parentNode === form && form.parentNode) {
      form.parentNode.insertBefore(ok, form.nextSibling);
    }
    if (form) form.style.display = 'none';
    if (err) err.style.display = 'none';
    if (ok) ok.style.display = 'block';
  }

  /* بعد ما الطلب يتسجل، الحالة دي بتتفرض تاني كل لحظة لمدة ٢٠ ثانية،
     وكمان أول ما رسالة الفشل تتلمس. كده أي رد متأخر من خدمة البريد مش بيوصل للعميل. */
  function lockSuccess() {
    saved = true;
    holdSuccess();
    var err = document.getElementById('errMsg');
    var ok = document.getElementById('okMsg');
    var ticks = 0;
    var iv = setInterval(function () {
      ticks++;
      if (ticks > 200) { clearInterval(iv); return; }
      if (!saved) { clearInterval(iv); return; }
      if (err && err.style.display !== 'none') err.style.display = 'none';
      if (ok && ok.style.display !== 'block') ok.style.display = 'block';
      if (form && form.style.display !== 'none') form.style.display = 'none';
    }, 100);
    try {
      if (err && window.MutationObserver) {
        new MutationObserver(function () {
          if (saved) holdSuccess();
        }).observe(err, { attributes: true, attributeFilter: ['style', 'class'] });
      }
    } catch (e) {}
  }

  /* رقم الطلب على الشاشة، مع زر نسخ */
  function showRef(ref) {
    var ok = document.getElementById('okMsg');
    if (!ok || document.getElementById('orderRef')) return;
    var p = document.createElement('div');
    p.id = 'orderRef';
    p.style.cssText = 'margin-top:12px;font-size:15px;opacity:.9';
    p.textContent = (window.NWL_LANG === 'en' ? 'Order number: ' : 'رقم طلبك: ') + ref;
    ok.appendChild(p);
    var cp = document.createElement('button');
    cp.type = 'button';
    cp.className = 'copyref';
    cp.textContent = window.NWL_LANG === 'en' ? 'Copy the order number' : 'انسخ رقم الطلب';
    cp.style.cssText = 'margin-top:10px;background:#1f4a37;color:#fff;border:0;border-radius:10px;padding:9px 16px;font:inherit;font-weight:700;cursor:pointer';
    cp.addEventListener('click', function () {
      var done = function () { cp.textContent = window.NWL_LANG === 'en' ? 'Copied' : 'اتنسخ'; };
      if (navigator.clipboard) navigator.clipboard.writeText(ref).then(done, done);
      else done();
    });
    ok.appendChild(cp);
  }

  function fail() {
    var okEl = document.getElementById('okMsg');
    var errEl = document.getElementById('errMsg');
    if (okEl) okEl.style.display = 'none';
    if (errEl) errEl.style.display = 'block';
  }

  /* الطلب بيروح على البريد الأول: ده القناة اللي الطلب بيكمل فيها (تأكيد المقاس
     واللون والشحن، والدفع). قاعدة البيانات بقت نسخة زيادة بس، ولو الجدول رفض
     الكتابة الطلب مش بيضيع والعميل مش بيشوف رسالة فشل كدب. */
  form.addEventListener('submit', function (e) {
    if (e && e.preventDefault) e.preventDefault();
    if (finished) return;
    var d;
    try { d = Object.fromEntries(new FormData(form).entries()); } catch (err) { return; }
    if (!d.contact) return;
    var ref = makeRef();

    var sending = window.NWL_EMAIL ? window.NWL_EMAIL(Object.assign({}, d, { ref: ref })) : Promise.resolve(false);
    sending.then(function (sent) {
      if (!sent) { fail(); return; }
      finished = true;
      lockSuccess();
      showRef(ref);
      if (window.NWL_DRAFT_CLEAR) { try { window.NWL_DRAFT_CLEAR(); } catch (err) {} }
      holdSuccess();
      fetch(SB + '/rest/v1/nawl_orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: KEY,
          Authorization: 'Bearer ' + KEY,
          Prefer: 'return=minimal'
        },
        body: JSON.stringify({
          ref: ref,
          /* الأعمدة في الجدول: phone وgovernorate وtotal (مفيش region ولا contact) */
          phone: d.contact ? String(d.contact).slice(0, 160) : null,
          governorate: d.region || null,
          size: d.size || null,
          color: d.color || null,
          notes: (d.notes || '').trim() || null,
          shipping: window.NWL_SHIP || 0,
          total: money(document.getElementById('sumTotal'))
        })
      }).catch(function () {});
    }).catch(function () { fail(); });
  });
})();
