# النشر — naseej.pages.dev

**المتجر بينتشر برفع مجلد، مش بـpush.**

- مشروع Cloudflare Pages اسمه `naseej` (account `c2872941490209a13f1bb6149ee012ca`) ومش مربوط بـGit؛ كل المشاريع على الحساب مكتوب عليها "No Git connection".
- الرفع على GitHub هنا بيحفظ الكود بس. مفيش بناء تلقائي، ومفيش زرار "Retry deployment".

## طريقة النشر
1. من الريبو: `zip -qr /tmp/naseej.zip . -x '.git/*' -x 'docs/*'`
2. لوحة Cloudflare ← Workers & Pages ← naseej ← **Create deployment**.
3. اختَر **Production**، ارفع الـzip، استنى لحد "All files were successfully uploaded"، وبعدها **Save and deploy**.
4. تأكيد من برّه: `curl -s https://naseej.pages.dev/<file> | head` وافتح الموقع وشوف التغيير بعينك.

> ملاحظة: فتح صفحة المشروع بالرابط المباشر بترجع صفحة فاضية أحيانًا؛ التنقّل من الشريط الجانبي (Workers & Pages ← naseej) بيشتغل.

لو عايزين push ينشر لوحده، لازم ربط المشروع بـGitHub من Settings ← Build ← Connect to Git (بيحتاج تفويض Cloudflare على حساب GitHub).

## Snapshot rule (added 2026-12-24)

This project is a Cloudflare Pages **Direct Upload** project: there is no Git connection, and we are not adding one. Upload with `wrangler pages deploy` using the token from the vault.

Before every upload:

1. Snapshot the **published** files into `_snapshots/YYYY-MM-DD/` by fetching the live URLs, with `MANIFEST.txt` recording HTTP status, byte size and a short sha256 per file.
2. Commit with a message giving the date and what changed.
3. Then upload.

Rolling back is a checkout of a snapshot commit, never a rewrite. Latest snapshot: `_snapshots/2026-12-24/` (index.html 90,856 bytes).

## 2026-12-26 deploy
Uploaded the Masar footer line + the shared mail block (masar-mail.js v3) via the Cloudflare dashboard (Direct Upload, Production). Snapshot of what was live before the upload is in _snapshots/2026-12-26/ with its MANIFEST. Verified live after the deploy.
