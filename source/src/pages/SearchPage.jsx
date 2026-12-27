import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, BookOpen, MessageSquareText, ScrollText, Sparkles, X, ArrowLeft, ArrowRight, ExternalLink, LoaderCircle, ShieldCheck, Globe2 } from 'lucide-react';
import { useApp } from '../lib/store';
import { cx, normalizeArabicCompact, translate } from '../lib/utils';
import hadithSeed from '../data/hadith-seed.json';
import adhkarSeed from '../data/adhkar-seed.json';
import { multipliedItems, multipliedTitle } from '../lib/multiplied';
import { tafsirs } from '../data/library';
import { collectionName, surahName, tafsirAuthor, tafsirName } from '../lib/bilingual';
import { Badge, EmptyState, PageHeader } from '../components/Ui';

const typeMeta = {
  quran: { ar: 'القرآن', en: 'Qur’an', icon: BookOpen },
  hadith: { ar: 'الحديث', en: 'Hadith', icon: MessageSquareText },
  tafsir: { ar: 'التفسير', en: 'Tafsir', icon: ScrollText },
  adhkar: { ar: 'الأذكار', en: 'Adhkar', icon: Sparkles },
};

export default function SearchPage({ modal = false, onClose }) {
  const { route, navigate, settings, quranData, quranError, loadQuran, hadithData, adhkarData } = useApp();
  let routeQuery = '';
  try { routeQuery = decodeURIComponent(route.split('/').slice(1).join('/')); } catch { routeQuery = route.split('/').slice(1).join('/'); }
  const [query, setQuery] = useState(modal ? '' : routeQuery);
  const [type, setType] = useState('all');
  const [remoteLoading, setRemoteLoading] = useState(false);
  const [remoteError, setRemoteError] = useState(null);
  const [remoteTafsir, setRemoteTafsir] = useState([]);
  const [remoteHadith, setRemoteHadith] = useState([]);
  const [remoteQuery, setRemoteQuery] = useState('');
  const remoteRequestRef = useRef(0);
  const t = (key) => translate(settings.lang, key);
  const isRtl = settings.lang === 'ar';
  const Arrow = isRtl ? ArrowLeft : ArrowRight;

  useEffect(() => {
    if (!modal) {
      remoteRequestRef.current += 1;
      setQuery(routeQuery);
      setRemoteTafsir([]); setRemoteHadith([]); setRemoteError(null); setRemoteLoading(false); setRemoteQuery('');
    }
  }, [routeQuery, modal]);
  useEffect(() => { if (query.trim() && !quranData) loadQuran().catch(() => {}); }, [query, quranData, loadQuran]);

  const localEntries = useMemo(() => {
    const normalized = normalizeArabicCompact(query);
    if (!normalized) return [];
    const entries = [];
    if (quranData) {
      quranData.surahs.forEach((surah) => surah.ayahs.forEach((ayah) => {
        if (normalizeArabicCompact(ayah.text).includes(normalized) && entries.filter((entry) => entry.type === 'quran').length < 40) {
          entries.push({ type: 'quran', id: `${surah.number}:${ayah.numberInSurah}`, title: `${surahName(surah, settings.lang)} · ${surah.number}:${ayah.numberInSurah}`, text: ayah.text, route: `quran/${surah.number}/${ayah.numberInSurah}`, rtl: true });
        }
      }));
    }
    const collections = new Map();
    [...hadithSeed.collections, ...Object.values(hadithData)].forEach((collection) => collections.set(collection.id, collection));
    let hadithResultCount = 0;
    collections.forEach((collection) => (collection.hadiths || []).forEach((hadith) => {
      if (hadithResultCount >= 30) return;
      if (normalizeArabicCompact(`${hadith.text} ${hadith.hadithnumber} ${JSON.stringify(hadith.grades || [])}`).includes(normalized)) {
        entries.push({ type: 'hadith', id: `${collection.id}:${hadith.hadithnumber}`, title: `${collectionName(collection, settings.lang)} · ${t('hadithNumber')} ${hadith.hadithnumber}`, text: hadith.text, route: `hadith/${collection.id}/${hadith.hadithnumber}`, rtl: true, source: collectionName(collection, settings.lang) });
        hadithResultCount += 1;
      }
    }));
    multipliedItems.forEach((item) => {
      if (entries.filter((entry) => entry.type === 'adhkar').length < 25 && normalizeArabicCompact(`${item.text} ${item.translation} ${item.countAr} ${item.countEn} ${item.sourceAr} ${item.sourceEn} ${multipliedTitle(item, settings.lang)}`).includes(normalized)) entries.push({ type: 'adhkar', id: item.id, title: multipliedTitle(item, settings.lang), text: settings.lang === 'ar' ? `${item.text} — ${item.translation}` : `${item.translation} — ${item.text}`, route: 'adhkar/multiplied', rtl: settings.lang === 'ar', source: settings.lang === 'ar' ? item.sourceAr : item.sourceEn });
    });
    [...adhkarSeed.items, ...Object.values(adhkarData).flatMap((category) => category.items)].forEach((item) => {
      if (entries.filter((entry) => entry.type === 'adhkar').length < 25 && normalizeArabicCompact(`${item.text} ${item.source || ''}`).includes(normalized)) entries.push({ type: 'adhkar', id: item.id, title: item.categoryTitle || item.source || (settings.lang === 'ar' ? 'ذكر' : 'Dhikr'), text: item.text, route: item.official ? `adhkar/official/${item.categoryId}` : `adhkar/${item.categoryId === 'both' ? 'morning' : item.categoryId}`, rtl: true });
    });
    tafsirs.forEach((book) => {
      if (normalizeArabicCompact(`${book.ar} ${book.en} ${book.authorAr}`).includes(normalized)) entries.push({ type: 'tafsir', id: book.id, title: tafsirName(book, settings.lang), text: tafsirAuthor(book, settings.lang), route: `tafsir/1/1/${book.id}`, source: settings.lang === 'ar' ? 'مصدر تفسير' : 'Tafsir source' });
    });
    return entries;
  }, [query, quranData, hadithData, adhkarData, settings.lang]);

  const allLocal = localEntries;
  const allRemote = [...remoteTafsir, ...remoteHadith];
  const visible = allLocal.filter((entry) => type === 'all' || entry.type === type);
  const remoteVisible = allRemote.filter((entry) => type === 'all' || entry.type === type);

  const runRemoteSearch = async () => {
    if (!query.trim()) return;
    const requestId = ++remoteRequestRef.current;
    const searchQuery = query.trim();
    setRemoteLoading(true); setRemoteError(null); setRemoteTafsir([]); setRemoteHadith([]); setRemoteQuery(searchQuery);
    const tafsirRequest = fetch(`https://api.alquran.cloud/v1/search/${encodeURIComponent(searchQuery)}/all/ar.muyassar`)
      .then((response) => { if (!response.ok) throw new Error(`Tafsir HTTP ${response.status}`); return response.json(); })
      .then((payload) => (payload.data?.matches || []).slice(0, 25).map((match) => ({ type: 'tafsir', id: `api-${match.number}`, title: `${settings.lang === 'ar' ? 'التفسير الميسر' : 'Al-Muyassar Tafsir'} · ${match.surah.number}:${match.numberInSurah}`, text: match.text, route: `tafsir/${match.surah.number}/${match.numberInSurah}/ar.muyassar`, rtl: true, source: 'مجمع الملك فهد · AlQuran Cloud API' })));
    const hadithRequest = fetch(`https://hadithub.com/api/v1/search?q=${encodeURIComponent(searchQuery)}&lang=ar`)
      .then((response) => { if (!response.ok) throw new Error(`Hadith HTTP ${response.status}`); return response.json(); })
      .then((payload) => (payload.data || []).slice(0, 25).map((item) => {
        // Only the repository's explicitly dedicated dataset is shown inline.
        const allowed = item.source?.key === 'fawazahmed0';
        const reference = item.source?.ref || item.id;
        const [book, number] = String(reference).split(':');
        const localRoute = allowed && hadithSeed.collections.some((collection) => collection.id === book) ? `hadith/${book}/${number}` : null;
        return {
          type: 'hadith', id: `api-${item.id}`,
          title: `${item.source?.name || 'Hadith'} · ${reference}`,
          text: allowed ? item.text_ar : (settings.lang === 'ar' ? 'النص غير معاد نشره من هذا المصدر؛ المرجع فقط.' : 'Text is not redistributed from this source; reference only.'),
          route: localRoute,
          externalUrl: !localRoute ? (item.source?.url || item.url) : null,
          rtl: allowed, source: [item.source?.attribution, item.source?.license].filter(Boolean).join(' · ') || item.source?.name,
        };
      }));
    const results = await Promise.allSettled([tafsirRequest, hadithRequest]);
    const values = { tafsir: [], hadith: [] }; const errors = [];
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') values[index === 0 ? 'tafsir' : 'hadith'] = result.value;
      else errors.push(result.reason?.message || 'API error');
    });
    if (requestId !== remoteRequestRef.current) return;
    setRemoteTafsir(values.tafsir); setRemoteHadith(values.hadith);
    if (errors.length) setRemoteError(errors.join(' · '));
    setRemoteLoading(false);
  };

  const updateQuery = (value) => {
    remoteRequestRef.current += 1;
    setQuery(value);
    setRemoteTafsir([]);
    setRemoteHadith([]);
    setRemoteError(null);
    setRemoteLoading(false);
    setRemoteQuery('');
  };

  const openEntry = (entry) => {
    if (entry.externalUrl) window.open(entry.externalUrl, '_blank', 'noopener,noreferrer');
    else if (entry.route) { navigate(entry.route); onClose?.(); }
  };
  const submit = (event) => {
    event.preventDefault();
    if (!query.trim()) return;
    if (modal) navigate(`search/${encodeURIComponent(query.trim())}`);
    else runRemoteSearch();
  };
  const renderEntry = (entry) => <button type="button" className="global-result-card" key={`${entry.type}-${entry.id}`} disabled={!entry.route && !entry.externalUrl} onClick={() => openEntry(entry)}><span className={`global-result-icon result-${entry.type}`}>{React.createElement(typeMeta[entry.type]?.icon || Search, { size: 20 })}</span><span className="global-result-copy"><span className="global-result-meta"><Badge tone={entry.type === 'quran' ? 'gold' : 'sage'}>{typeMeta[entry.type]?.[settings.lang === 'ar' ? 'ar' : 'en']}</Badge>{entry.source && <small dir="auto">{entry.source}</small>}</span><strong dir="auto">{entry.title}</strong><p dir={entry.rtl ? 'rtl' : undefined} lang={entry.rtl ? 'ar' : undefined}>{entry.text}</p></span>{entry.externalUrl ? <ExternalLink size={16} /> : <Arrow size={16} />}</button>;

  const content = <div className={cx('search-experience', modal && 'search-experience-modal')}>
    <form className="global-search-form" onSubmit={submit}><Search size={21} /><input data-autofocus={modal ? 'true' : undefined} autoFocus={modal} value={query} onChange={(event) => updateQuery(event.target.value)} placeholder={t('search')} aria-label={t('globalSearch')} />{query && <button type="button" className="search-clear" onClick={() => updateQuery('')} aria-label={t('close')}><X size={17} /></button>}<button type="submit" className="button button-primary">{settings.lang === 'ar' ? 'ابحث' : 'Search'}<Arrow size={15} /></button></form>
    {!modal && <PageHeader eyebrow={settings.lang === 'ar' ? 'ابحث في المعرفة' : 'SEARCH KNOWLEDGE'} title={t('globalSearch')} description={settings.lang === 'ar' ? 'نتائج فورية محلية، مع خيار جلب التفاسير والحديث من APIs.' : 'Instant local results, with optional API results for tafsir and hadith.'} />}
    <div className="search-type-tabs"><button type="button" className={cx(type === 'all' && 'active')} onClick={() => setType('all')}>{t('all')}<span>{allLocal.length + allRemote.length}</span></button>{Object.entries(typeMeta).map(([id, meta]) => <button type="button" key={id} className={cx(type === id && 'active')} onClick={() => setType(id)}><meta.icon size={15} />{meta[settings.lang === 'ar' ? 'ar' : 'en']}<span>{allLocal.filter((entry) => entry.type === id).length + allRemote.filter((entry) => entry.type === id).length}</span></button>)}</div>
    {!query.trim() ? <div className="search-suggestions"><span>{settings.lang === 'ar' ? 'جرّب البحث عن' : 'Try searching for'}</span>{[{ ar: 'الرحمة', en: 'Mercy' }, { ar: 'الصلاة', en: 'Prayer' }, { ar: 'التوحيد', en: 'Tawhid' }, { ar: 'الصبر', en: 'Patience' }, { ar: 'النوم', en: 'Sleep' }].map((suggestion) => <button type="button" key={suggestion.ar} dir={settings.lang === 'ar' ? 'rtl' : 'ltr'} lang={settings.lang === 'ar' ? 'ar' : 'en'} onClick={() => updateQuery(suggestion.ar)}>{settings.lang === 'ar' ? suggestion.ar : suggestion.en}</button>)}<p><ShieldCheck size={16} />{settings.lang === 'ar' ? 'البحث العربي يتجاهل التشكيل ويتعامل مع صور الكلمات الشائعة.' : 'Arabic search ignores diacritics and handles common spelling variants.'}</p></div> : <>
      <div className="search-results-toolbar"><span>{settings.lang === 'ar' ? 'النتائج المحلية' : 'Local results'} <strong>{visible.length}</strong></span><button type="button" className="button button-secondary button-small" onClick={runRemoteSearch} disabled={remoteLoading}>{remoteLoading ? <LoaderCircle className="spin" size={15} /> : <Globe2 size={15} />}{settings.lang === 'ar' ? 'جلب نتائج APIs' : 'Fetch API results'}</button></div>
      {quranError && <div className="search-remote-error"><ShieldCheck size={15} />{settings.lang === 'ar' ? 'تعذر تحميل النص المحلي للقرآن؛ يمكن إعادة المحاولة.' : 'The local Qur’an text could not be loaded; try again.'}</div>}
      {remoteError && <div className="search-remote-error"><ShieldCheck size={15} />{settings.lang === 'ar' ? 'بعض المصادر الخارجية غير متاحة: ' : 'Some external sources are unavailable: '}{remoteError}</div>}
      {remoteQuery && <div className="remote-results-heading"><Globe2 size={16} />{settings.lang === 'ar' ? `نتائج APIs عن «${remoteQuery}»` : `API results for “${remoteQuery}”`}<span>{remoteVisible.length}</span></div>}
      <div className="global-results-list">{visible.map(renderEntry)}{remoteVisible.map(renderEntry)}{!visible.length && !remoteVisible.length && !remoteLoading && <EmptyState icon={Search} title={t('noResults')} description={quranError ? t('error') : quranData ? t('noResultsText') : t('loading')} />}</div>
      {remoteLoading && <div className="search-loading"><LoaderCircle className="spin" size={19} />{settings.lang === 'ar' ? 'جارٍ جلب نتائج التفاسير والحديث…' : 'Fetching tafsir and hadith results…'}</div>}
      <div className="search-source-note"><ShieldCheck size={15} /><span>{settings.lang === 'ar' ? 'نعرض النص داخليًا من dataset fawazahmed0 المرخّص فقط؛ نتائج HaditHub الأخرى تبقى مرجعًا ورابطًا دون إعادة نشر نصها.' : 'Inline text is limited to the licensed fawazahmed0 dataset; other HaditHub results remain references and links without republishing their text.'}</span></div>
    </>}
  </div>;

  return modal ? content : <div className="search-page page-enter">{content}</div>;
}
