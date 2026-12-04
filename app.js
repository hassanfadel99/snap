/**
 * Snap Hassan (سناب حسن) — Direct Video Downloader Web Application
 * تطوير: حسن فاضل (@h2f2s)
 *
 * المزايا:
 * - جلب تلقائي فور اللصق + تشغيل تلقائي للمعاينة مع تحكم الإيقاف وكتم الصوت.
 * - حفظ مباشر مع شريط نسبة مئوية فعلي واسم ملف ينتهي بـ (تم التحميل بواسطة سناب حسن).
 * - اختيار مجلد حفظ مخصص على الجهاز (File System Access API) في الإعدادات.
 * - أدوات صناع المحتوى: نسخ الوصف، حفظ صورة الغلاف HD، وتحميل ألبوم الصور في ملف ZIP واحد.
 * - شعارات SVG حقيقية + تلوين ديناميكي حسب المنصة + عداد تحميلات حي + أسئلة شائعة + نبذة عن البرنامج والمطور.
 */

(function () {
  "use strict";

  const CONFIG = {
    defaultApiBase: "https://downlod.sabahfadel9.workers.dev",
    brandSignatureAr: "تم التحميل بواسطة سناب حسن",
    mandatoryFolderName: "تحميلات سناب حسن",
    developer: {
      nameAr: "حسن فاضل",
      nameEn: "Hassan Fadel",
      telegramUsername: "h2f2s",
      telegramUrl: "https://t.me/h2f2s",
      instagramUsername: "hh22f.f",
      instagramUrl: "https://instagram.com/hh22f.f",
    },
  };

  const DEFAULT_SETTINGS = {
    lang: "ar",
    dark: false,
    defaultQuality: "hd",
    autoFetch: true,
    autoPlay: true,
    startMuted: false,
    streamDownload: true,
    saveHistory: true,
    apiBase: CONFIG.defaultApiBase,
  };

  const state = {
    settings: loadSettings(),
    visitorId: getOrCreateVisitorId(),
    platformsStatus: { tiktok: true, instagram: true, twitter: true, facebook: true, pinterest: true, reddit: true },
    currentMedia: null,
    currentUrl: "",
    customDirHandle: null,
    deferredPwaPrompt: null,
    isExtracting: false,
    activeDownload: null, // { abortController, filename, qualityTag, coverUrl, minimized, pct, received, total }
  };

  /* ============================================================================
   * شعارات SVG الحقيقية وألوان المنصات الديناميكية
   * ============================================================================ */

  const PLATFORMS = [
    {
      key: "tiktok",
      name: "TikTok",
      ar: "بدون علامة + MP3",
      en: "No-WM + MP3",
      accent: "#ec4899",
      glow: "rgba(236, 72, 153, 0.2)",
      bg: "linear-gradient(135deg, #0f172a, #ec4899)",
      svg: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg>',
    },
    {
      key: "instagram",
      name: "Instagram",
      ar: "ريلز ومنشورات",
      en: "Reels & Posts",
      accent: "#db2777",
      glow: "rgba(219, 39, 119, 0.2)",
      bg: "linear-gradient(135deg, #f59e0b, #db2777, #7c3aed)",
      svg: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>',
    },
    {
      key: "twitter",
      name: "X / Twitter",
      ar: "فيديو و GIF وصور",
      en: "Video, GIF & Photos",
      accent: "#334155",
      glow: "rgba(51, 65, 85, 0.22)",
      bg: "linear-gradient(135deg, #0f172a, #334155)",
      svg: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
    },
    {
      key: "facebook",
      name: "Facebook",
      ar: "ريلز HD و SD",
      en: "HD & SD Reels",
      accent: "#2563eb",
      glow: "rgba(37, 99, 235, 0.22)",
      bg: "linear-gradient(135deg, #2563eb, #1d4ed8)",
      svg: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z"/></svg>',
    },
    {
      key: "pinterest",
      name: "Pinterest",
      ar: "فيديو وصور أصلية",
      en: "Video & Originals",
      accent: "#e11d48",
      glow: "rgba(225, 29, 72, 0.2)",
      bg: "linear-gradient(135deg, #e11d48, #be123c)",
      svg: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12.017 2C6.486 2 2 6.486 2 12.017c0 4.242 2.636 7.868 6.357 9.318-.088-.792-.167-2.008.035-2.873.182-.78 1.175-4.978 1.175-4.978s-.3-.6-.3-1.487c0-1.393.807-2.433 1.812-2.433.854 0 1.267.641 1.267 1.41 0 .859-.547 2.144-.83 3.334-.236.998.5 1.812 1.483 1.812 1.78 0 3.149-1.877 3.149-4.585 0-2.398-1.723-4.075-4.184-4.075-2.85 0-4.522 2.138-4.522 4.347 0 .861.331 1.784.745 2.286.082.1.094.187.069.288-.076.314-.245.998-.278 1.137-.044.183-.145.222-.335.134-1.249-.581-2.03-2.407-2.03-3.874 0-3.154 2.292-6.052 6.608-6.052 3.469 0 6.165 2.473 6.165 5.776 0 3.447-2.173 6.22-5.19 6.22-1.013 0-1.965-.525-2.291-1.148l-.623 2.378c-.226.869-.835 1.958-1.244 2.621.937.29 1.931.446 2.962.446 5.531 0 10.017-4.486 10.017-10.017C22.034 6.486 17.548 2 12.017 2z"/></svg>',
    },
    {
      key: "reddit",
      name: "Reddit",
      ar: "مقاطع وصور",
      en: "Videos & Images",
      accent: "#f97316",
      glow: "rgba(249, 115, 22, 0.2)",
      bg: "linear-gradient(135deg, #f97316, #ea580c)",
      svg: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10zm6.67-10.67a1.46 1.46 0 0 0-2.47-1.05 7.12 7.12 0 0 0-3.85-1.23l.65-3.08 2.13.45a1 1 0 1 0 .14-.65l-2.38-.5a.35.35 0 0 0-.41.26l-.73 3.44a7.14 7.14 0 0 0-3.89 1.23 1.46 1.46 0 1 0-1.61 2.39 2.87 2.87 0 0 0-.04.44c0 2.24 2.61 4.06 5.83 4.06s5.83-1.82 5.83-4.06a2.87 2.87 0 0 0-.04-.44 1.46 1.46 0 0 0 .84-1.26zM9.27 13a1 1 0 1 1 1-1 1 1 0 0 1-1 1zm5.46 0a1 1 0 1 1 1-1 1 1 0 0 1-1 1zm-5.26 2.25a.35.35 0 0 1 .49 0 3.7 3.7 0 0 0 4.08 0 .35.35 0 0 1 .49.5 4.35 4.35 0 0 1-5.06 0 .35.35 0 0 1 0-.5z"/></svg>',
    },
  ];

  /* ============================================================================
   * قاموس الترجمة الكامل (العربية / English)
   * ============================================================================ */

  const I18N = {
    ar: {
      brandName: "سناب حسن",
      brandSub: "حفظ مباشر بجودة HD",
      navHome: "التحميل",
      navSettings: "الإعدادات",
      navFaq: "الأسئلة",
      navAbout: "عن البرنامج والمطور",
      install: "📲 تثبيت",
      langBtn: "English",
      heroPill: "⚡ مجاني 100% • بدون علامة مائية • حفظ مباشر",
      heroTitle: "حمّل فيديوهاتك المفضلة بأعلى جودة",
      heroDesc: "الصق رابط أي مقطع من تيك توك، إنستغرام، إكس، فيسبوك، بنترست، أو ريديت — ليبدأ الاستخراج والمعاينة تلقائياً مع إمكانية الحفظ الفوري على جهازك.",
      placeholder: "الصق رابط الفيديو هنا وسيتم الجلب تلقائياً...",
      paste: "📋 لصق",
      fetch: "🔍 جلب الفيديو",
      fetching: "⏳ جاري الاستخراج...",
      skStatus: "جاري استخراج الجودات المتاحة وفحص الأحجام الحقيقية...",
      autoFetchOn: "✨ الجلب التلقائي عند اللصق مفعّل",
      autoFetchOff: "🔎 اضغط (جلب الفيديو) بعد لصق الرابط",
      saveFolderDefault: "📂 تحميلات سناب حسن (التنزيلات)",
      bnavDownload: "التحميل",
      bnavHistory: "السجل",
      bnavSettings: "الإعدادات",
      bnavAbout: "حول",
      lockedBrandBadge: "🔒 مفعّل دائماً",
      historyEmptyTitle: "لا توجد تحميلات مسجلة بعد",
      historyEmptySub: "أي فيديو تقوم بجلبه سيظهر هنا لتسهيل الرجوع إليه لاحقاً.",
      saveFolderHintPrefix: "📁 مكان الحفظ: ",
      saveFolderDefaultShort: "التنزيلات الافتراضية",
      platformsHeading: "🌐 المنصات المدعومة",
      platformsSub: "حالة السيرفرات المباشرة",
      historyHeading: "🕒 آخر تحميلاتك على هذا الجهاز",
      clearHistory: "🗑 مسح السجل",
      reloadBtn: "🔄 إعادة الجلب",
      settingsHeading: "⚙️ الإعدادات ومكان الحفظ",
      resetSettings: "↺ استعادة الافتراضي",
      grpSaveTitle: "📁 مكان الحفظ وتسمية الملفات",
      lblSavePath: "مجلد الحفظ على جهازك",
      saveFolderNote: "يمكنك اختيار مجلد مخصص مباشرة على متصفحات Chrome و Edge، أو الحفظ في التنزيلات تلقائياً على بقية الأجهزة.",
      pickFolder: "📂 اختيار مجلد الحفظ",
      resetFolder: "✕ الافتراضي",
      lblBrandName: 'توقيع اسم الملف بـ "سناب حسن"',
      lblStreamSave: "الحفظ الذكي مع شريط نسبة مئوية",
      subStreamSave: "يعرض نسبة التحميل الفعلية ويطبق اسم الملف العربي بدقة",
      grpPlaybackTitle: "🎬 التحميل والمعاينة التلقائية",
      lblDefaultQuality: "الجودة المفضلة",
      subDefaultQuality: "تمييز الجودة الافتراضية المفضلة لديك",
      lblAutoFetch: "الجلب التلقائي فور اللصق",
      subAutoFetch: "استخراج الفيديو فوراً بمجرد لصق الرابط",
      lblAutoPlay: "التشغيل التلقائي للفيديو بعد الاستخراج",
      subAutoPlay: "تشغيل المعاينة مباشرة مع إمكانية الإيقاف بضغطة زر",
      lblStartMuted: "بدء التشغيل التلقائي بصوت مكتوم",
      subStartMuted: "يضمن التشغيل الفوري على جميع المتصفحات مع زر فتح الصوت",
      grpGeneralTitle: "🎨 الواجهة، السجل، والاتصال",
      lblLang: "لغة الموقع",
      subLang: "العربية (RTL) أو English (LTR)",
      lblTheme: "المظهر",
      subTheme: "الوضع الفاتح أو الداكن",
      lblSaveHistory: "حفظ سجل التحميلات على الجهاز",
      subSaveHistory: "يبقى محلياً في متصفحك فقط ولا يُرسل لأي طرف",
      lblApiBase: "رابط سيرفر الاستخراج (API)",
      saveApiBtn: "حفظ",
      faqHeading: "❓ الأسئلة الشائعة",
      aboutAppBadge: "🚀 نبذة حول البرنامج",
      aboutAppTitle: "برنامج سناب حسن للتحميل السريع",
      aboutAppDesc: "منصة ويب عربية مجانية وسريعة تتيح لك تحميل وحفظ الفيديوهات بدون علامة مائية، واستخراج الصوت MP3، وحفظ ألبومات الصور بملف ZIP واحد مباشرة على جهازك بدون الحاجة لتسجيل الدخول أو تثبيت برامج ثقيلة.",
      aboutDevBadge: "👨‍💻 عن المطور",
      devFullName: "حسن فاضل",
      devRole: "",
      devBio: "مهتم بتطوير أدوات الويب الحديثة والتطبيقات السريعة بتصاميم أنيقة وتجربة مستخدم مريحة. يسعدني تواصلك لأي اقتراح أو دعم فني.",
      btnTgLabel: "تيليجرام (@h2f2s)",
      btnIgLabel: "إنستغرام (@hh22f.f)",
      footerRights: "جميع الحقوق محفوظة © سناب حسن — تطوير",
      footerDev: "حسن فاضل (@h2f2s)",
      saveHd: "💎 حفظ بأعلى جودة HD",
      saveHdSub: "أوضح دقة متاحة للمقطع",
      saveSingle: "⬇️ حفظ الفيديو (أفضل جودة)",
      saveSingleSub: "الدقة الأصلية المتاحة",
      saveSd: "⚡ حفظ بجودة أقل SD",
      saveSdSub: "حجم أخف وسرعة حفظ أعلى",
      saveMp3: "🎵 حفظ الصوت MP3",
      saveMp3Sub: "استخراج الملف الصوتي فقط",
      savePhoto: "⬇️ حفظ الصورة",
      btnPause: "⏸ إيقاف",
      btnPlay: "▶️ تشغيل",
      btnMute: "🔇 كتم",
      btnUnmute: "🔊 تشغيل الصوت",
      btnHidePreview: "👁 إخفاء المعاينة",
      btnShowPreview: "👁 إظهار المعاينة",
      copyCaption: "📋 نسخ الوصف",
      saveCover: "🖼 حفظ الغلاف HD",
      downloadZip: "📦 تحميل الألبوم (ZIP)",
      fileWillSaveAs: "📄 سيُحفظ باسم: ",
      savedSuccess: "✅ تم حفظ الملف بنجاح!",
      savedFolderSuccess: "✅ تم الحفظ داخل المجلد المختار: ",
      copiedCaption: "✅ تم نسخ الوصف بنجاح!",
      dlModalTitle: "جاري تحميل الملف...",
      dlModalConnecting: "جاري الاتصال بالسيرفر وتجهيز الملف...",
      dlModalDownloading: "جاري تنزيل الملف على جهازك...",
      dlModalSaving: "جاري الحفظ النهائي على الجهاز...",
      dlModalBgBtn: "⏬ استمرار في الخلفية",
      dlModalCancelBtn: "❌ إلغاء التحميل",
      dlCancelledToast: "⏹ تم إلغاء التحميل بنجاح",
      dlMovedToBgToast: "⏬ مستمر بالتحميل في الخلفية — اضغط الشريط بالأسفل للمتابعة",
      dlBusyToast: "⏳ يوجد تحميل جارٍ حالياً، تم فتح نافذة المتابعة",
      mobileFolderNote: "📱 على هواتف أندرويد وآيفون، يحفظ المتصفح الملفات تلقائياً في مجلد التنزيلات (Downloads) لأسباب أمنية من النظام، مع تطبيق الاسم المخصص (سناب حسن) تلقائياً.",
      mobileFolderUnsupported: "📱 اختيار مجلد مخصص متاح على الحاسوب فقط (Chrome/Edge)؛ أما على الهاتف فيُحفظ تلقائياً في التنزيلات بالاسم المخصص.",
      faqs: [
        {
          q: "أين يُحفظ الفيديو بعد التحميل على الهاتف (أندرويد وأيفون)؟",
          a: "على أندرويد يُحفظ مباشرة في مجلد التنزيلات (Downloads) ويظهر في الاستوديو. على أيفون (Safari) يُحفظ في تطبيق الملفات (Files ← التنزيلات) ويمكنك نقله للاستوديو بضغطة (حفظ الفيديو). كما يمكنك تحديد مجلد مخصص من قسم الإعدادات على متصفحات Chrome و Edge.",
        },
        {
          q: "لماذا لا يمكن تحميل بعض الفيديوهات من حسابات خاصة؟",
          a: "يعمل سناب حسن بدون تسجيل دخول حفاظاً على خصوصيتك، لذلك يدعم فقط المقاطع العامة (Public). الحسابات الخاصة محمية من قِبل المنصة نفسها ولا يمكن سحبها.",
        },
        {
          q: "هل الموقع مجاني وهل يوجد حد يومي للتحميل؟",
          a: "نعم، الموقع مجاني بالكامل بدون علامات مائية وبدون تسجيل حساب، مع حماية عادلة للطلبات تضمن سرعة واستقرار السيرفر لجميع المستخدمين.",
        },
        {
          q: "كيف أستخدم سناب حسن كتطبيق على شاشة الهاتف؟",
          a: "اضغط على زر (📲 تثبيت) في الشريط العلوي، أو من قائمة المتصفح اختر (الإضافة إلى الشاشة الرئيسية / Add to Home Screen) وسيعمل بملء الشاشة كتطبيق مستقل.",
        },
      ],
    },
    en: {
      brandName: "Snap Hassan",
      brandSub: "Direct HD Saver",
      navHome: "Download",
      navSettings: "Settings",
      navFaq: "FAQ",
      navAbout: "About & Dev",
      install: "📲 Install",
      langBtn: "العربية",
      heroPill: "⚡ 100% Free • No Watermark • Direct Save",
      heroTitle: "Download Your Favorite Videos in True HD",
      heroDesc: "Paste any link from TikTok, Instagram, X, Facebook, Pinterest, or Reddit — auto-extracts and previews immediately with direct saving to your device.",
      placeholder: "Paste video link here for instant fetch...",
      paste: "📋 Paste",
      fetch: "🔍 Get Video",
      fetching: "⏳ Extracting...",
      skStatus: "Extracting available qualities & verifying real file sizes...",
      autoFetchOn: "✨ Auto-fetch on paste is ON",
      autoFetchOff: "🔎 Tap (Get Video) after pasting a link",
      saveFolderDefault: "📂 Snap Hassan Downloads",
      bnavDownload: "Download",
      bnavHistory: "History",
      bnavSettings: "Settings",
      bnavAbout: "About",
      lockedBrandBadge: "🔒 Always On",
      historyEmptyTitle: "No downloads yet",
      historyEmptySub: "Any video you fetch will appear here for quick access.",
      saveFolderHintPrefix: "📁 Save to: ",
      saveFolderDefaultShort: "Default Downloads",
      platformsHeading: "🌐 Supported Platforms",
      platformsSub: "Live server status",
      historyHeading: "🕒 Recent Downloads on This Device",
      clearHistory: "🗑 Clear History",
      reloadBtn: "🔄 Fetch Again",
      settingsHeading: "⚙️ Settings & Save Location",
      resetSettings: "↺ Reset Defaults",
      grpSaveTitle: "📁 Save Location & Filenames",
      lblSavePath: "Device Save Folder",
      saveFolderNote: "Choose a custom folder directly on Chrome & Edge, or save automatically to Downloads on other browsers/iOS.",
      pickFolder: "📂 Choose Save Folder",
      resetFolder: "✕ Default",
      lblBrandName: 'Sign filename with "Snap Hassan"',
      lblStreamSave: "Smart save with live % progress bar",
      subStreamSave: "Shows real-time download progress and applies custom Arabic filename",
      grpPlaybackTitle: "🎬 Download & Auto-Preview",
      lblDefaultQuality: "Preferred Quality",
      subDefaultQuality: "Highlight your preferred default resolution",
      lblAutoFetch: "Auto-fetch immediately on paste",
      subAutoFetch: "Start extracting as soon as you paste a valid link",
      lblAutoPlay: "Auto-play video preview after extraction",
      subAutoPlay: "Plays automatically with instant pause/stop controls",
      lblStartMuted: "Start auto-preview muted",
      subStartMuted: "Ensures instant autoplay across all browsers with unmute button",
      grpGeneralTitle: "🎨 Interface, History & Server",
      lblLang: "Website Language",
      subLang: "Arabic (RTL) or English (LTR)",
      lblTheme: "Appearance",
      subTheme: "Light or Dark mode",
      lblSaveHistory: "Save download history locally",
      subSaveHistory: "Stored privately in your browser only",
      lblApiBase: "Extraction Server (API URL)",
      saveApiBtn: "Save",
      faqHeading: "❓ Frequently Asked Questions",
      aboutAppBadge: "🚀 About the App",
      aboutAppTitle: "Snap Hassan Fast Downloader",
      aboutAppDesc: "A free, fast web platform to download watermark-free videos, extract MP3 audio, and pack photo albums into a single ZIP file directly on your device — no login required.",
      aboutDevBadge: "👨‍💻 About the Developer",
      devFullName: "Hassan Fadel",
      devRole: "",
      devBio: "Focused on building modern, fast web tools and clean apps with a smooth user experience. Feel free to reach out for suggestions or support.",
      btnTgLabel: "Telegram (@h2f2s)",
      btnIgLabel: "Instagram (@hh22f.f)",
      footerRights: "All rights reserved © Snap Hassan — Developed by",
      footerDev: "Hassan Fadel (@h2f2s)",
      saveHd: "💎 Save Highest Quality HD",
      saveHdSub: "Sharpest available resolution",
      saveSingle: "⬇️ Save Video (Best Quality)",
      saveSingleSub: "Original available quality",
      saveSd: "⚡ Save Lighter Quality SD",
      saveSdSub: "Smaller size, faster download",
      saveMp3: "🎵 Save MP3 Audio",
      saveMp3Sub: "Audio track only",
      savePhoto: "⬇️ Save Photo",
      btnPause: "⏸ Pause",
      btnPlay: "▶️ Play",
      btnMute: "🔇 Mute",
      btnUnmute: "🔊 Unmute",
      btnHidePreview: "👁 Hide Preview",
      btnShowPreview: "👁 Show Preview",
      copyCaption: "📋 Copy Caption",
      saveCover: "🖼 Save HD Cover",
      downloadZip: "📦 Download Album (ZIP)",
      fileWillSaveAs: "📄 File name: ",
      savedSuccess: "✅ File saved successfully!",
      savedFolderSuccess: "✅ Saved inside chosen folder: ",
      copiedCaption: "✅ Caption copied!",
      dlModalTitle: "Downloading file...",
      dlModalConnecting: "Connecting to server...",
      dlModalDownloading: "Downloading to your device...",
      dlModalSaving: "Saving file to storage...",
      dlModalBgBtn: "⏬ Continue in Background",
      dlModalCancelBtn: "❌ Cancel Download",
      dlCancelledToast: "⏹ Download cancelled",
      dlMovedToBgToast: "⏬ Continuing in background — tap the bottom bar anytime",
      dlBusyToast: "⏳ A download is already in progress",
      mobileFolderNote: "📱 On Android & iPhone, browsers automatically save files into your Downloads folder for system security, while preserving the custom Snap Hassan filename.",
      mobileFolderUnsupported: "📱 Custom folder selection is supported on Desktop Chrome/Edge only. On phones, files save directly to Downloads with the custom name.",
      faqs: [
        {
          q: "Where are downloaded videos saved on Android and iPhone?",
          a: "On Android, files go directly to your Downloads folder and Gallery. On iPhone (Safari), files save to the Files app (Downloads) where you can tap Save Video. On Chrome/Edge desktop or Android, you can pick a custom folder in Settings.",
        },
        {
          q: "Why can't private account videos be downloaded?",
          a: "Snap Hassan requires no login to protect your privacy, so only public posts can be fetched.",
        },
        {
          q: "Is Snap Hassan free and unlimited?",
          a: "Yes, completely free with no watermarks or registration, backed by fair rate limits to keep speeds fast for everyone.",
        },
        {
          q: "How can I install Snap Hassan as an app?",
          a: "Tap the Install button in the top bar, or choose 'Add to Home Screen' from your browser menu.",
        },
      ],
    },
  };

  /* ============================================================================
   * أدوات الإعدادات والتخزين المحلي
   * ============================================================================ */

  function loadSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem("snaphassan_settings_v1") || "{}");
      return { ...DEFAULT_SETTINGS, ...saved };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function persistSettings() {
    try {
      localStorage.setItem("snaphassan_settings_v1", JSON.stringify(state.settings));
    } catch {}
  }

  function getOrCreateVisitorId() {
    let vid = localStorage.getItem("vdl_vid");
    if (!vid) {
      vid = "w_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem("vdl_vid", vid);
    }
    return vid;
  }

  function tr(key) {
    const l = state.settings.lang === "en" ? "en" : "ar";
    return (I18N[l] && I18N[l][key] !== undefined) ? I18N[l][key] : I18N.ar[key];
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.style.display = "block";
    clearTimeout(window._shToastTimer);
    window._shToastTimer = setTimeout(() => {
      el.style.display = "none";
    }, 3200);
  }

  function buildDownloadFilename(rawTitle, qualityTag, ext) {
    const cleanTitle =
      String(rawTitle || "فيديو")
        .replace(/[\\/:*?"<>|\r\n\t]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 62) || "فيديو";
    const qPart = qualityTag ? ` (${qualityTag})` : "";
    const brandPart = ` - ${CONFIG.brandSignatureAr}`;
    return `${cleanTitle}${qPart}${brandPart}.${ext}`;
  }

  function formatBytes(bytes) {
    const b = Number(bytes || 0);
    if (!b) return "0 KB";
    if (b >= 1024 * 1024) return (b / (1024 * 1024)).toFixed(1) + " MB";
    return Math.max(1, Math.round(b / 1024)) + " KB";
  }

  function detectPlatformFromUrl(urlStr) {
    const s = String(urlStr || "").toLowerCase();
    if (s.includes("tiktok.com")) return PLATFORMS.find((p) => p.key === "tiktok");
    if (s.includes("instagram.com") || s.includes("instagr.am")) return PLATFORMS.find((p) => p.key === "instagram");
    if (s.includes("x.com") || s.includes("twitter.com")) return PLATFORMS.find((p) => p.key === "twitter");
    if (s.includes("facebook.com") || s.includes("fb.watch") || s.includes("fb.com")) return PLATFORMS.find((p) => p.key === "facebook");
    if (s.includes("pin.it") || s.includes("pinterest.")) return PLATFORMS.find((p) => p.key === "pinterest");
    if (s.includes("reddit.com") || s.includes("redd.it")) return PLATFORMS.find((p) => p.key === "reddit");
    return null;
  }

  function extractUrlFromText(text) {
    const m = String(text || "").match(/https?:\/\/[^\s<>()]+/i);
    return m ? m[0].replace(/[.,!?;:'"»«\]\)]+$/, "") : "";
  }

  /* ============================================================================
   * تطبيق التلوين الديناميكي واللغة والمظهر والإعدادات
   * ============================================================================ */

  function applyDynamicPlatformAccent(platformObj) {
    const root = document.documentElement;
    const shell = document.getElementById("searchShell");
    const badge = document.getElementById("detectedBadge");

    if (platformObj) {
      root.style.setProperty("--dynamic-accent", platformObj.accent);
      root.style.setProperty("--dynamic-glow", platformObj.glow);
      shell.classList.add("platform-active");
      badge.innerHTML = `${platformObj.svg} <span>${esc(platformObj.name)}</span>`;
      badge.style.display = "inline-flex";
    } else {
      root.style.setProperty("--dynamic-accent", state.settings.dark ? "#3b82f6" : "#2563eb");
      root.style.setProperty("--dynamic-glow", "rgba(37, 99, 235, 0.16)");
      shell.classList.remove("platform-active");
      badge.style.display = "none";
    }
  }

  function updateInputIndicators() {
    const val = document.getElementById("urlInput").value.trim();
    document.getElementById("clearInputBtn").style.display = val ? "inline-flex" : "none";
    applyDynamicPlatformAccent(detectPlatformFromUrl(val));
  }

  function syncSettingsUI() {
    const s = state.settings;
    const setToggle = (id, on) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.toggle("on", Boolean(on));
      el.setAttribute("aria-checked", on ? "true" : "false");
    };

    setToggle("tglStreamDownload", s.streamDownload);
    setToggle("tglAutoFetch", s.autoFetch);
    setToggle("tglAutoPlay", s.autoPlay);
    setToggle("tglStartMuted", s.startMuted);
    setToggle("tglSaveHistory", s.saveHistory);

    document.querySelectorAll("#qualitySegment .seg-btn").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-q") === s.defaultQuality);
    });
    document.querySelectorAll("#langSegment .seg-btn").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-lang") === s.lang);
    });
    document.querySelectorAll("#themeSegment .seg-btn").forEach((b) => {
      b.classList.toggle("active", (b.getAttribute("data-theme") === "dark") === Boolean(s.dark));
    });

    document.getElementById("filenamePreview").textContent =
      buildDownloadFilename(s.lang === "en" ? "Video Title" : "عنوان الفيديو", s.defaultQuality.toUpperCase(), "mp4");

    document.getElementById("autoFetchHint").textContent = s.autoFetch ? tr("autoFetchOn") : tr("autoFetchOff");

    const supportsDirPicker = typeof window.showDirectoryPicker === "function";
    const folderDisplay = state.customDirHandle
      ? `${state.customDirHandle.name}/${CONFIG.mandatoryFolderName}`
      : CONFIG.mandatoryFolderName;

    document.getElementById("saveFolderStatus").textContent = `📂 ${folderDisplay}`;
    document.getElementById("saveFolderHint").textContent = tr("saveFolderHintPrefix") + folderDisplay;

    const pickBtn = document.getElementById("pickFolderBtn");
    const folderNoteEl = document.getElementById("saveFolderNote");
    if (!supportsDirPicker) {
      if (folderNoteEl) folderNoteEl.textContent = tr("mobileFolderNote");
      if (pickBtn) pickBtn.style.display = "none";
    } else {
      if (folderNoteEl) folderNoteEl.textContent = tr("saveFolderNote");
      if (pickBtn) pickBtn.style.display = "inline-flex";
    }
  }

  function applyLanguageAndTheme() {
    const l = state.settings.lang === "en" ? "en" : "ar";
    document.body.classList.toggle("dark", Boolean(state.settings.dark));
    document.documentElement.lang = l;
    document.documentElement.dir = l === "en" ? "ltr" : "rtl";
    document.getElementById("themeBtn").textContent = state.settings.dark ? "☀️" : "🌙";

    const mapText = [
      ["brandName", "brandName"],
      ["brandSub", "brandSub"],
      ["bnavDownload", "bnavDownload"],
      ["bnavHistory", "bnavHistory"],
      ["bnavSettings", "bnavSettings"],
      ["bnavAbout", "bnavAbout"],
      ["installPwaBtn", "install"],
      ["langBtn", "langBtn"],
      ["heroPill", "heroPill"],
      ["heroTitle", "heroTitle"],
      ["heroDesc", "heroDesc"],
      ["pasteBtn", "paste"],
      ["fetchBtn", "fetch"],
      ["skeletonStatus", "skStatus"],
      ["platformsHeading", "platformsHeading"],
      ["platformsSub", "platformsSub"],
      ["historyHeading", "historyHeading"],
      ["clearHistoryBtn", "clearHistory"],
      ["historyEmptyTitle", "historyEmptyTitle"],
      ["historyEmptySub", "historyEmptySub"],
      ["settingsHeading", "settingsHeading"],
      ["resetSettingsBtn", "resetSettings"],
      ["grpSaveTitle", "grpSaveTitle"],
      ["lblSavePath", "lblSavePath"],
      ["pickFolderBtn", "pickFolder"],
      ["lblBrandName", "lblBrandName"],
      ["lockedBrandBadge", "lockedBrandBadge"],
      ["lblStreamSave", "lblStreamSave"],
      ["subStreamSave", "subStreamSave"],
      ["grpPlaybackTitle", "grpPlaybackTitle"],
      ["lblDefaultQuality", "lblDefaultQuality"],
      ["subDefaultQuality", "subDefaultQuality"],
      ["lblAutoFetch", "lblAutoFetch"],
      ["subAutoFetch", "subAutoFetch"],
      ["lblAutoPlay", "lblAutoPlay"],
      ["subAutoPlay", "subAutoPlay"],
      ["lblStartMuted", "lblStartMuted"],
      ["subStartMuted", "subStartMuted"],
      ["grpGeneralTitle", "grpGeneralTitle"],
      ["lblLang", "lblLang"],
      ["subLang", "subLang"],
      ["lblTheme", "lblTheme"],
      ["subTheme", "subTheme"],
      ["lblSaveHistory", "lblSaveHistory"],
      ["subSaveHistory", "subSaveHistory"],
      ["faqHeading", "faqHeading"],
      ["aboutAppBadge", "aboutAppBadge"],
      ["aboutAppTitle", "aboutAppTitle"],
      ["aboutAppDesc", "aboutAppDesc"],
      ["aboutDevBadge", "aboutDevBadge"],
      ["devFullName", "devFullName"],
      ["devBio", "devBio"],
      ["btnTgLabel", "btnTgLabel"],
      ["btnIgLabel", "btnIgLabel"],
      ["footerRights", "footerRights"],
      ["footerDevLink", "footerDev"],
      ["dlModalBgBtn", "dlModalBgBtn"],
      ["dlModalCancelBtn", "dlModalCancelBtn"],
    ];

    mapText.forEach(([id, key]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = tr(key);
    });
    document.getElementById("urlInput").placeholder = tr("placeholder");

    syncSettingsUI();
    renderPlatformsGrid();
    renderFaqList();
    renderHistory();
    if (state.currentMedia) renderResult(state.currentMedia, state.currentUrl);
  }

  /* ============================================================================
   * عرض المنصات (SVG) والأسئلة الشائعة وسجل التحميلات
   * ============================================================================ */

  function renderPlatformsGrid() {
    const grid = document.getElementById("platformsGrid");
    const isEn = state.settings.lang === "en";
    grid.innerHTML = PLATFORMS.map((p) => {
      const on = state.platformsStatus[p.key] !== false;
      return `
        <div class="plat-card">
          <div class="plat-left">
            <span class="plat-ico" style="background:${p.bg};">${p.svg}</span>
            <div>
              <div class="plat-title">${esc(p.name)}</div>
              <div class="plat-desc">${esc(isEn ? p.en : p.ar)}</div>
            </div>
          </div>
          <span class="dot-status ${on ? "dot-on" : "dot-off"}" title="${on ? "Online" : "Paused"}"></span>
        </div>`;
    }).join("");
  }

  function renderFaqList() {
    const listEl = document.getElementById("faqList");
    const faqs = tr("faqs") || [];
    listEl.innerHTML = faqs
      .map(
        (item, idx) => `
      <div class="faq-item${idx === 0 ? " open" : ""}">
        <button class="faq-q" type="button">
          <span>${esc(item.q)}</span>
          <span class="faq-arrow">▼</span>
        </button>
        <div class="faq-a">${esc(item.a)}</div>
      </div>`
      )
      .join("");

    listEl.querySelectorAll(".faq-q").forEach((btn) => {
      btn.addEventListener("click", () => {
        btn.parentElement.classList.toggle("open");
      });
    });
  }

  function loadLocalHistory() {
    try {
      return JSON.parse(localStorage.getItem("vdl_hist") || "[]");
    } catch {
      return [];
    }
  }

  function saveLocalHistory(item) {
    if (!state.settings.saveHistory) return;
    const list = loadLocalHistory().filter((x) => x.url !== item.url);
    list.unshift(item);
    localStorage.setItem("vdl_hist", JSON.stringify(list.slice(0, 12)));
    renderHistory();
  }

  function switchPage(pageName) {
    document.querySelectorAll(".page-view").forEach((sec) => {
      sec.classList.toggle("active", sec.getAttribute("data-page") === pageName);
    });
    document.querySelectorAll(".bnav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-nav") === pageName);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderHistory() {
    const grid = document.getElementById("historyGrid");
    const emptyEl = document.getElementById("historyEmptyState");
    const list = state.settings.saveHistory ? loadLocalHistory() : [];

    if (!list.length) {
      grid.innerHTML = "";
      if (emptyEl) emptyEl.style.display = "block";
      return;
    }

    if (emptyEl) emptyEl.style.display = "none";
    grid.innerHTML = list
      .map(
        (it, idx) => `
      <div class="hist-card">
        <div>
          <span class="badge-plat" style="font-size:11px;padding:2px 9px;">${esc(it.platform)}</span>
          <div class="hist-title" style="margin-top:7px;">${esc(it.title || it.url)}</div>
        </div>
        <button class="cap-btn" data-hist-idx="${idx}" type="button" style="width:100%;font-size:12px;">${esc(tr("reloadBtn"))}</button>
      </div>`
      )
      .join("");

    grid.querySelectorAll("[data-hist-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const it = list[parseInt(btn.getAttribute("data-hist-idx"), 10)];
        if (!it) return;
        switchPage("download");
        document.getElementById("urlInput").value = it.url;
        updateInputIndicators();
        extractMedia(it.url);
      });
    });
  }

  /* ============================================================================
   * حفظ الملفات مع شريط النسبة المئوية + مجلد الحفظ المخصص + توقيع سناب حسن
   * ============================================================================ */

  async function saveBlobToUserDevice(blob, filename) {
    // 1) إذا اختار المستخدم مجلد حفظ مخصص عبر File System Access API
    if (state.customDirHandle) {
      try {
        const perm = await state.customDirHandle.requestPermission({ mode: "readwrite" });
        if (perm === "granted") {
          // إنشاء أو فتح مجلد "تحميلات سناب حسن" إجبارياً داخل المجلد المختار
          const targetDir =
            state.customDirHandle.name === CONFIG.mandatoryFolderName
              ? state.customDirHandle
              : await state.customDirHandle.getDirectoryHandle(CONFIG.mandatoryFolderName, { create: true });
          const fileHandle = await targetDir.getFileHandle(filename, { create: true });
          const writable = await fileHandle.createWritable();
          await writable.write(blob);
          await writable.close();
          showToast(tr("savedFolderSuccess") + `${state.customDirHandle.name}/${CONFIG.mandatoryFolderName}`);
          return true;
        }
      } catch {
        // المتابعة للحفظ الاعتيادي إذا سُحبت الصلاحية
      }
    }

    // 2) الحفظ الاعتيادي عبر Blob URL (يضمن تطبيق اسم الملف العربي الدقيق في كل المتصفحات!)
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    showToast(tr("savedSuccess"));
    return true;
  }

  function appendFilenameParam(urlStr, filename) {
    try {
      const u = new URL(urlStr);
      u.searchParams.set("fn", filename);
      return u.toString();
    } catch {
      const sep = String(urlStr).includes("?") ? "&" : "?";
      return `${urlStr}${sep}fn=${encodeURIComponent(filename)}`;
    }
  }

  function updateDownloadModalUI(job) {
    if (!job) return;
    const pctText = job.total > 0 ? `${job.pct}%` : (job.received > 0 ? formatBytes(job.received) : "...");
    document.getElementById("dlModalHeading").textContent = tr("dlModalTitle");
    document.getElementById("dlModalStatus").textContent = job.statusText || tr("dlModalDownloading");
    document.getElementById("dlModalFilename").textContent = job.filename;
    document.getElementById("dlModalQualityChip").textContent = job.qualityTag || "MP4";
    document.getElementById("dlModalSpeedChip").textContent = job.speedText || "-- KB/s";
    document.getElementById("dlModalPct").textContent = pctText;
    document.getElementById("dlModalBytes").textContent =
      job.total > 0 ? `${formatBytes(job.received)} / ${formatBytes(job.total)}` : `${formatBytes(job.received)}`;

    const bar = document.getElementById("dlModalBar");
    const bgFill = document.getElementById("bgDlFill");
    if (job.total > 0) {
      bar.classList.remove("indeterminate");
      bar.style.width = `${job.pct}%`;
      bgFill.style.width = `${job.pct}%`;
    } else {
      bar.classList.add("indeterminate");
      bgFill.style.width = "55%";
    }

    document.getElementById("bgDlTitle").textContent = job.filename;
    document.getElementById("bgDlPct").textContent = pctText;
  }

  function openDownloadModal(job) {
    const thumb = document.getElementById("dlModalThumb");
    if (thumb) {
      thumb.src = job.coverUrl || "https://wsrv.nl/?url=i.ibb.co/hFrBvqht/Picsart-26-12-02-21-29-49-281.jpg&w=192&h=192&fit=cover&output=png";
    }
    job.minimized = false;
    updateDownloadModalUI(job);
    document.getElementById("dlModalOverlay").classList.add("open");
    document.getElementById("bgDlBar").classList.remove("visible");
  }

  function minimizeDownloadToBackground() {
    if (!state.activeDownload) return;
    state.activeDownload.minimized = true;
    document.getElementById("dlModalOverlay").classList.remove("open");
    document.getElementById("bgDlBar").classList.add("visible");
    updateDownloadModalUI(state.activeDownload);
    showToast(tr("dlMovedToBgToast"));
  }

  function closeDownloadUI() {
    document.getElementById("dlModalOverlay").classList.remove("open");
    document.getElementById("bgDlBar").classList.remove("visible");
  }

  function cancelActiveDownload() {
    const job = state.activeDownload;
    if (!job) {
      closeDownloadUI();
      return;
    }
    job.cancelled = true;
    try {
      job.abortController.abort();
    } catch {}
    state.activeDownload = null;
    closeDownloadUI();
    showToast(tr("dlCancelledToast"));
  }

  async function downloadWithProgress(url, filename, btnEl, qualityTag = "MP4") {
    if (!url) return;

    // دائماً نمرّر اسم الملف المخصص للسيرفر (?fn=...) حتى يحفظ بالاسم العربي الصحيح على أندرويد في كل الحالات
    const downloadUrlWithName = appendFilenameParam(url, filename);

    // إذا عطّل المستخدم نافذة التحميل الذكية ولم يختر مجلداً مخصصاً، نمرره مباشرة مع اسم الملف العربي
    if (!state.settings.streamDownload && !state.customDirHandle) {
      window.location.href = downloadUrlWithName;
      showToast(tr("savedSuccess"));
      return;
    }

    if (state.activeDownload) {
      openDownloadModal(state.activeDownload);
      showToast(tr("dlBusyToast"));
      return;
    }

    // إيقاف المعاينة مؤقتاً قبل تحميل HD لمنع تعارض الاتصال المزدوج مع سيرفر الفيديو
    const activeVideoEl = document.getElementById("stageVideo");
    if (activeVideoEl && !activeVideoEl.paused) {
      try { activeVideoEl.pause(); } catch {}
    }

    const abortController = new AbortController();
    const job = {
      abortController,
      filename,
      qualityTag,
      coverUrl: state.currentMedia?.coverProxyUrl || "",
      minimized: false,
      cancelled: false,
      pct: 0,
      received: 0,
      total: 0,
      speedText: "-- KB/s",
      statusText: tr("dlModalConnecting"),
    };
    state.activeDownload = job;
    openDownloadModal(job);

    if (btnEl) btnEl.disabled = true;

    try {
      let response = await fetch(downloadUrlWithName, { signal: abortController.signal, cache: "no-store" });
      if (!response.ok) {
        // إعادة محاولة واحدة سريعة في حال كان السيرفر مشغولاً بالمعاينة
        await new Promise((r) => setTimeout(r, 450));
        response = await fetch(downloadUrlWithName, { signal: abortController.signal, cache: "no-store" });
      }
      if (!response.ok) throw new Error("HTTP " + response.status);

      const contentLength = parseInt(response.headers.get("content-length") || "0", 10);
      job.total = Number.isFinite(contentLength) && contentLength > 0 ? contentLength : 0;
      job.statusText = tr("dlModalDownloading");
      updateDownloadModalUI(job);

      const startTime = performance.now();
      let lastUiUpdate = 0;

      if (response.body && typeof response.body.getReader === "function") {
        const reader = response.body.getReader();
        const chunks = [];
        let received = 0;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (job.cancelled) return;

          chunks.push(value);
          received += value.length;
          job.received = received;

          const now = performance.now();
          if (now - lastUiUpdate > 120) {
            lastUiUpdate = now;
            const elapsedSec = Math.max(0.15, (now - startTime) / 1000);
            const bps = received / elapsedSec;
            job.speedText = `${formatBytes(bps)}/s`;
            if (job.total > 0) {
              job.pct = Math.min(99, Math.round((received / job.total) * 100));
            }
            updateDownloadModalUI(job);
          }
        }

        if (job.cancelled) return;
        job.pct = 100;
        job.statusText = tr("dlModalSaving");
        updateDownloadModalUI(job);

        const mime = response.headers.get("content-type") || "application/octet-stream";
        const finalBlob = new Blob(chunks, { type: mime });
        await saveBlobToUserDevice(finalBlob, filename);
      } else {
        const blob = await response.blob();
        if (job.cancelled) return;
        job.pct = 100;
        job.received = blob.size;
        job.total = blob.size;
        updateDownloadModalUI(job);
        await saveBlobToUserDevice(blob, filename);
      }
    } catch (err) {
      if (job.cancelled || err?.name === "AbortError") {
        return;
      }
      // خطة بديلة تلقائية مع تمرير اسم الملف المخصص UTF-8 للسيرفر (RFC 5987)
      const a = document.createElement("a");
      a.href = downloadUrlWithName;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast(state.settings.lang === "en" ? "⬇️ Started direct download..." : "⬇️ بدأ التحميل المباشر بالاسم المخصص...");
    } finally {
      if (btnEl) btnEl.disabled = false;
      if (state.activeDownload === job) {
        state.activeDownload = null;
        closeDownloadUI();
      }
    }
  }

  /* ============================================================================
   * ضغط ألبوم الصور في ملف ZIP واحد نقي (بدون مكتبات خارجية)
   * ============================================================================ */

  const CRC_TABLE = (() => {
    const tbl = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      tbl[i] = c >>> 0;
    }
    return tbl;
  })();

  function calcCrc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }

  function buildZipBlob(filesArray) {
    const enc = new TextEncoder();
    const locals = [];
    const centrals = [];
    let offset = 0;

    for (const file of filesArray) {
      const nameB = enc.encode(file.name);
      const dataB = file.bytes;
      const crc = calcCrc32(dataB);
      const sz = dataB.length;

      const lh = new Uint8Array(30 + nameB.length);
      const lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, sz, true);
      lv.setUint32(22, sz, true);
      lv.setUint16(26, nameB.length, true);
      lh.set(nameB, 30);
      locals.push(lh, dataB);

      const ch = new Uint8Array(46 + nameB.length);
      const cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, sz, true);
      cv.setUint32(24, sz, true);
      cv.setUint16(28, nameB.length, true);
      cv.setUint32(42, offset, true);
      ch.set(nameB, 46);
      centrals.push(ch);

      offset += lh.length + sz;
    }

    let cdSize = 0;
    centrals.forEach((c) => (cdSize += c.length));

    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, filesArray.length, true);
    ev.setUint16(10, filesArray.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);

    return new Blob([...locals, ...centrals, eocd], { type: "application/zip" });
  }

  async function downloadAlbumAsZip(media, btnEl) {
    if (!media.photos || !media.photos.length) return;
    if (state.activeDownload) {
      openDownloadModal(state.activeDownload);
      showToast(tr("dlBusyToast"));
      return;
    }

    const zipName = buildDownloadFilename(media.title, state.settings.lang === "en" ? "Album" : "ألبوم صور", "zip");
    const abortController = new AbortController();
    const job = {
      abortController,
      filename: zipName,
      qualityTag: `ZIP (${media.photos.length})`,
      coverUrl: media.coverProxyUrl || "",
      minimized: false,
      cancelled: false,
      pct: 0,
      received: 0,
      total: media.photos.length,
      speedText: `0 / ${media.photos.length}`,
      statusText: tr("dlModalDownloading"),
    };
    state.activeDownload = job;
    openDownloadModal(job);
    if (btnEl) btnEl.disabled = true;

    try {
      const packed = [];
      let totalBytes = 0;
      for (let i = 0; i < media.photos.length; i++) {
        if (job.cancelled) return;
        const res = await fetch(media.photos[i].downloadUrl, { signal: abortController.signal });
        if (!res.ok) continue;
        const buf = new Uint8Array(await res.arrayBuffer());
        packed.push({ name: `photo_${i + 1}.jpg`, bytes: buf });
        totalBytes += buf.length;
        job.pct = Math.round(((i + 1) / media.photos.length) * 100);
        job.received = totalBytes;
        job.total = totalBytes;
        job.speedText = `${i + 1} / ${media.photos.length}`;
        updateDownloadModalUI(job);
      }
      if (!packed.length || job.cancelled) return;

      job.statusText = tr("dlModalSaving");
      updateDownloadModalUI(job);
      const zipBlob = buildZipBlob(packed);
      await saveBlobToUserDevice(zipBlob, zipName);
    } catch (err) {
      if (job.cancelled || err?.name === "AbortError") return;
      showToast(state.settings.lang === "en" ? "❌ Could not pack ZIP, save photos individually." : "❌ تعذر إنشاء ZIP، احفظ الصور منفردة.");
    } finally {
      if (btnEl) btnEl.disabled = false;
      if (state.activeDownload === job) {
        state.activeDownload = null;
        closeDownloadUI();
      }
    }
  }

  /* ============================================================================
   * عرض النتيجة مع التشغيل التلقائي للفيديو وأزرار الإيقاف والمعاينة
   * ============================================================================ */

  function renderResult(media, originalUrl) {
    state.currentMedia = media;
    state.currentUrl = originalUrl;

    const card = document.getElementById("resultCard");
    card.style.display = "block";

    const platMeta = PLATFORMS.find((p) => p.key === media.platform);
    const platSvg = platMeta ? platMeta.svg : "";

    const hdFileName = buildDownloadFilename(media.title, media.hasMultipleQualities ? "HD" : "", "mp4");
    const sdFileName = buildDownloadFilename(media.title, "SD", "mp4");
    const mp3FileName = buildDownloadFilename(media.title, "MP3", "mp3");
    const coverFileName = buildDownloadFilename(media.title, state.settings.lang === "en" ? "Cover" : "غلاف", "jpg");

    // بناء أزرار الجودات
    let qButtons = "";
    if (media.downloadHdUrl) {
      const mainLbl = media.hasMultipleQualities ? tr("saveHd") : tr("saveSingle");
      const subLbl = media.hasMultipleQualities ? tr("saveHdSub") : tr("saveSingleSub");
      qButtons += `
        <button class="q-btn q-btn-hd" type="button" id="btnSaveHd">
          <div class="q-btn-top">
            <span class="q-label"><span class="q-main">${esc(mainLbl)}</span><span class="q-sub">${esc(subLbl)}</span></span>
            <span class="q-size">${esc(media.hdSizeText || "HD")}</span>
          </div>
          <div class="q-prog-track"><div class="q-prog-fill"></div></div>
        </button>`;
    }

    if (media.downloadSdUrl && media.hasMultipleQualities) {
      qButtons += `
        <button class="q-btn q-btn-sd" type="button" id="btnSaveSd">
          <div class="q-btn-top">
            <span class="q-label"><span class="q-main">${esc(tr("saveSd"))}</span><span class="q-sub">${esc(tr("saveSdSub"))}</span></span>
            <span class="q-size">${esc(media.sdSizeText || "SD")}</span>
          </div>
          <div class="q-prog-track"><div class="q-prog-fill"></div></div>
        </button>`;
    }

    if (media.downloadAudioUrl) {
      qButtons += `
        <button class="q-btn q-btn-mp3" type="button" id="btnSaveMp3">
          <div class="q-btn-top">
            <span class="q-label"><span class="q-main">${esc(tr("saveMp3"))}</span><span class="q-sub">${esc(tr("saveMp3Sub"))}</span></span>
            <span class="q-size">MP3</span>
          </div>
          <div class="q-prog-track"><div class="q-prog-fill"></div></div>
        </button>`;
    }

    // منصة العرض (تشغيل تلقائي للفيديو + أزرار الإيقاف والمعاينة)
    let stageHtml = "";
    if (media.previewVideoUrl) {
      const showVideoNow = Boolean(state.settings.autoPlay);
      stageHtml = `
        <div class="media-stage">
          <video
            class="stage-video"
            id="stageVideo"
            controls
            playsinline
            preload="auto"
            ${media.coverProxyUrl ? `poster="${esc(media.coverProxyUrl)}"` : ""}
            ${state.settings.startMuted ? "muted" : ""}
            style="display:${showVideoNow ? "block" : "none"};"
            src="${esc(media.previewVideoUrl)}"
          ></video>
          <img
            class="stage-thumb"
            id="stageThumb"
            src="${esc(media.coverProxyUrl || "")}"
            alt=""
            style="display:${!showVideoNow && media.coverProxyUrl ? "block" : "none"};"
          />
          <div class="stage-controls">
            <button class="cap-btn cap-primary" id="btnPlayPause" type="button">${esc(showVideoNow ? tr("btnPause") : tr("btnPlay"))}</button>
            <button class="cap-btn" id="btnMuteToggle" type="button">${esc(state.settings.startMuted ? tr("btnUnmute") : tr("btnMute"))}</button>
            <button class="cap-btn" id="btnPreviewToggle" type="button">${esc(showVideoNow ? tr("btnHidePreview") : tr("btnShowPreview"))}</button>
          </div>
        </div>`;
    } else if (media.coverProxyUrl) {
      stageHtml = `<div class="media-stage"><img class="stage-thumb" src="${esc(media.coverProxyUrl)}" alt="" /></div>`;
    } else {
      stageHtml = `<div class="media-stage"><div class="stage-thumb" style="display:flex;align-items:center;justify-content:center;font-size:48px;">🎬</div></div>`;
    }

    // ألبوم الصور إن وجد
    let photosHtml = "";
    if (media.photos && media.photos.length) {
      photosHtml = `
        <div class="photos-grid">
          ${media.photos
            .map(
              (ph, idx) => `
            <div class="photo-box">
              <img loading="lazy" src="${esc(ph.previewUrl)}" alt="Photo ${idx + 1}" />
              <button class="cap-btn cap-green" data-photo-idx="${idx}" type="button" style="width:100%;font-size:12px;">
                ${esc(tr("savePhoto"))} (${idx + 1})
              </button>
            </div>`
            )
            .join("")}
        </div>`;
    }

    // أدوات صناع المحتوى
    const creatorToolsHtml = `
      <div class="creator-tools">
        <button class="cap-btn" id="btnCopyCaption" type="button">${esc(tr("copyCaption"))}</button>
        ${media.coverProxyUrl ? `<button class="cap-btn" id="btnSaveCover" type="button">${esc(tr("saveCover"))}</button>` : ""}
        ${media.photos && media.photos.length > 1 ? `<button class="cap-btn cap-primary" id="btnDownloadZip" type="button">${esc(tr("downloadZip"))} (${media.photos.length})</button>` : ""}
      </div>`;

    card.innerHTML = `
      <div class="result-grid">
        ${stageHtml}
        <div>
          <div class="media-meta-row">
            <span class="badge-plat">${platSvg} <span>${esc(media.platformLabel)}</span></span>
            ${media.author ? `<span class="badge-author">👤 ${esc(media.author)}</span>` : ""}
          </div>
          <h3 class="result-title">${esc(media.title)}</h3>
          <div class="filename-tag">${esc(tr("fileWillSaveAs"))}<b>${esc(media.downloadHdUrl ? hdFileName : media.downloadAudioUrl ? mp3FileName : coverFileName)}</b></div>
          <div class="quality-grid">${qButtons}</div>
          ${creatorToolsHtml}
        </div>
      </div>
      ${photosHtml}`;

    // ربط التشغيل التلقائي للفيديو وأزرار التحكم
    const videoEl = document.getElementById("stageVideo");
    const thumbEl = document.getElementById("stageThumb");
    const playPauseBtn = document.getElementById("btnPlayPause");
    const muteBtn = document.getElementById("btnMuteToggle");
    const previewToggleBtn = document.getElementById("btnPreviewToggle");

    if (videoEl) {
      const updatePlayerButtons = () => {
        if (playPauseBtn) playPauseBtn.textContent = videoEl.paused ? tr("btnPlay") : tr("btnPause");
        if (muteBtn) muteBtn.textContent = videoEl.muted ? tr("btnUnmute") : tr("btnMute");
      };

      videoEl.addEventListener("play", updatePlayerButtons);
      videoEl.addEventListener("pause", updatePlayerButtons);
      videoEl.addEventListener("volumechange", updatePlayerButtons);

      if (state.settings.autoPlay) {
        videoEl.muted = Boolean(state.settings.startMuted);
        videoEl.play().catch(() => {
          // إذا منع المتصفح التشغيل بالصوت تلقائياً، نكتمه ونشغّله فوراً حتى يعمل تلقائياً بسلاسة
          videoEl.muted = true;
          videoEl.play().catch(() => {});
          updatePlayerButtons();
        });
      }

      if (playPauseBtn) {
        playPauseBtn.addEventListener("click", () => {
          if (videoEl.style.display === "none") {
            videoEl.style.display = "block";
            if (thumbEl) thumbEl.style.display = "none";
            if (previewToggleBtn) previewToggleBtn.textContent = tr("btnHidePreview");
          }
          if (videoEl.paused) videoEl.play().catch(() => {});
          else videoEl.pause();
        });
      }

      if (muteBtn) {
        muteBtn.addEventListener("click", () => {
          videoEl.muted = !videoEl.muted;
          updatePlayerButtons();
        });
      }

      if (previewToggleBtn) {
        previewToggleBtn.addEventListener("click", () => {
          const isHidden = videoEl.style.display === "none";
          if (isHidden) {
            videoEl.style.display = "block";
            if (thumbEl) thumbEl.style.display = "none";
            previewToggleBtn.textContent = tr("btnHidePreview");
            videoEl.play().catch(() => {});
          } else {
            videoEl.pause();
            videoEl.style.display = "none";
            if (thumbEl && media.coverProxyUrl) thumbEl.style.display = "block";
            previewToggleBtn.textContent = tr("btnShowPreview");
          }
        });
      }
    }

    // ربط أزرار التحميل الحقيقية
    const btnHd = document.getElementById("btnSaveHd");
    if (btnHd) btnHd.addEventListener("click", () => downloadWithProgress(media.downloadHdUrl, hdFileName, btnHd, media.hasMultipleQualities ? "HD" : "MP4"));

    const btnSd = document.getElementById("btnSaveSd");
    if (btnSd) btnSd.addEventListener("click", () => downloadWithProgress(media.downloadSdUrl, sdFileName, btnSd, "SD"));

    const btnMp3 = document.getElementById("btnSaveMp3");
    if (btnMp3) btnMp3.addEventListener("click", () => downloadWithProgress(media.downloadAudioUrl, mp3FileName, btnMp3, "MP3"));

    // ربط أدوات صناع المحتوى
    const btnCopyCap = document.getElementById("btnCopyCaption");
    if (btnCopyCap) {
      btnCopyCap.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(media.title || "");
          showToast(tr("copiedCaption"));
        } catch {
          showToast(media.title || "");
        }
      });
    }

    const btnSaveCover = document.getElementById("btnSaveCover");
    if (btnSaveCover) {
      btnSaveCover.addEventListener("click", () => downloadWithProgress(media.coverProxyUrl.replace("&inline=1", ""), coverFileName, btnSaveCover, "JPG"));
    }

    const btnZip = document.getElementById("btnDownloadZip");
    if (btnZip) btnZip.addEventListener("click", () => downloadAlbumAsZip(media, btnZip));

    card.querySelectorAll("[data-photo-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = parseInt(btn.getAttribute("data-photo-idx"), 10);
        const ph = media.photos[i];
        if (!ph) return;
        const pName = buildDownloadFilename(media.title, `${i + 1}`, "jpg");
        downloadWithProgress(ph.downloadUrl, pName, btn, "JPG");
      });
    });

    card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  /* ============================================================================
   * استخراج الفيديو من السيرفر وجلب حالة الموقع والعداد الحي
   * ============================================================================ */

  async function extractMedia(rawUrl) {
    const inputEl = document.getElementById("urlInput");
    const urlVal = (rawUrl || inputEl.value || "").trim();
    if (!urlVal) {
      showToast(state.settings.lang === "en" ? "Paste a link first" : "الصق رابط الفيديو أولاً");
      return;
    }
    if (state.isExtracting) return;
    state.isExtracting = true;

    const fetchBtn = document.getElementById("fetchBtn");
    const skel = document.getElementById("skeletonCard");
    const resultCard = document.getElementById("resultCard");

    fetchBtn.disabled = true;
    fetchBtn.textContent = tr("fetching");
    resultCard.style.display = "none";
    skel.style.display = "block";

    try {
      const apiBase = (state.settings.apiBase || CONFIG.defaultApiBase).replace(/\/+$/, "");
      const res = await fetch(`${apiBase}/api/public/extract`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: urlVal,
          lang: state.settings.lang,
          visitorId: state.visitorId,
        }),
      });
      const json = await res.json();
      if (!json.ok || !json.media) {
        showToast("❌ " + (json.error || "Error"));
      } else {
        saveLocalHistory({
          platform: json.media.platformLabel,
          title: json.media.title,
          url: urlVal,
        });
        renderResult(json.media, urlVal);
      }
    } catch {
      showToast(state.settings.lang === "en" ? "❌ Server connection error" : "❌ تعذر الاتصال بالسيرفر، تأكد من الإنترنت.");
    } finally {
      state.isExtracting = false;
      fetchBtn.disabled = false;
      fetchBtn.textContent = tr("fetch");
      skel.style.display = "none";
    }
  }

  async function fetchServerStatus() {
    try {
      const apiBase = (state.settings.apiBase || CONFIG.defaultApiBase).replace(/\/+$/, "");
      const res = await fetch(`${apiBase}/api/public/status`);
      const json = await res.json();
      if (!json.ok) return;

      if (json.announcement) {
        const banner = document.getElementById("noticeBanner");
        banner.textContent = "📢 " + json.announcement;
        banner.style.display = "block";
      }

      if (json.platforms) {
        state.platformsStatus = json.platforms;
        renderPlatformsGrid();
      }

      if (json.stats && Number(json.stats.totalDownloads || 0) > 0) {
        const count = Number(json.stats.totalDownloads).toLocaleString("en-US");
        const pill = document.getElementById("liveCounterPill");
        const txt = document.getElementById("liveCounterText");
        txt.textContent =
          state.settings.lang === "en"
            ? `${count}+ videos downloaded successfully`
            : `تم تحميل أكثر من ${count} فيديو بنجاح`;
        pill.style.display = "inline-flex";
      }
    } catch {}
  }

  /* ============================================================================
   * ربط جميع أحداث الصفحة والإعدادات و Web Share Target
   * ============================================================================ */

  function bindEvents() {
    const urlInput = document.getElementById("urlInput");

    urlInput.addEventListener("input", updateInputIndicators);
    urlInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") extractMedia();
    });

    // الجلب التلقائي فور اللصق داخل خانة الرابط (Ctrl+V أو لصق بالهاتف)
    urlInput.addEventListener("paste", (e) => {
      const pastedText = (e.clipboardData || window.clipboardData)?.getData("text") || "";
      const found = extractUrlFromText(pastedText);
      setTimeout(() => {
        updateInputIndicators();
        if (state.settings.autoFetch && found && detectPlatformFromUrl(found)) {
          extractMedia(found);
        }
      }, 60);
    });

    document.getElementById("clearInputBtn").addEventListener("click", () => {
      urlInput.value = "";
      updateInputIndicators();
      urlInput.focus();
    });

    document.getElementById("pasteBtn").addEventListener("click", async () => {
      try {
        const txt = await navigator.clipboard.readText();
        if (txt && txt.trim()) {
          urlInput.value = txt.trim();
          updateInputIndicators();
          const found = extractUrlFromText(txt.trim());
          if (state.settings.autoFetch && found && detectPlatformFromUrl(found)) {
            extractMedia(found);
          } else {
            showToast(state.settings.lang === "en" ? "📋 Link pasted" : "📋 تم لصق الرابط");
          }
        }
      } catch {
        showToast(state.settings.lang === "en" ? "Paste manually into the box" : "الصق الرابط يدوياً داخل الخانة");
      }
    });

    document.getElementById("fetchBtn").addEventListener("click", () => extractMedia());

    // أزرار الشريط العلوي
    document.getElementById("langBtn").addEventListener("click", () => {
      state.settings.lang = state.settings.lang === "en" ? "ar" : "en";
      persistSettings();
      applyLanguageAndTheme();
      fetchServerStatus();
    });

    document.getElementById("themeBtn").addEventListener("click", () => {
      state.settings.dark = !state.settings.dark;
      persistSettings();
      applyLanguageAndTheme();
    });

    // تثبيت التطبيق PWA
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      state.deferredPwaPrompt = e;
      document.getElementById("installPwaBtn").style.display = "inline-flex";
    });

    document.getElementById("installPwaBtn").addEventListener("click", async () => {
      if (!state.deferredPwaPrompt) return;
      state.deferredPwaPrompt.prompt();
      await state.deferredPwaPrompt.userChoice;
      state.deferredPwaPrompt = null;
      document.getElementById("installPwaBtn").style.display = "none";
    });

    // اختيار مجلد الحفظ (File System Access API)
    document.getElementById("pickFolderBtn").addEventListener("click", async () => {
      if (typeof window.showDirectoryPicker !== "function") {
        showToast(
          state.settings.lang === "en"
            ? "ℹ️ Custom folder picker is supported on Chrome/Edge. Files save automatically to Downloads here."
            : "ℹ️ اختيار مجلد مخصص مدعوم على متصفح Chrome و Edge؛ سيحفظ متصفحك في مجلد التنزيلات تلقائياً."
        );
        return;
      }
      try {
        const dirHandle = await window.showDirectoryPicker({ mode: "readwrite" });
        state.customDirHandle = dirHandle;
        syncSettingsUI();
        showToast(
          state.settings.lang === "en"
            ? `📂 Save folder set to: ${dirHandle.name}`
            : `📂 تم تعيين مجلد الحفظ إلى: ${dirHandle.name}`
        );
      } catch {}
    });



    // مفاتيح الإعدادات
    const bindToggle = (id, key) => {
      document.getElementById(id).addEventListener("click", () => {
        state.settings[key] = !state.settings[key];
        persistSettings();
        syncSettingsUI();
        if (key === "saveHistory") renderHistory();
        if (key === "brandSignature" && state.currentMedia) renderResult(state.currentMedia, state.currentUrl);
      });
    };

    bindToggle("tglStreamDownload", "streamDownload");
    bindToggle("tglAutoFetch", "autoFetch");
    bindToggle("tglAutoPlay", "autoPlay");
    bindToggle("tglStartMuted", "startMuted");
    bindToggle("tglSaveHistory", "saveHistory");

    document.querySelectorAll("#qualitySegment .seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.settings.defaultQuality = btn.getAttribute("data-q") === "sd" ? "sd" : "hd";
        persistSettings();
        syncSettingsUI();
      });
    });

    document.querySelectorAll("#langSegment .seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.settings.lang = btn.getAttribute("data-lang") === "en" ? "en" : "ar";
        persistSettings();
        applyLanguageAndTheme();
        fetchServerStatus();
      });
    });

    document.querySelectorAll("#themeSegment .seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.settings.dark = btn.getAttribute("data-theme") === "dark";
        persistSettings();
        applyLanguageAndTheme();
      });
    });



    document.getElementById("resetSettingsBtn").addEventListener("click", () => {
      state.settings = { ...DEFAULT_SETTINGS };
      state.customDirHandle = null;
      persistSettings();
      applyLanguageAndTheme();
      showToast(state.settings.lang === "en" ? "↺ Defaults restored" : "↺ تمت استعادة الإعدادات الافتراضية");
    });

    document.getElementById("clearHistoryBtn").addEventListener("click", () => {
      localStorage.removeItem("vdl_hist");
      renderHistory();
      showToast(state.settings.lang === "en" ? "🗑 History cleared" : "🗑 تم مسح السجل");
    });

    // أزرار نافذة التحميل المنبثقة وشريط الخلفية
    document.getElementById("dlModalBgBtn").addEventListener("click", minimizeDownloadToBackground);
    document.getElementById("dlModalMinIconBtn").addEventListener("click", minimizeDownloadToBackground);
    document.getElementById("dlModalCancelBtn").addEventListener("click", cancelActiveDownload);
    document.getElementById("bgDlCancelBtn").addEventListener("click", cancelActiveDownload);
    document.getElementById("bgDlRestoreBtn").addEventListener("click", () => {
      if (state.activeDownload) openDownloadModal(state.activeDownload);
    });
    document.getElementById("dlModalOverlay").addEventListener("click", (e) => {
      if (e.target === e.currentTarget && state.activeDownload) {
        minimizeDownloadToBackground();
      }
    });

    // تبديل الصفحات عبر شريط التنقل السفلي الثابت
    document.querySelectorAll(".bnav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-nav");
        if (target) switchPage(target);
      });
    });
  }

  /* ============================================================================
   * استقبال الروابط المشتركة تلقائياً (Web Share Target / Query Params)
   * ============================================================================ */

  function checkSharedUrlOnLoad() {
    const params = new URLSearchParams(window.location.search);
    const shared = params.get("url") || params.get("text") || "";
    const found = extractUrlFromText(shared);
    if (found) {
      document.getElementById("urlInput").value = found;
      updateInputIndicators();
      extractMedia(found);
    }
  }

  /* ============================================================================
   * التشغيل الأولي
   * ============================================================================ */

  document.addEventListener("DOMContentLoaded", () => {
    bindEvents();
    applyLanguageAndTheme();
    updateInputIndicators();
    fetchServerStatus();
    checkSharedUrlOnLoad();
  });
})();