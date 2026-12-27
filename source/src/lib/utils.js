export const cx = (...values) => values.filter(Boolean).join(' ');

export function appRouteUrl(path = '') {
  const clean = String(path).replace(/^\/+/, '').replace(/^#\/?/, '');
  return new URL(`#/${clean}`, document.baseURI).href;
}

const marks = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\uFE20-\uFE2F]/g;
const markTest = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\uFE20-\uFE2F]/;

export function normalizeArabic(value = '') {
  return String(value)
    .replace(marks, '')
    .replace(/\u0640/g, '')
    .replace(/[آأإٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function normalizeArabicCompact(value = '') {
  return normalizeArabic(value).replace(/\s/g, '');
}

function charForSearch(char) {
  if (markTest.test(char)) return '';
  if (char === '\u0640') return '';
  if (/[آأإٱ]/.test(char)) return 'ا';
  if (char === 'ى') return 'ي';
  if (char === 'ة') return 'ه';
  if (/\p{L}|\p{N}/u.test(char)) return char;
  return '';
}

const bismillahTarget = normalizeArabicCompact('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ');

/**
 * Tanzil stores the opening Bismillah in the first ayah line of most surahs.
 * This returns a presentational split only: every source character is retained.
 * See https://tanzil.net/docs/a_note_on_bismillah
 */
export function splitTanzilBismillah(text = '') {
  if (!text) return null;
  let normalized = '';
  const positions = [];
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const searchChar = charForSearch(char);
    if (searchChar) {
      normalized += searchChar;
      positions.push(index);
    }
  }
  if (!normalized.startsWith(bismillahTarget)) return null;
  let end = positions[bismillahTarget.length - 1] + 1;
  while (end < text.length && (markTest.test(text[end]) || /\s/.test(text[end]))) end += 1;
  const prefix = text.slice(0, end);
  const rest = text.slice(end);
  if (!rest.trim()) return null;
  return { prefix, rest };
}

export function ayahDisplayParts(surahNumber, ayahNumber, text) {
  if (surahNumber !== 1 && surahNumber !== 9 && ayahNumber === 1) {
    return splitTanzilBismillah(text);
  }
  return null;
}

export function formatNumber(value, lang = 'ar') {
  return new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US').format(value);
}

export function formatDate(date = new Date(), lang = 'ar') {
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : 'en', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}

export function getDailyIndex(length, date = new Date()) {
  if (!length) return 0;
  const start = new Date(date.getFullYear(), 0, 0);
  const day = Math.floor((date - start) / 86400000);
  return day % length;
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const result = document.execCommand('copy');
    area.remove();
    return result;
  }
}

export async function shareText(title, text, url) {
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return 'shared';
    } catch (error) {
      if (error.name === 'AbortError') return 'cancelled';
    }
  }
  return (await copyText(`${text}\n${url || window.location.href}`)) ? 'copied' : 'error';
}

export function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable in private browsing; the UI still works in memory.
  }
}

export const translations = {
  ar: {
    home: 'الرئيسية', quran: 'القرآن الكريم', tafsir: 'التفسير', hadith: 'الحديث والسنة', adhkar: 'الأذكار', prayer: 'مواقيت الصلاة', prayerTimes: 'مواقيت الصلاة', scholars: 'العلماء', bookmarks: 'المحفوظات', sources: 'المصادر والتراخيص', settings: 'الإعدادات',
    search: 'ابحث في القرآن والحديث والتفسير والأذكار…', searchShort: 'ابحث…', globalSearch: 'البحث الشامل', continueReading: 'متابعة القراءة', startReading: 'ابدأ القراءة', dailyAyah: 'آية اليوم', dailyHadith: 'حديث اليوم', morning: 'أذكار الصباح', evening: 'أذكار المساء', quickAccess: 'وصول سريع', featuredScholars: 'علماء ومصادره', recentlyRead: 'آخر ما قرأت', viewAll: 'عرض الكل', read: 'اقرأ', open: 'افتح', save: 'حفظ', saved: 'محفوظ', copy: 'نسخ', share: 'مشاركة', tafsirAyah: 'تفسير الآية', play: 'استماع', pause: 'إيقاف مؤقت', next: 'التالي', previous: 'السابق', repeat: 'تكرار', surah: 'السورة', ayah: 'الآية', page: 'الصفحة', juz: 'الجزء', surahs: 'السور', pages: 'الصفحات', searchSurah: 'ابحث عن سورة…', light: 'فاتح', dark: 'داكن', language: 'English', loading: 'جارٍ التحميل…', error: 'تعذر تحميل المحتوى', retry: 'إعادة المحاولة', noResults: 'لا توجد نتائج', noResultsText: 'جرّب كلمة أخرى أو تصفح الأقسام.', source: 'المصدر', license: 'الترخيص', book: 'الكتاب', author: 'المؤلف', category: 'التصنيف', onlineReading: 'القراءة عبر المصدر', externalLink: 'رابط خارجي', favorite: 'مفضلة', addFavorite: 'إضافة إلى المفضلة', removeFavorite: 'إزالة من المفضلة', counter: 'العدّاد', reset: 'إعادة', progress: 'التقدم', completed: 'اكتمل', reference: 'المرجع', grades: 'أحكام المصدر', narrator: 'الراوي', collection: 'المجموعة', hadithNumber: 'رقم الحديث', chapter: 'الباب', allCollections: 'كل المجموعات', loadFullCollection: 'تحميل المجموعة كاملة', localCollection: 'نسخة محلية محدودة', fullCollection: 'المجموعة كاملة', searchHadith: 'ابحث في الحديث…', searchTafsir: 'ابحث في التفسير…', categories: 'الأقسام', all: 'الكل', morningAdhkar: 'أذكار الصباح', eveningAdhkar: 'أذكار المساء', afterPrayer: 'بعد الصلاة', beforeSleep: 'قبل النوم', uponWaking: 'عند الاستيقاظ', homeAdhkar: 'أذكار المنزل', mosqueAdhkar: 'أذكار المسجد', foodAdhkar: 'أذكار الطعام', travelAdhkar: 'أذكار السفر', duas: 'الأدعية', general: 'عام', settingsTitle: 'تفضيلات القراءة', theme: 'المظهر', fontSize: 'حجم خط القرآن', arabic: 'العربية', english: 'English', shortcuts: 'اختصارات لوحة المفاتيح', shortcutSearch: 'فتح البحث', shortcutClose: 'إغلاق', privacy: 'تُحفظ تفضيلاتك ومحفوظاتك على هذا الجهاز فقط.', offline: 'القرآن والأذكار المحلية مخزّنة بعد تثبيت التطبيق؛ الصوت والتفاسير وال APIs الخارجية تحتاج اتصالًا', pwa: 'تطبيق ويب قابل للتثبيت', about: 'عن خير أمة', methodology: 'منهجية اختيار المصادر', methodologyText: 'نختار النصوص الموثقة وال APIs الرسمية أو datasets ذات ترخيص واضح. لا نولد آيات أو أحاديث أو أحكامًا، ولا نعرض تفسيرًا مولدًا باعتباره قول عالم.', noApi: 'المحتوى غير مضمّن لأن حقوق النسخة غير واضحة؛ يمكن فتح المصدر الأصلي.', apiError: 'تعذر الوصول إلى المصدر. يمكنك إعادة المحاولة أو استخدام المحفوظات المحلية.', cached: 'محفوظ على هذا الجهاز', readMore: 'اقرأ المزيد', showLess: 'إخفاء', results: 'نتيجة', bookmarksEmpty: 'لا توجد محفوظات بعد. اضغط أيقونة الحفظ أثناء القراءة.', historyEmpty: 'ستظهر هنا آخر صفحاتك.', clear: 'مسح', close: 'إغلاق', menu: 'القائمة', homeGreeting: 'السلام عليكم ورحمة الله', homeSubtitle: 'رفيقك للقرآن والسنة والعلم النافع', continueSubtitle: 'أكمل من حيث توقفت', dailyVerseSource: 'نص Tanzil العثماني', dailyHadithSource: 'من dataset Hadith API', start: 'ابدأ', readQuran: 'اقرأ المصحف', listen: 'استمع', download: 'تنزيل', downloadNote: 'التنزيل متاح للتشغيل الشخصي والتعليمي وفق شروط المصدر', bookSaved: 'أُضيف إلى مكتبتك', copied: 'تم النسخ', shared: 'تمت المشاركة', notFound: 'الصفحة غير موجودة', backHome: 'العودة للرئيسية', install: 'تثبيت التطبيق', installKhairUmmah: 'تثبيت خير أمة', installed: 'تم التثبيت', installNote: 'ثبّت خير أمة من قائمة المتصفح للوصول السريع', notifications: 'التذكيرات', notificationsNote: 'التذكيرات الاختيارية تحتاج إذن المتصفح', enableNotifications: 'تفعيل التذكير', notificationsEnabled: 'تم تفعيل التذكير', notificationsDenied: 'لم يتم منح إذن التذكيرات', footer: 'خير أمة — معرفة موثقة، قراءة هادئة.', madeWith: 'صُمم للقراءة والبحث، لا لاستبدال أهل العلم.',
  },
  en: {
    home: 'Home', quran: 'Qur’an', tafsir: 'Tafsir', hadith: 'Hadith & Sunnah', adhkar: 'Adhkar', prayer: 'Prayer times', prayerTimes: 'Prayer times', scholars: 'Scholars', bookmarks: 'Saved', sources: 'Sources & licenses', settings: 'Settings', search: 'Search Qur’an, Hadith, Tafsir and adhkar…', searchShort: 'Search…', globalSearch: 'Global search', continueReading: 'Continue reading', startReading: 'Start reading', dailyAyah: 'Verse of the day', dailyHadith: 'Hadith of the day', morning: 'Morning Adhkar', evening: 'Evening Adhkar', quickAccess: 'Quick access', featuredScholars: 'Scholars & sources', recentlyRead: 'Recently read', viewAll: 'View all', read: 'Read', open: 'Open', save: 'Save', saved: 'Saved', copy: 'Copy', share: 'Share', tafsirAyah: 'Tafsir of this ayah', play: 'Play', pause: 'Pause', next: 'Next', previous: 'Previous', repeat: 'Repeat', surah: 'Surah', ayah: 'Ayah', page: 'Page', juz: 'Juz', surahs: 'Surahs', pages: 'Pages', searchSurah: 'Find a surah…', light: 'Light', dark: 'Dark', language: 'العربية', loading: 'Loading…', error: 'Content could not be loaded', retry: 'Try again', noResults: 'No results', noResultsText: 'Try another word or browse a section.', source: 'Source', license: 'License', book: 'Book', author: 'Author', category: 'Category', onlineReading: 'Read at source', externalLink: 'External link', favorite: 'Favorite', addFavorite: 'Add to favorites', removeFavorite: 'Remove from favorites', counter: 'Counter', reset: 'Reset', progress: 'Progress', completed: 'Completed', reference: 'Reference', grades: 'Source grades', narrator: 'Narrator', collection: 'Collection', hadithNumber: 'Hadith number', chapter: 'Chapter', allCollections: 'All collections', loadFullCollection: 'Load full collection', localCollection: 'Limited local selection', fullCollection: 'Full collection', searchHadith: 'Search hadith…', searchTafsir: 'Search tafsir…', categories: 'Categories', all: 'All', morningAdhkar: 'Morning Adhkar', eveningAdhkar: 'Evening Adhkar', afterPrayer: 'After prayer', beforeSleep: 'Before sleep', uponWaking: 'Upon waking', homeAdhkar: 'Home Adhkar', mosqueAdhkar: 'Mosque Adhkar', foodAdhkar: 'Food & drink', travelAdhkar: 'Travel', duas: 'Supplications', general: 'General', settingsTitle: 'Reading preferences', theme: 'Theme', fontSize: 'Qur’an text size', arabic: 'العربية', english: 'English', shortcuts: 'Keyboard shortcuts', shortcutSearch: 'Open search', shortcutClose: 'Close', privacy: 'Your preferences and saved items stay on this device.', offline: 'The Qur’an and local Adhkar are cached after app installation; audio, tafsir, and external APIs need a connection', pwa: 'Installable web app', about: 'About Khair Ummah', methodology: 'Source selection methodology', methodologyText: 'We use verified texts, official APIs, or clearly licensed datasets. We never generate ayahs, hadith, grades, or present generated interpretation as scholarly authority.', noApi: 'This content is not bundled because the edition’s rights are unclear; open the original source.', apiError: 'The source could not be reached. Retry or use locally saved content.', cached: 'Saved on this device', readMore: 'Read more', showLess: 'Show less', results: 'results', bookmarksEmpty: 'No saved items yet. Tap the save icon while reading.', historyEmpty: 'Your recent pages will appear here.', clear: 'Clear', close: 'Close', menu: 'Menu', homeGreeting: 'Peace be upon you', homeSubtitle: 'Your companion for Qur’an, Sunnah and beneficial knowledge', continueSubtitle: 'Pick up where you left off', dailyVerseSource: 'Tanzil Uthmani text', dailyHadithSource: 'Hadith API dataset', start: 'Start', readQuran: 'Read the Mushaf', listen: 'Listen', download: 'Download', downloadNote: 'Downloads are for personal and educational use under the source terms', bookSaved: 'Added to your library', copied: 'Copied', shared: 'Shared', notFound: 'Page not found', backHome: 'Back home', install: 'Install app', installKhairUmmah: 'Install Khair Ummah', installed: 'Installed', installNote: 'Install Khair Ummah from your browser menu for quick access', notifications: 'Reminders', notificationsNote: 'Optional reminders require browser permission', enableNotifications: 'Enable reminder', notificationsEnabled: 'Reminder enabled', notificationsDenied: 'Notification permission was not granted', footer: 'Khair Ummah — verified knowledge, quiet reading.', madeWith: 'Designed for reading and research, not as a substitute for scholars.',
  },
};

export function translate(lang, key) {
  return translations[lang]?.[key] || translations.ar[key] || key;
}
