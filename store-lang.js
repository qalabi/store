/* نَسيج — طبقة اللغات لمسارات /fr/ /de/ … */
(function () {
  'use strict';
  var L = window.NWL_FIXED_LANG, D = window.NWL_DICT || {};
  if (!L || L === 'ar' || L === 'en') return;
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEMPLATE: 1, TEXTAREA: 1 };
  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  /* قوالب: أي مفتاح فيه {0} أو {1} بيتطابق مع النص اللي مكانه أي حاجة */
  var RULES = [];
  Object.keys(D).forEach(function (k) {
    if (k.indexOf('{') < 0) return;
    var segs = k.split(/(\{\d+\}|\{[a-z]+\})/);
    var re = '', n = 0;
    for (var i = 0; i < segs.length; i++) {
      if (/^\{\d+\}$|^\{[a-z]+\}$/.test(segs[i])) { re += '(.+?)'; n++; }
      else re += esc(segs[i]);
    }
    if (!n) return;
    var names = [];
    for (var q = 0; q < segs.length; q++) { var mm = /^\{([^}]+)\}$/.exec(segs[q]); if (mm) names.push(mm[1]); }
    RULES.push({ rx: new RegExp('^' + re + '$'), out: D[k], n: n, names: names });
  });
  RULES.sort(function (a, b) { return b.rx.source.length - a.rx.source.length; });
  function tr(t, d) {
    d = d || 0;
    if (d > 3) return t;  /* حاجز ضد أي عودية لا نهائية */
    var k = norm(t), v = D[k];
    var lead = /^\s*/.exec(t)[0], trail = /\s*$/.exec(t)[0];
    if (v !== undefined) return lead + v + trail;
    /* شرطة في الأول: «— الهوية وكلمات المرور» (جزء تاني من سطر مركّب) */
    var leadDash = /^([—–])\s*(.+)$/.exec(k);
    if (leadDash) {
      var ld = D[norm(leadDash[2])];
      if (ld !== undefined) return lead + leadDash[1] + ' ' + ld + trail;
    }
    /* «المصدر: …» — بادئة معروفة + بقية معروفة */
    var ci = k.indexOf(': ');
    if (ci > 0) {
      var pre = k.slice(0, ci + 1), rest = k.slice(ci + 2);
      var pv2 = D[norm(pre)], rv2 = D[norm(rest)];
      if (pv2 !== undefined && rv2 !== undefined) return lead + pv2 + ' ' + rv2 + trail;
    }
    /* عناوين مرقّمة: «2. خطة النشر» — الرقم يفضل والبقية تتترجم */
    var num = /^(\d+)\.\s*(.+)$/.exec(k);
    if (num) {
      var nv = D[norm(num[2])];
      if (nv !== undefined) return lead + num[1] + '. ' + nv + trail;
    }
    /* سطور مركّبة بـ« · » أو « — »: نترجم كل جزء لوحده */
    var sep = (k.indexOf(' · ') > -1 || /[·—]$/.test(k) || / [—–] /.test(k)) ? ' · ' : null;
    var dm = (sep && k.indexOf(' · ') < 0) ? /^(.+?)\s*[—–-]\s*(.+)$/.exec(k) : null;
    if (!sep && dm) { k = dm[1] + ' · ' + dm[2]; sep = ' · '; }
    var trailSep = '';
    if (sep && /[·—]$/.test(k)) { trailSep = ' ' + k.slice(-1) + ' '; k = k.replace(/\s*[·—]$/, ''); }
    if (sep) {
      var parts = k.split(sep), ch = false;
      var all = true;
      for (var q = 0; q < parts.length; q++) {
        var pv = D[norm(parts[q])];
        if (pv !== undefined) { parts[q] = pv; ch = true; continue; }
        var sub = tr(parts[q], d + 1);  /* «2. خطة النشر» → القاعدة المرقّمة */
        if (sub !== parts[q]) { parts[q] = sub; ch = true; } else { all = false; }
      }
      /* لو جزء واحد على الأقل مش مترجم: ما نخلطش لغتين في سطر واحد */
      if (ch && all) return lead + parts.join(sep) + trailSep + trail;
    }
    for (var i = 0; i < RULES.length; i++) {
      var m = RULES[i].rx.exec(k);
      if (m) {
        var out = RULES[i].out, names = RULES[i].names;
        for (var j = m.length - 1; j >= 1; j--) {
          out = out.split('{' + names[j - 1] + '}').join(tr(m[j], d + 1));
          out = out.split('{' + (j - 1) + '}').join(tr(m[j], d + 1));
        }
        return lead + out + trail;
      }
    }
    return t;
  }
  var seen = new WeakMap();
  function walk() {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
      var p = n.parentNode && n.parentNode.nodeName;
      if (SKIP[p]) return NodeFilter.FILTER_REJECT;
      return norm(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    } });
    while (w.nextNode()) {
      var n = w.currentNode;
      if (!seen.has(n)) seen.set(n, n.nodeValue);
      var o = seen.get(n), v = tr(o);
      if (v !== o && n.nodeValue !== v) n.nodeValue = v;
    }
    for (var i = 0; i < ATTRS.length; i++) {
      var els = document.querySelectorAll('[' + ATTRS[i] + ']');
      for (var j = 0; j < els.length; j++) {
        var el = els[j], a = ATTRS[i], cur = el.getAttribute(a);
        if (!el.__hl) el.__hl = {};
        if (!(a in el.__hl)) el.__hl[a] = cur;
        var v2 = tr(el.__hl[a]);
        if (v2 !== cur) el.setAttribute(a, v2);
      }
    }
  }
  function start() {
    walk();
    new MutationObserver(function () { walk(); }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
