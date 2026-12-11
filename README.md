# CarDash — لوحة عدادات وفحص السيارة (OBD-II)

تطبيق مفتوح المصدر يعمل **محليًا بدون موقع ولا حساب**: عدادات حيّة، فحص الأعطال، فحص الوحدات، ثيمات قابلة للاستيراد، وكاميرا. يتصل بمحوّل **ELM327 بلوتوث**.
Open-source, local-only OBD-II dashboard for **Windows** (Electron) and **Android** (Capacitor). No server, no account, no tracking.

## Android (APK)
1. افتح صفحة **Releases** في هذا المستودع ونزّل أحدث `CarDash-*-android.apk` (أو من تبويب Actions ← آخر تشغيل ← Artifacts).
2. ثبّته على التابلت (اسمح بالتثبيت من مصدر غير معروف).
3. اقرن محوّل ELM327 من إعدادات البلوتوث (الرقم السري غالبًا `1234` أو `0000`)، ثم افتح CarDash واضغط **اتصال**.

لا تحتاج حسابًا. يمكن بناء الملف بنفسك: `cd android-app && npm ci && npm run sync && cd android && ./gradlew assembleDebug`.

> الأندرويد: لم يُختبر على سيارة حقيقية بعد. تسجيل الداش‑كام وتبويب يوتيوب غير متاحين فيه حاليًا.

## Windows
```
npm install
npm start        # تشغيل
npm test         # اختبارات
npm run dist     # بناء zip
```

## الثيمات / Themes
الإعدادات ← **الثيمات المستوردة** ← استيراد ملف `.cardashtheme` (ZIP يحوي `theme.json` و`theme.css` و`assets/`). الحزمة تنسيق وصور فقط، ولا يُنفَّذ أي سكربت منها.

## الهيكل / Layout
- `src/` — واجهة التطبيق ومنطق OBD (مشترك بين ويندوز وأندرويد) + ملفات Electron.
- `android-app/` — غلاف Capacitor وجسر البلوتوث.
- `.github/workflows/android.yml` — يبني الـAPK تلقائيًا.

## ملاحظات
الاستهلاك والمدى المتبقي **تقديريان** (من تدفق الهواء). فحص الوحدات والـMode 06 يعتمدان على ما تدعمه سيارتك ومحوّلك. مسح الأعطال يطلب تأكيدًا.

MIT License.

## ثيمات الإطار / Frame themes
`themes/camaro-ss-frame.cardashtheme` يرسم تصميمًا كاملًا (إطار + عدادات حيّة). لإنشاء ثيم مثله من أي صورة تصميم:
1. `python3 tools/make-frame.py design.png holes.json frame.webp` — يقص أماكن العدادات والسيارة من صورة التصميم ويترك الإطار (انظر `tools/camaro-ss-holes.json`).
2. اكتب `theme.json` (schema 2، layout `frame`) بإحداثيات العدادات والمربعات والساعة (انظر المثال داخل الحزمة).
3. اضغط الملفات zip باسم `.cardashtheme` واستورده من الإعدادات.
يمكن رفع أي صورة سيارة من الإعدادات ← «صورة السيارة» (تُقص الخلفية تلقائيًا).
