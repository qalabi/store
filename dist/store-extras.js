/* نَسيج — إضافة صغيرة: تبديل جدول المقاسات بين سم والبوصة.
   التحويل حسابي بحت (سم ÷ 2.54)، ومفيش أي أرقام مخترعة. */
(function () {
  'use strict';
  var EN = (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;
  function boot() {
    var sec = document.getElementById('sizes');
    if (!sec) return;
    var table = sec.querySelector('table');
    if (!table) return;
    var rows = [].slice.call(table.querySelectorAll('tr')).slice(1);
    var cells = [];
    rows.forEach(function (tr) {
      var tds = tr.querySelectorAll('td');
      if (tds.length < 3) return;
      cells.push({ w: tds[1], h: tds[2], wv: parseFloat(tds[1].textContent), hv: parseFloat(tds[2].textContent) });
    });
    if (!cells.length) return;

    var note = sec.querySelector('#size-tol');
    var noteCm = note ? note.textContent : '';

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'unit-sw';
    btn.style.cssText = 'font:inherit;font-size:12.5px;font-weight:700;border:1px solid var(--line,#d9d9d9);background:transparent;color:inherit;border-radius:999px;padding:6px 12px;cursor:pointer;margin:0 0 10px';
    var head = sec.querySelector('h2');
    (head && head.parentNode ? head.parentNode : sec).insertBefore(btn, (head && head.nextSibling) || sec.firstChild);

    var inches = false;
    function label() {
      btn.textContent = inches
        ? (EN ? 'Show in cm' : 'اعرض بالسنتيمتر')
        : (EN ? 'Show in inches' : 'اعرض بالبوصة');
      if (head) head.textContent = inches
        ? (EN ? 'Sizes in inches' : 'المقاسات بالبوصة')
        : (EN ? 'Sizes in cm' : 'المقاسات بالسنتيمتر');
    }
    function render() {
      cells.forEach(function (c) {
        if (inches) {
          c.w.textContent = (c.wv / 2.54).toFixed(1);
          c.h.textContent = (c.hv / 2.54).toFixed(1);
        } else {
          c.w.textContent = String(c.wv);
          c.h.textContent = String(c.hv);
        }
      });
      var ths = table.querySelectorAll('th');
      if (ths.length >= 3) {
        ths[1].textContent = inches ? (EN ? 'Width (in)' : 'العرض (بوصة)') : (EN ? 'Width (cm)' : 'العرض (سم)');
        ths[2].textContent = inches ? (EN ? 'Length (in)' : 'الطول (بوصة)') : (EN ? 'Length (cm)' : 'الطول (سم)');
      }
      if (note) note.textContent = inches
        ? (EN ? 'Sizes may vary by 0.4 to 0.8 in.' : 'المقاسات ممكن تختلف ٠٫٤–٠٫٨ بوصة.')
        : noteCm;
      label();
    }
    btn.addEventListener('click', function () { inches = !inches; render(); });
    label();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
