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
