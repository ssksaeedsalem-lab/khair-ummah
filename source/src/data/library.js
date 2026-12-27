export const scholars = [
  { id: 'ibn-taymiyyah', ar: 'شيخ الإسلام ابن تيمية', en: 'Ibn Taymiyyah', tradition: 'المدرسة الحنبلية', url: 'https://shamela.ws/' },
  { id: 'ibn-qayyim', ar: 'ابن قيم الجوزية', en: 'Ibn Qayyim al-Jawziyyah', tradition: 'المدرسة الحنبلية', url: 'https://shamela.ws/' },
  { id: 'ibn-kathir', ar: 'الإمام ابن كثير', en: 'Ibn Kathir', tradition: 'المدرسة الشافعية', url: 'https://shamela.ws/' },
  { id: 'ahmad', ar: 'الإمام أحمد بن حنبل', en: 'Imam Ahmad ibn Hanbal', tradition: 'إمام أهل السنة', url: 'https://sunnah.com/' },
  { id: 'bukhari', ar: 'الإمام محمد بن إسماعيل البخاري', en: 'Imam al-Bukhari', tradition: 'صاحب الصحيح', url: 'https://sunnah.com/bukhari' },
  { id: 'muslim', ar: 'الإمام مسلم بن الحجاج', en: 'Imam Muslim', tradition: 'صاحب الصحيح', url: 'https://sunnah.com/muslim' },
  { id: 'ibn-abd-al-wahhab', ar: 'محمد بن عبد الوهاب', en: 'Muhammad ibn Abd al-Wahhab', tradition: 'التيار السلفي', url: 'https://shamela.ws/' },
  { id: 'ibn-baz', ar: 'عبد العزيز بن باز', en: 'Abdul Aziz ibn Baz', tradition: 'علم من علماء العصر', url: 'https://www.binbaz.org.sa/' },
  { id: 'ibn-uthaimeen', ar: 'محمد بن صالح العثيمين', en: 'Muhammad ibn Salih al-Uthaymeen', tradition: 'علم من علماء العصر', url: 'https://www.ibnothaimeen.com/' },
  { id: 'albani', ar: 'محمد ناصر الدين الألباني', en: 'Muhammad Nasir al-Din al-Albani', tradition: 'عالم في مصطلح الحديث', url: 'https://www.alalbany.net/' },
  { id: 'fawzan', ar: 'صالح الفوزان', en: 'Salih al-Fawzan', tradition: 'علم من علماء العصر', url: 'https://www.alfawzan.af.org.sa/' },
];

// MP3Quran recitation codes, not numeric catalogue IDs, are used in URLs.
// Abdul Basit has separate recordings: r1 is Mujawwad, r2 is Warsh, and
// r3 is the complete Hafs an Asim murattal recording used by this reader.
export const reciters = [
  { id: 'ar.alafasy', ar: 'مشاري راشد العفاسي', en: 'Mishary Rashid Alafasy', mp3quran: 'mishary-alafasy/r1', catalogueId: 118, styleAr: 'مرتمل', styleEn: 'Murattal' },
  { id: 'ar.minshawi', ar: 'محمد صديق المنشاوي', en: 'Mohamed Siddiq El-Minshawi', mp3quran: 'muhammad-minshawi/r1', catalogueId: 107, styleAr: 'مرتمل', styleEn: 'Murattal' },
  { id: 'ar.husary', ar: 'محمود خليل الحصري', en: 'Mahmoud Khalil Al-Hussary', mp3quran: 'mahmoud-husary/r1', catalogueId: 113, styleAr: 'مرتمل', styleEn: 'Murattal' },
  { id: 'ar.ali-jaber', ar: 'علي جابر', en: 'Ali Jaber', mp3quran: 'ali-jaber/r1', catalogueId: 74, styleAr: 'مرتمل', styleEn: 'Murattal' },
  { id: 'ar.abdulbasitmurattal', ar: 'عبد الباسط عبد الصمد', en: 'Abdul Basit Abdus Samad', mp3quran: 'abdulbasit-abdulsamad/r3', catalogueId: 51, styleAr: 'مرتمل · حفص عن عاصم', styleEn: 'Murattal · Hafs an Asim' },
  { id: 'ar.abdurrahmaansudais', ar: 'عبد الرحمن السديس', en: 'Abdul Rahman Al-Sudais', mp3quran: 'abdulrahman-sudais/r1', catalogueId: 52, styleAr: 'مرتمل', styleEn: 'Murattal' },
];

export const tafsirs = [
  { id: 'ar.muyassar', ar: 'التفسير الميسر', en: 'Tafsir al-Muyassar', authorAr: 'مجمع الملك فهد لطباعة المصحف الشريف', api: true, source: 'https://api.alquran.cloud/v1/edition/ar.muyassar' },
  { id: 'ar.qurtubi', ar: 'تفسير القرطبي', en: 'Tafsir al-Qurtubi', authorAr: 'الإمام أبو عبد الله القرطبي', api: true, source: 'https://api.alquran.cloud/v1/edition/ar.qurtubi' },
  { id: 'ar.baghawi', ar: 'تفسير البغوي', en: 'Tafsir al-Baghawi', authorAr: 'الإمام أبو محمد البغوي', api: true, source: 'https://api.alquran.cloud/v1/edition/ar.baghawi' },
  { id: 'ibn-kathir', ar: 'تفسير ابن كثير', en: 'Tafsir Ibn Kathir', authorAr: 'الإمام عماد الدين ابن كثير', api: false, quranComId: 14, source: 'https://quran.com/' },
  { id: 'al-tabari', ar: 'تفسير الطبري', en: 'Tafsir al-Tabari', authorAr: 'الإمام محمد بن جرير الطبري', api: false, quranComId: 15, source: 'https://quran.com/' },
  { id: 'al-sadi', ar: 'تفسير السعدي', en: 'Tafsir al-Sa’di', authorAr: 'الشيخ عبد الرحمن بن ناصر السعدي', api: false, quranComId: 91, source: 'https://quran.com/' },
  { id: 'ar.jalalayn', ar: 'تفسير الجلالين', en: 'Tafsir al-Jalalayn', authorAr: 'الجلاّلين', api: true, source: 'https://api.alquran.cloud/v1/edition/ar.jalalayn' },
];

export const sourceRegistry = [
  { id: 'tanzil', name: 'Tanzil Quran Text', ar: 'نص Tanzil العثماني', url: 'https://tanzil.net/', license: 'CC BY 3.0 — نسخ حرفي مع النسبة وعدم التغيير', licenseEn: 'CC BY 3.0 — copy verbatim with attribution and the source link; do not alter the text.', use: 'نص القرآن مضمّن مع إشعار حقوقه', useEn: 'Bundled Uthmani text with the required Tanzil notice and link.' },
  { id: 'alquran', name: 'AlQuran Cloud API', ar: 'واجهة AlQuran Cloud', url: 'https://alquran.cloud/terms-and-conditions', license: 'النص العثماني حرّ الاستخدام مع النسبة؛ الترجمات والتلاوات حقوق أصحابها—راجع الشروط', licenseEn: 'The Uthmani text is offered for use with attribution; translations and recitations remain the rights of their owners—review the terms.', use: 'التفسير عند الطلب، دون حفظ الترجمات محليًا', useEn: 'Tafsir is fetched on demand; translated text is not stored locally.' },
  { id: 'mp3quran', name: 'MP3Quran API', ar: 'واجهة MP3Quran', url: 'https://docs.mp3quran.net/', termsUrl: 'https://www.mp3quran.net/eng/privacy', license: 'واجهة مجانية للقراءة بلا مفتاح؛ صفحة الحقوق الرسمية تسمح للمطورين/الزوار باستخدام المواد والروابط. الحقوق تبقى لأصحاب التسجيلات', licenseEn: 'Keyless read-only API. MP3Quran’s official rights page permits developers/visitors to use site material and links; recording rights remain with their owners.', use: 'بث مباشر من روابط المصدر ومقاطع الآيات عند الطلب، دون إعادة رفع الملفات', useEn: 'Stream source audio URLs and ayah clips on demand; do not rehost recordings.' },
  { id: 'hadith-api', name: 'Hadith API — fawazahmed0', ar: 'مصدر الحديث المفتوح', url: 'https://github.com/fawazahmed0/hadith-api', license: 'Unlicense للـ dataset؛ حقوق النص الأصلي تبقى لأصحابها', licenseEn: 'Unlicense for the dataset; rights in the original hadith texts remain with their owners.', use: 'ست مجموعات حديثية والأربعون النووية، مع النسبة وعدم استنتاج الأحكام', useEn: 'Six hadith collections and the Forty Hadith of al-Nawawi, with attribution and no inferred rulings.' },
  { id: 'sunnah', name: 'Sunnah.com', ar: 'مصدر sunnah.com', url: 'https://sunnah.com/about', license: 'لا إعادة توزيع جماعي؛ روابط خارجية فقط', licenseEn: 'No bulk redistribution; external links only.', use: 'روابط رياض الصالحين وبلوغ المرام والأدب المفرد', useEn: 'Links to Riyad as-Salihin, Bulugh al-Maram, and Adab al-Mufrad.' },
  { id: 'hisn', name: 'Hisn al-Muslim official API', ar: 'الواجهة الرسمية لحصن المسلم', url: 'https://www.hisnmuslim.com/api/ar/husn_ar.json', license: 'لا ترخيص صريح مضمّن — عرض عبر المصدر فقط', licenseEn: 'No explicit license is bundled—display through the source only.', use: 'أقسام الأذكار الأخرى عند الطلب', useEn: 'Other adhkar sections are fetched on demand.' },
  { id: 'seen-adhkar', name: 'Seen Arabic Adhkar DB', ar: 'قاعدة أذكار Seen Arabic', url: 'https://github.com/Seen-Arabic/Morning-And-Evening-Adhkar-DB', license: 'MIT للـ dataset مع حقوق النصوص الأصلية', licenseEn: 'MIT for the dataset; rights in the original texts remain with their owners.', use: 'أذكار الصباح والمساء مع التخريج', useEn: 'Morning and evening adhkar with references.' },
  { id: 'hadithub', name: 'HaditHub API', ar: 'واجهة HaditHub', url: 'https://hadithub.com/developers', license: 'مراجع وروابط للمصادر غير المرخّصة؛ لا نعيد نشر نصوصها', licenseEn: 'References and links to unlicensed sources; we do not republish their texts.', use: 'البحث عن المراجع والروابط الأصلية', useEn: 'Search references and links to the original sources.' },
  { id: 'quran-com', name: 'Quran.com external tafsir reader', ar: 'قارئ التفاسير الخارجي', url: 'https://quran.com/', license: 'روابط خارجية فقط — لا نعيد نشر نصوص الطبعات', licenseEn: 'External links only—no texts from these editions are republished.', use: 'روابط مباشرة لتفسير ابن كثير والطبري والسعدي', useEn: 'Direct external links for Ibn Kathir, al-Tabari, and al-Sa’di tafsir.' },
  { id: 'fonts', name: 'Amiri Quran & IBM Plex Sans Arabic', ar: 'خطوط Amiri Quran وIBM Plex Sans Arabic', url: 'https://github.com/aliftype/amiri', license: 'SIL Open Font License 1.1', licenseEn: 'SIL Open Font License 1.1', use: 'خطوط الواجهة والمصحف مع إشعار OFL المضمّن', useEn: 'Interface and mushaf fonts with the bundled OFL notices.' },
  { id: 'wordmark', name: 'Amiri Quran — vector wordmark', ar: 'أميري Quran — شعار متجهي', url: 'https://github.com/aliftype/amiri', license: 'SIL Open Font License 1.1 — إشعار الرخصة مرفق', licenseEn: 'SIL Open Font License 1.1 — license notice included.', use: 'رسم كلمة خير أمة كمسارات متجهة، دون توزيع خط Thmanyah أو صور العلماء', useEn: 'Draw the Khair Ummah wordmark as vector outlines; do not distribute the Thmanyah font or scholar images.' },
  { id: 'aladhan', name: 'Aladhan Prayer Times API', ar: 'واجهة Aladhan لمواقيت الصلاة', url: 'https://aladhan.com/prayer-times-api', license: 'خدمة حساب المواقيت — راجع شروط الخدمة والمسجد المحلي', licenseEn: 'Prayer-time calculation service — review its terms and your local mosque.', use: 'مواقيت الصلاة حسب الإحداثيات وطريقة الحساب، دون حفظ الموقع على الخادم', useEn: 'Location-based prayer times using coordinates and a calculation method; no server-side location storage.' },
];
