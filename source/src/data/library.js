export const categories = [
  { id: 'all', ar: 'كل الكتب', en: 'All books' },
  { id: 'aqeedah', ar: 'العقيدة والتوحيد', en: 'Aqeedah & Tawheed' },
  { id: 'tafsir', ar: 'التفسير وعلوم القرآن', en: 'Tafsir & Qur’anic sciences' },
];

// Only title-page-checked, same-origin PDFs are displayed in the book catalogue.
// ACO's copyright guidance and the inspected edition details are recorded in
// public/licenses/aco-books.txt. External search links are not treated as
// permission to redistribute an edition.
export const books = [
  {
    id: 'risalat-al-tawhid',
    titleAr: 'رسالة التوحيد',
    titleEn: 'Risālat al-Tawḥīd',
    authorAr: 'محمد عبده المصري',
    authorEn: 'Muhammad Abduh al-Misri',
    category: 'aqeedah',
    descriptionAr: 'رسالة في التوحيد تأليف محمد عبده المصري، الطبعة الأولى بالمطبعة الكبرى الأميرية بولاق، سنة ١٣١٥هـ الموافق ١٨٩٧م، ضمن مجموعة ACO.',
    descriptionEn: 'A treatise on Tawhid by Muhammad Abduh al-Misri in the first edition printed at al-Matba’a al-Kubra al-Amiriyya, Bulaq, in 1315 AH / 1897 CE, digitized by ACO.',
    edition: 'الطبعة الأولى · ١٣١٥هـ · ١٨٩٧م',
    format: 'PDF مصوّر · ١٤٤ صفحة',
    sourceUrl: 'https://aco.dlib.nyu.edu/book/columbia_aco001375/1',
    sourceName: 'Arabic Collections Online · Columbia/NYU',
    license: 'مصدر ACO يصف المواد المعروضة بأنها ملك عام؛ فُحصت صفحة العنوان والطبعة قبل الإدراج.',
    licenseEn: 'ACO describes the materials displayed on its site as public domain; the title page and edition were inspected before inclusion.',
    licenseUrl: 'https://aco.dlib.nyu.edu/about',
    licenseType: 'aco-public-domain',
    featured: true,
    pdfUrl: './books/risalat-al-tawhid.pdf',
    cover: './books/risalat-al-tawhid-cover.jpg',
    pages: 144,
    sourceId: 'columbia_aco001375',
  },
  {
    id: 'hadhihi-risalat-al-tawhid',
    titleAr: 'هذه رسالة في التوحيد والتثليث',
    titleEn: 'This Treatise on Tawhid and Trinity',
    authorAr: 'مؤلف غير مذكور',
    authorEn: 'Anonymous author',
    category: 'aqeedah',
    descriptionAr: 'رسالة في التوحيد والتثليث، طبعة مطبعة العرفان بصيدا سنة ١٣٣٢هـ الموافق ١٩١٤م. نسخة مصوّرة موثّقة المصدر عبر Arabic Collections Online.',
    descriptionEn: 'A treatise on Tawhid and Trinity in the El Irfan press edition of 1332 AH / 1914 CE, digitized by Arabic Collections Online.',
    edition: 'طبعة ١٣٣٢هـ · ١٩١٤م',
    format: 'PDF مصوّر · ٦٦ صفحة',
    sourceUrl: 'https://aco.dlib.nyu.edu/book/princeton_aco003489/1',
    sourceName: 'Arabic Collections Online · Princeton/NYU',
    license: 'مصدر ACO يصف المواد المعروضة بأنها ملك عام؛ فُحصت صفحة العنوان والطبعة قبل الإدراج.',
    licenseEn: 'ACO describes the materials displayed on its site as public domain; the title page and edition were inspected before inclusion.',
    licenseUrl: 'https://aco.dlib.nyu.edu/about',
    licenseType: 'aco-public-domain',
    featured: false,
    pdfUrl: './books/hadhihi-risalat-al-tawhid.pdf',
    cover: './books/hadhihi-risalat-al-tawhid-cover.jpg',
    pages: 66,
    sourceId: 'princeton_aco003489',
  },
  {
    id: 'thabat-al-iman',
    titleAr: 'ثبات الإيمان ونصرة القرآن',
    titleEn: 'Thabat al-Iman wa-Nusrat al-Quran',
    authorAr: 'محمد حلاوة المرصفي',
    authorEn: 'Muhammad Halawa al-Mirsafi',
    category: 'tafsir',
    descriptionAr: 'كتاب في الرد على الطعن في القرآن، طبعة سنة ١٣٢٩هـ تقريبًا ١٩١١م، ضمن مجموعة ACO الموثّقة المصدر.',
    descriptionEn: 'A defense of the Qur’an in the edition of 1329 AH / approximately 1911 CE, digitized by Arabic Collections Online.',
    edition: 'طبعة ١٣٢٩هـ · تقريبًا ١٩١١م',
    format: 'PDF مصوّر · ٢٨٢ صفحة',
    sourceUrl: 'https://aco.dlib.nyu.edu/book/aub_aco001276/1',
    sourceName: 'Arabic Collections Online · NYU',
    license: 'مصدر ACO يصف المواد المعروضة بأنها ملك عام؛ فُحصت صفحة العنوان والطبعة قبل الإدراج.',
    licenseEn: 'ACO describes the materials displayed on its site as public domain; the title page and edition were inspected before inclusion.',
    licenseUrl: 'https://aco.dlib.nyu.edu/about',
    licenseType: 'aco-public-domain',
    featured: true,
    pdfUrl: './books/thabat-al-iman.pdf',
    cover: './books/thabat-al-iman-cover.jpg',
    pages: 282,
    sourceId: 'aub_aco001276',
  },
];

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
  { id: 'ishamela', name: 'iShamela / Shamela', ar: 'مشروع المكتبة الشاملة', url: 'https://github.com/YasserCherfaoui/iShamela', license: 'كود مفتوح ≠ ترخيص كل الكتب', licenseEn: 'Open-source code does not license every book.', use: 'روابط خارجية فقط للمراجع غير المضمّنة', useEn: 'External links only for references that are not bundled.' },
  { id: 'aco', name: 'Arabic Collections Online', ar: 'المجموعات العربية Online', url: 'https://aco.dlib.nyu.edu/about', license: 'إرشادات ACO: المواد المعروضة في المجال العام بعد مراجعة حقوق بلدان النشر', licenseEn: 'ACO guidance: displayed materials are public domain after review of publication-country rights.', use: 'نسخ PDF مع سجل فحص الطبعة وحقوق المصدر', useEn: 'Bundled PDFs with an edition-inspection and source-rights record.' },
  { id: 'pdfjs', name: 'Mozilla PDF.js', ar: 'محرك PDF.js', url: 'https://mozilla.github.io/pdf.js/', license: 'Apache-2.0 — retaining the license and notice', licenseEn: 'Apache-2.0 — retain the license and notice.', use: 'عرض صفحات PDF المحلية داخل التطبيق', useEn: 'Render bundled local PDF pages inside the app.' },
  { id: 'wordmark', name: 'Amiri Quran — vector wordmark', ar: 'أميري Quran — شعار متجهي', url: 'https://github.com/aliftype/amiri', license: 'SIL Open Font License 1.1 — إشعار الرخصة مرفق', licenseEn: 'SIL Open Font License 1.1 — license notice included.', use: 'رسم كلمة خير أمة كمسارات متجهة، دون توزيع خط Thmanyah أو صور العلماء', useEn: 'Draw the Khair Ummah wordmark as vector outlines; do not distribute the Thmanyah font or scholar images.' },
];
