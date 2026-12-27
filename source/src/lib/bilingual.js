// Presentation helpers for interface metadata. Source texts remain untouched;
// these helpers only choose an existing Arabic or English label.

export function surahName(surah, lang = 'ar') {
  if (!surah) return '';
  if (lang === 'en') return surah.englishName || surah.surahNameEn || surah.name || '';
  return String(surah.name || surah.surahName || '').replace(/^سُورَةُ\s*/, '');
}

export function bookTitle(book, lang = 'ar') {
  return lang === 'en' ? book?.titleEn || book?.titleAr || '' : book?.titleAr || book?.titleEn || '';
}

export function bookAuthor(book, lang = 'ar') {
  return lang === 'en' ? book?.authorEn || book?.authorAr || '' : book?.authorAr || book?.authorEn || '';
}

const bookEditions = {
  'risalat-al-tawhid': { en: 'First edition · 1315 AH · 1897 CE', format: 'Scanned PDF · 144 pages' },
  'hadhihi-risalat-al-tawhid': { en: '1332 AH edition · 1914 CE', format: 'Scanned PDF · 66 pages' },
  'thabat-al-iman': { en: '1329 AH edition · approximately 1911 CE', format: 'Scanned PDF · 282 pages' },
};

export function bookEdition(book, lang = 'ar') {
  return lang === 'en' ? bookEditions[book?.id]?.en || book?.edition || '' : book?.edition || '';
}

export function bookFormat(book, lang = 'ar') {
  return lang === 'en' ? bookEditions[book?.id]?.format || 'Scanned PDF' : book?.format || '';
}

export function tafsirName(book, lang = 'ar') {
  return lang === 'en' ? book?.en || book?.ar || '' : book?.ar || book?.en || '';
}

const tafsirAuthors = {
  'ar.muyassar': 'King Fahd Complex for the Printing of the Noble Qur’an',
  'ar.qurtubi': 'Imam Abu Abdullah al-Qurtubi',
  'ar.baghawi': 'Imam Abu Muhammad al-Baghawi',
  'ibn-kathir': 'Imam Imad ad-Din Ibn Kathir',
  'al-tabari': 'Imam Muhammad ibn Jarir al-Tabari',
  'al-sadi': 'Sheikh Abdurrahman bin Nasser as-Saadi',
  'ar.jalalayn': 'Jalal ad-Din al-Mahalli and Jalal ad-Din as-Suyuti',
};

export function tafsirAuthor(book, lang = 'ar') {
  return lang === 'en' ? tafsirAuthors[book?.id] || book?.authorEn || book?.authorAr || '' : book?.authorAr || '';
}

const hadithAuthors = {
  bukhari: 'Imam Muhammad ibn Ismail al-Bukhari',
  muslim: 'Imam Muslim ibn al-Hajjaj al-Nisaburi',
  abudawud: 'Imam Abu Dawud al-Sijistani',
  tirmidhi: 'Imam Muhammad ibn Isa al-Tirmidhi',
  nasai: 'Imam Ahmad ibn Shu’ayb al-Nasa’i',
  ibnmajah: 'Imam Muhammad ibn Yazid ibn Majah',
  nawawi: 'Imam Yahya ibn Sharaf an-Nawawi',
  riyad: 'Imam Yahya ibn Sharaf an-Nawawi',
  bulugh: 'Imam Ahmad ibn Ali ibn Hajar al-Asqalani',
  adab: 'Imam Muhammad ibn Ismail al-Bukhari',
};

export function collectionName(collection, lang = 'ar') {
  return lang === 'en' ? collection?.nameEn || collection?.nameAr || '' : collection?.nameAr || collection?.nameEn || '';
}

export function collectionAuthor(collection, lang = 'ar') {
  return lang === 'en' ? collection?.authorEn || hadithAuthors[collection?.id] || collection?.authorAr || '' : collection?.authorAr || '';
}

const traditions = {
  'المدرسة الحنبلية': 'Hanbali school',
  'المدرسة الشافعية': 'Shafi‘i school',
  'إمام أهل السنة': 'Imam of Ahl al-Sunnah',
  'صاحب الصحيح': 'Author of al-Sahih',
  'التيار السلفي': 'Salafi movement',
  'علم من علماء العصر': 'Contemporary scholar',
  'عالم في مصطلح الحديث': 'Scholar of hadith terminology',
};

export function traditionName(tradition, lang = 'ar') {
  return lang === 'en' ? traditions[tradition] || tradition || '' : tradition || '';
}

const categoryNames = {
  all: { ar: 'كل الكتب', en: 'All books' },
  aqeedah: { ar: 'العقيدة والتوحيد', en: 'Aqeedah & Tawheed' },
  tafsir: { ar: 'التفسير وعلوم القرآن', en: 'Tafsir & Qur’anic sciences' },
};

export function categoryName(category, lang = 'ar') {
  const item = typeof category === 'object' ? category : categoryNames[category];
  return lang === 'en' ? item?.en || category || '' : item?.ar || category || '';
}

export function historyTitle(item, lang = 'ar', { quranMeta, books: libraryBooks } = {}) {
  if (!item) return '';
  if (item.type === 'quran') {
    const [surahNumber, ayahNumber] = String(item.id || '').split(':');
    const surah = quranMeta?.surahs?.[Number(surahNumber) - 1];
    if (lang === 'en') return `Surah ${surah?.englishName || surahNumber} · Ayah ${ayahNumber}`;
    return `سورة ${surah ? surah.name.replace(/^سُورَةُ\s*/, '') : surahNumber} · الآية ${ayahNumber}`;
  }
  if (item.type === 'book' || item.type === 'books') {
    const book = libraryBooks?.find((entry) => entry.id === item.id);
    if (book) return bookTitle(book, lang);
  }
  return item.title || '';
}
