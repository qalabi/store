#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""نَسيج — مسارات لغات حقيقية /fr/ /de/ … بدل ?lang=en.

المصدر: i18n/src/*.html + i18n/cat.json (مفتاحه النص العربي).
الناتج: dist/ — العربي في الجذر، واللغات اللي ليها كتالوج في مجلداتها.
"""
import os, re, shutil, json

ROOT = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(ROOT, 'dist')
SRC = os.path.join(ROOT, 'i18n', 'src')
BASE = 'https://naseej.pages.dev'
LANGS = ['ar', 'en', 'fr', 'es', 'de', 'pt', 'ru', 'zh', 'hi', 'id', 'tr', 'ur']
RTL = {'ar', 'ur'}
PAGES = ['index', 'orders', '404']
KEEP = {'.git', 'dist', 'i18n', 'node_modules'}

cat = json.load(open(os.path.join(ROOT, 'i18n', 'cat.json'), encoding='utf-8')) if os.path.exists(os.path.join(ROOT, 'i18n', 'cat.json')) else {}
AVAIL = [l for l in LANGS if l in ('ar', 'en') or l in cat]


def url(page, lang):
    tail = '' if page == 'index' else page + '.html'
    return BASE + '/' if lang == 'ar' and not tail else (BASE + '/' + tail if lang == 'ar' else BASE + '/' + lang + '/' + tail)


def head_block(page, lang):
    out = ['<link rel="canonical" href="%s">' % url(page, lang)]
    for l in AVAIL:
        out.append('<link rel="alternate" hreflang="%s" href="%s">' % (l, url(page, l)))
    out.append('<link rel="alternate" hreflang="x-default" href="%s">' % url(page, 'ar'))
    return ''.join(out)


def absolutize(html):
    def sub(m):
        a, v = m.group(1), m.group(2)
        if v.startswith(('http://', 'https://', '//', '#', 'mailto:', 'data:', 'javascript:', '/')):
            return m.group(0)
        return a + '="' + BASE + '/' + v + '"'
    return re.sub(r'(href|src)="([^"]+)"', sub, html)


def sitemap():
    rows = []
    for page in PAGES:
        if page == '404':
            continue
        for l in AVAIL:
            rows.append('  <url><loc>%s</loc>' % url(page, l))
            for l2 in AVAIL:
                rows.append('    <xhtml:link rel="alternate" hreflang="%s" href="%s"/>' % (l2, url(page, l2)))
            rows.append('    <xhtml:link rel="alternate" hreflang="x-default" href="%s"/>' % url(page, 'ar'))
            rows.append('  </url>')
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
            + '\n'.join(rows) + '\n</urlset>\n')


def main():
    if os.path.isdir(DIST):
        shutil.rmtree(DIST)
    os.makedirs(DIST)
    for name in os.listdir(ROOT):
        if name in KEEP or name.endswith('.html') or name in ('sitemap.xml', 'build-langs.py'):
            continue
        s, d = os.path.join(ROOT, name), os.path.join(DIST, name)
        shutil.copytree(s, d) if os.path.isdir(s) else shutil.copy2(s, d)
    n = 0
    for page in PAGES:
        src = open(os.path.join(SRC, page + '.html'), encoding='utf-8').read()
        for lang in AVAIL:
            h = src
            d = 'rtl' if lang in RTL else 'ltr'
            h = re.sub(r'<html[^>]*>', '<html lang="%s" dir="%s" data-site="store">' % (lang, d), h, count=1)
            h = re.sub(r'<link rel="canonical"[^>]*>', '', h)
            h = re.sub(r'<link rel="alternate" hreflang="[^"]*"[^>]*>', '', h)
            h = absolutize(h)
            h = h.replace('</head>', head_block(page, lang) + '</head>', 1)
            # اللغة مثبتة من المسار قبل أي سكربت
            h = h.replace('</head>', '<script>window.NWL_FIXED_LANG="%s";</script>' % lang + '</head>', 1)
            if lang not in ('ar', 'en'):
                data = json.dumps(cat.get(lang, {}), ensure_ascii=False).replace('</', '<\\/')
                boot = ('<script>window.NWL_LANG="%s";window.NWL_DICT=%s;</script>'
                        '<script src="%s/store-lang.js?v=1" defer></script>') % (lang, data, BASE)
                h = h.replace('</head>', boot + '</head>', 1)
            if lang == 'ar':
                out = os.path.join(DIST, 'index.html' if page == 'index' else page + '.html')
            else:
                os.makedirs(os.path.join(DIST, lang), exist_ok=True)
                out = os.path.join(DIST, lang, 'index.html' if page == 'index' else page + '.html')
            open(out, 'w', encoding='utf-8').write(h)
            n += 1
    open(os.path.join(DIST, 'sitemap.xml'), 'w', encoding='utf-8').write(sitemap())
    print('avail:', ','.join(AVAIL), '| pages:', len(PAGES), '| files:', n)


if __name__ == '__main__':
    main()
