import React, { useEffect, useMemo, useState } from 'react';
import { Bookmark, BookOpen, MessageSquareText, Sparkles, LibraryBig, Search, X, ChevronLeft, ChevronRight, Clock3, Trash2, ArrowLeft, ArrowRight } from 'lucide-react';
import { useApp } from '../lib/store';
import { cx, normalizeArabicCompact, translate } from '../lib/utils';
import quranMeta from '../data/quran-meta.json';
import hadithSeed from '../data/hadith-seed.json';
import adhkarSeed from '../data/adhkar-seed.json';
import { books, tafsirs } from '../data/library';
import { bookAuthor, collectionName, historyTitle, surahName, tafsirName } from '../lib/bilingual';
import { Badge, EmptyState, PageHeader } from '../components/Ui';

const tabs = [
  { id: 'all', ar: 'الكل', en: 'All', icon: Bookmark },
  { id: 'quran', ar: 'القرآن', en: 'Qur’an', icon: BookOpen },
  { id: 'hadith', ar: 'الحديث', en: 'Hadith', icon: MessageSquareText },
  { id: 'adhkar', ar: 'الأذكار', en: 'Adhkar', icon: Sparkles },
  { id: 'books', ar: 'الكتب', en: 'Books', icon: LibraryBig },
  { id: 'tafsir', ar: 'التفسير', en: 'Tafsir', icon: BookOpen },
];

export default function BookmarksPage() {
  const { settings, navigate, bookmarks, toggleBookmark, history, quranData, loadQuran, hadithData, adhkarData } = useApp();
  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');
  const t = (key) => translate(settings.lang, key);
  const isRtl = settings.lang === 'ar';
  const Arrow = isRtl ? ArrowLeft : ArrowRight;
  const Chevron = isRtl ? ChevronLeft : ChevronRight;

  useEffect(() => { if (bookmarks.quran?.length && !quranData) loadQuran().catch(() => {}); }, [bookmarks.quran?.length, quranData, loadQuran]);

  const entries = useMemo(() => {
    const result = [];
    (bookmarks.quran || []).forEach((id) => {
      const [surah, ayah] = id.split(':').map(Number);
      const meta = quranMeta.surahs[surah - 1];
      const verse = quranData?.surahs?.[surah - 1]?.ayahs?.[ayah - 1];
      result.push({ type: 'quran', id, title: `${meta ? surahName(meta, settings.lang) : (settings.lang === 'ar' ? `سورة ${surah}` : `Surah ${surah}`)} · ${t('ayah')} ${ayah}`, text: verse?.text || `${surah}:${ayah}`, route: `quran/${surah}/${ayah}`, icon: BookOpen });
    });
    (bookmarks.hadith || []).forEach((id) => {
      const [collectionId, number] = id.split(':');
      const collection = hadithData[collectionId] || hadithSeed.collections.find((item) => item.id === collectionId);
      const hadith = collection?.hadiths.find((item) => String(item.hadithnumber) === String(number));
      result.push({ type: 'hadith', id, title: `${collection ? collectionName(collection, settings.lang) : collectionId} · ${t('hadithNumber')} ${number}`, text: hadith?.text || id, route: `hadith/${collectionId}/${number}`, icon: MessageSquareText });
    });
    (bookmarks.adhkar || []).forEach((id) => {
      const item = adhkarSeed.items.find((row) => row.id === id) || Object.values(adhkarData).flatMap((category) => category.items).find((row) => row.id === id);
      result.push({ type: 'adhkar', id, title: item?.categoryTitle || item?.source?.split('—')[1] || (settings.lang === 'ar' ? 'ذكر محفوظ' : 'Saved dhikr'), text: item?.text || id, route: item?.official ? `adhkar/official/${item.categoryId}` : item?.categoryId ? `adhkar/${item.categoryId === 'both' ? 'morning' : item.categoryId}` : 'adhkar/morning', icon: Sparkles });
    });
    (bookmarks.books || []).forEach((id) => {
      const book = books.find((item) => item.id === id);
      if (book) result.push({ type: 'books', id, title: settings.lang === 'ar' ? book.titleAr : book.titleEn, text: bookAuthor(book, settings.lang), route: `library/${id}`, icon: LibraryBig });
    });
    (bookmarks.tafsir || []).forEach((id) => {
      const [bookId, surah, ayah] = id.split(':');
      const book = tafsirs.find((item) => item.id === bookId);
      result.push({ type: 'tafsir', id, title: `${book ? tafsirName(book, settings.lang) : bookId} · ${surah}:${ayah}`, text: settings.lang === 'ar' ? 'تفسير محفوظ' : 'Saved tafsir', route: `tafsir/${surah}/${ayah}/${bookId}`, icon: BookOpen });
    });
    return result;
  }, [bookmarks, quranData, hadithData, adhkarData, settings.lang]);

  const filtered = entries.filter((entry) => (tab === 'all' || entry.type === tab || (tab === 'books' && entry.type === 'books')) && (!query || normalizeArabicCompact(`${entry.title} ${entry.text}`).includes(normalizeArabicCompact(query))));
  const remove = (entry) => toggleBookmark(entry.type === 'books' ? 'books' : entry.type, entry.id);

  return (
    <div className="bookmarks-page page-enter">
      <PageHeader eyebrow={settings.lang === 'ar' ? 'مساحتك الشخصية' : 'YOUR PERSONAL SPACE'} title={t('bookmarks')} description={settings.lang === 'ar' ? 'آيات وأحاديث وأذكار وكتب حفظتها على هذا الجهاز.' : 'Ayahs, hadith, adhkar, and books saved on this device.'} actions={<Badge tone="gold">{entries.length} {t('results')}</Badge>} />
      <div className="bookmarks-tabs">{tabs.map((item) => { const Icon = item.icon; const count = item.id === 'all' ? entries.length : entries.filter((entry) => entry.type === item.id || (item.id === 'books' && entry.type === 'books')).length; return <button type="button" key={item.id} className={cx(tab === item.id && 'active')} onClick={() => setTab(item.id)}><Icon size={17} />{settings.lang === 'ar' ? item.ar : item.en}<span>{count}</span></button>; })}</div>
      <div className="bookmarks-search"><Search size={18} /><input value={query} aria-label={settings.lang === 'ar' ? 'ابحث في المحفوظات' : 'Search saved items'} onChange={(event) => setQuery(event.target.value)} placeholder={settings.lang === 'ar' ? 'ابحث في المحفوظات…' : 'Search saved items…'} />{query && <button type="button" aria-label={t('close')} onClick={() => setQuery('')}><X size={16} /></button>}</div>
      {filtered.length ? <div className="saved-list">{filtered.map((entry) => { const Icon = entry.icon; return <article className="saved-card content-card" key={`${entry.type}-${entry.id}`}><span className="saved-card-icon"><Icon size={21} /></span><button type="button" className="saved-card-copy" onClick={() => navigate(entry.route)}><div><Badge tone={entry.type === 'quran' ? 'gold' : 'sage'}>{entry.type === 'quran' ? t('quran') : entry.type === 'hadith' ? t('hadith') : entry.type === 'adhkar' ? t('adhkar') : entry.type === 'books' ? t('library') : t('tafsir')}</Badge></div><h2 dir="auto">{entry.title}</h2><p dir={entry.type === 'quran' || entry.type === 'hadith' || entry.type === 'adhkar' ? 'rtl' : undefined} lang={entry.type === 'quran' || entry.type === 'hadith' || entry.type === 'adhkar' ? 'ar' : undefined}>{entry.text}</p></button><div className="saved-card-actions"><button type="button" className="text-button accent" onClick={() => navigate(entry.route)}>{t('open')}<Arrow size={14} /></button><button type="button" className="icon-button is-saved" onClick={() => remove(entry)} aria-label={t('removeFavorite')}><X size={17} /></button></div></article>; })}</div> : <EmptyState icon={Bookmark} title={entries.length ? t('noResults') : t('bookmarksEmpty')} description={entries.length ? t('noResultsText') : settings.lang === 'ar' ? 'ابدأ بقراءة آية أو حفظ حديث أو كتاب.' : 'Start by reading an ayah or saving a hadith or book.'} action={<button type="button" className="button button-primary" onClick={() => navigate('quran')}>{t('readQuran')}<Arrow size={15} /></button>} />}
      <section className="history-section"><div className="section-title-row"><h2>{t('recentlyRead')}</h2><span>{history.length}</span></div>{history.length ? <div className="history-list">{history.slice(0, 8).map((item, index) => <button type="button" key={`${item.type}-${item.id}-${index}`} onClick={() => navigate(item.route)}><Clock3 size={16} /><span><strong>{historyTitle(item, settings.lang, { quranMeta, books })}</strong><small>{item.type === 'quran' ? t('quran') : item.type === 'book' ? t('library') : item.type}</small></span><Chevron size={15} /></button>)}</div> : <p className="muted">{t('historyEmpty')}</p>}</section>
    </div>
  );
}
