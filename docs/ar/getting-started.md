<div dir="rtl">

# البدء السريع

[English](../en/getting-started.md)

## ١. التثبيت

تحتاج إلى:

- **Node.js الإصدار 22.12 أو أحدث**: ‏<https://nodejs.org>
- **متصفح Google Chrome أو Microsoft Edge**: تستخدم العُدّة المتصفح الموجود على جهازك. إن لم يوجد، ينزّل Remotion متصفحه الخاص (نحو ١٠٠ ميجابايت) عند أول تصدير.
- **Git** لنسخ المستودع.
- **FFmpeg** في مسار النظام اختياري، لأن Remotion يأتي بنسخته الخاصة للترميز.

```bash
git clone https://github.com/amj199390/arabic-motion-kit.git
cd arabic-motion-kit
npm install
```

## ٢. افحص الجهاز

```bash
npm run doctor
```

يفحص التقرير Node وnpm وGit وFFmpeg والمتصفح وRemotion والخطوط المضمَّنة والمساحة الفارغة، ويتعرّف على المعالج والذاكرة والرسوميات، ثم يقترح إعدادات التصدير. العلامة ✖ تعني مشكلة يجب إصلاحها، والعلامة ! للمعلومات فقط.

## ٣. صدّر أول فيديو

```bash
npm run amk -- render TitleReveal --preset draft
```

يجمّع التشغيل الأول المشروع في حزمة (من ١٠ إلى ٣٠ ثانية)، ثم يعيد استخدام الحزمة ما دامت الملفات المصدرية لم تتغيّر. يُحفظ الفيديو في المجلد `out/`، ويتحقّق منه FFprobe: يجب أن تطابق الدقة وعدد الإطارات في الثانية والمدة والترميز ما طُلب.

غيّر المحتوى من سطر الأوامر:

```bash
npm run amk -- render TitleReveal --set kicker="الحلقة ٢" --set title="كيف تكتب *عنوانًا* لا يُنسى؟" --format portrait --theme sand
```

- ضع الكلمات بين `*نجمتين*` لتلوينها بلون التمييز.
- تُقرأ قيم `--set` بصيغة JSON حين يمكن، فيكون `--set holdSeconds=4` رقمًا، و`--set 'items=["أ","ب"]'` قائمة.
- في PowerShell على Windows، ضع النص العربي بين علامتَي تنصيص مزدوجتين.

أو احفظ الخصائص في ملف:

```bash
npm run amk -- render QuoteCard --props examples/props/quote-card.json
```

لكل قالب مثال كامل في المجلد [`examples/props/`](../../examples/props). ويعرض الأمر `npm run amk -- list QuoteCard` كل خصائص القالب وأنواعها.

## ٤. المعاينة والتعديل المرئي

```bash
npm run studio
```

يفتح Remotion Studio في المتصفح. اختر القالب من القائمة الجانبية، وعدّل الخصائص في اللوحة اليمنى، وتنقّل في الخط الزمني.

تعديلات الخصائص في Studio **تُحفظ في الملف `src/Root.tsx`** قيمًا افتراضية جديدة. راجعها بالأمر `git diff`، وتراجع عنها بالأمر `git checkout src/Root.tsx` إن كنت تجرّب فقط.

لرؤية الهوامش الآمنة أثناء العمل، شغّل Studio مع المتغير `REMOTION_AMK_GUIDES=1` (في PowerShell: ‏`$env:REMOTION_AMK_GUIDES=1; npm run studio`)، أو صدّر صورة ثابتة مع الخيار `--guides`.

## ٥. المقاسات والسمات والجودة

| الخيار     | القيم                                                                             |
| ---------- | --------------------------------------------------------------------------------- |
| `--format` | `landscape` ‏1920×1080 · `portrait` ‏1080×1920 · `square` ‏1080×1080              |
| `--theme`  | `midnight` · `sand` · `emerald` · `ink`                                           |
| `--accent` | أي لون سداسي، مثل `--accent "#1DA1F2"`، ويُختار لون النص فوقه تلقائيًا ليكون مقروءًا |
| `--preset` | `draft` نصف الدقة وسريع · `standard` الافتراضي · `final` أعلى جودة                |
| `--codec`  | `h264` ‏(.mp4) · `prores` ‏(.mov) · `vp9` ‏(.webm) · `gif`                        |

## ٦. طبقات شفافة لبرنامج المونتاج

```bash
npm run amk -- render LowerThird --props examples/props/lower-third.json --transparent
# ← ملف .mov بترميز ProRes 4444 مع قناة شفافية

npm run amk -- render LowerThird --transparent --codec vp9
# ← ملف .webm شفاف وأصغر حجمًا بكثير
```

## حل المشكلات

| المشكلة                      | الحل                                                                               |
| ---------------------------- | ---------------------------------------------------------------------------------- |
| `Unknown prop for …`         | اسم الخاصية مكتوب خطأ. يعرض `amk list <template>` الأسماء الصحيحة.                 |
| `Invalid props for …`        | قيمة تخالف قاعدة (عنوان فارغ، سمة غير معروفة…). تذكر الرسالة اسم الخاصية.          |
| إطارات فارغة أو سوداء        | أضف `--gl swangle`. نادرة، وترتبط بتعريف الرسوميات.                                |
| لم يُعثر على Chrome           | اضبط `AMK_BROWSER_EXECUTABLE` على المسار الكامل لملف `chrome.exe` أو `msedge.exe`. |
| الجهاز يبطؤ كثيرًا            | خفّض `--concurrency` إلى 1، واستخدم `--preset draft` أثناء العمل.                   |
| تحتاج إلى تفاصيل الخطأ كاملة | اضبط `AMK_DEBUG=1`.                                                                |

التالي: [القوالب](templates.md) · [الترجمة](captions.md) · [الأداء](performance.md)

</div>
