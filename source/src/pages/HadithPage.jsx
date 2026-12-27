import React, { useEffect, useMemo, useState } from 'react';
import {
  MessageSquareText, Search, BookOpen, Bookmark, Copy, Share2, ExternalLink,
  Download, LoaderCircle, ChevronLeft, ChevronRight, ShieldCheck, LibraryBig,
  Filter, ArrowLeft, ArrowRight, RefreshCw, CheckCircle2,
} from 'lucide-react';
import { useApp } from '../lib/store';
import { cx, normalizeArabicCompact, copyText, shareText, translate } from '../lib/utils';
import hadithSeed from '../data/hadith-seed.json';
import { collectionAuthor, collectionName } from '../lib/bilingual';
import { Badge, EmptyState, ErrorState, IconButton, PageHeader } from '../components/Ui';

export default function HadithPage() {
  const { route, navigate, settings, hadithData, loadHadith, toggleBookmark, isBookmarked, notify } = useApp();
  const [query, setQuery] = useState('');
  const [chapter, setChapter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const [visibleCount, setVisibleCount] = useState(60);
  const t = (key) => translate(settings.lang, key);
  const isRtl = settings.lang === 'ar';
  const Arrow = isRtl ? ArrowLeft : ArrowRight;
  const Chevron = isRtl ? ChevronLeft : ChevronRight;
  const routeParts = route.split('/');
  const requestedCollection = hadithSeed.collections.find((item) => item.id === routeParts[1]);
  const collectionId = requestedCollection?.id || 'nawawi';
  const seedCollection = hadithSeed.collections.find((item) => item.id === collectionId) || hadithSeed.collections[0];
  const collection = hadithData[collectionId] || seedCollection;
  const routeHadith = Number(routeParts[2]);
  const selectedHadith = collection.hadiths.find((item) => item.hadithnumber === routeHadith) || collection.hadiths[0] || null;
  const dailyCollection = hadithSeed.collections.find((item) => item.id === 'nawawi');
  const dailyHadith = dailyCollection.hadiths[new Date().getDate() % dailyCollection.hadiths.length];

  const chapters = useMemo(() => {
    const map = new Map();
    collection.hadiths.forEach((hadith) => {
      const book = hadith.reference?.book ?? 0;
      if (!map.has(book)) map.set(book, { book, count: 0, first: hadith.hadithnumber, last: hadith.hadithnumber });
      const item = map.get(book); item.count += 1; item.last = hadith.hadithnumber;
    });
    return [...map.values()];
  }, [collection]);

  const filteredHadiths = useMemo(() => {
    const normalized = normalizeArabicCompact(query);
    return collection.hadiths.filter((hadith) => {
      if (chapter !== 'all' && String(hadith.reference?.book ?? 0) !== String(chapter)) return false;
      if (!normalized) return true;
      return normalizeArabicCompact(`${hadith.text} ${hadith.hadithnumber} ${hadith.arabicnumber || ''} ${JSON.stringify(hadith.grades || [])}`).includes(normalized);
    });
  }, [collection, query, chapter]);

  useEffect(() => { setQuery(''); setChapter('all'); setError(null); setExpanded(false); }, [collectionId]);
  useEffect(() => { setVisibleCount(60); }, [collectionId, query, chapter]);

  const selectCollection = (id) => {
    const next = hadithSeed.collections.find((item) => item.id === id);
    navigate(`hadith/${id}/${next?.hadiths?.[0]?.hadithnumber || 1}`);
  };
  const selectHadith = (hadith) => { navigate(`hadith/${collectionId}/${hadith.hadithnumber}`); setExpanded(false); };
  const loadFull = async () => {
    setLoading(true); setError(null);
    try { await loadHadith(seedCollection); }
    catch (err) { setError(err); notify(t('apiError'), 'error'); }
    finally { setLoading(false); }
  };
  const openSource = () => window.open(seedCollection.sourceUrl, '_blank', 'noopener,noreferrer');
  const copyHadith = async () => {
    if (!selectedHadith) return;
    const ok = await copyText(`${selectedHadith.text}\n— ${collectionName(collection, settings.lang)} ${selectedHadith.hadithnumber}`);
    notify(ok ? t('copied') : t('error'), ok ? 'success' : 'error');
  };
  const shareHadith = async () => {
    if (!selectedHadith) return;
    const result = await shareText(collectionName(collection, settings.lang), selectedHadith.text, `${window.location.origin}/#/hadith/${collectionId}/${selectedHadith.hadithnumber}`);
    if (result === 'copied') notify(t('copied'));
  };
  const hadithKey = selectedHadith ? `${collectionId}:${selectedHadith.hadithnumber}` : '';

  return (
    <div className="hadith-page page-enter">
      <PageHeader eyebrow={settings.lang === 'ar' ? 'السنة النبوية · مصادر موثوقة' : 'SUNNAH · VERIFIED SOURCES'} title={t('hadith')} description={settings.lang === 'ar' ? 'نصوص عربية ومراجع وأحكام كما وردت في مصادرها، دون اجتهاد آلي.' : 'Arabic texts, references, and grades exactly as provided by their sources.'} actions={<Badge tone="sage"><ShieldCheck size={14} />{settings.lang === 'ar' ? 'بدون توليد حديث' : 'No generated hadith'}</Badge>} />

      <section className="hadith-daily-banner content-card"><div className="hadith-daily-icon"><MessageSquareText size={24} /></div><div className="hadith-daily-copy"><span className="eyebrow">{t('dailyHadith')}</span><p dir="rtl" lang="ar">{dailyHadith.text}</p><div><Badge tone="gold">{collectionName(dailyCollection, settings.lang)}</Badge><span>{t('hadithNumber')} {dailyHadith.hadithnumber}</span></div></div><button type="button" className="button button-secondary" onClick={() => navigate(`hadith/nawawi/${dailyHadith.hadithnumber}`)}>{t('read')}<Arrow size={15} /></button></section>

      <div className="hadith-collection-heading"><div><h2>{t('allCollections')}</h2><span>{hadithSeed.collections.length} {settings.lang === 'ar' ? 'مجموعات' : 'collections'}</span></div><span className="muted">{settings.lang === 'ar' ? 'اختر مجموعة للبدء' : 'Choose a collection to begin'}</span></div>
      <div className="hadith-collection-grid">{hadithSeed.collections.map((item) => { const active = item.id === collectionId; const loaded = hadithData[item.id]; return <button type="button" key={item.id} className={cx('hadith-collection-card', active && 'active')} onClick={() => selectCollection(item.id)}><div className="collection-card-top"><span className="collection-icon"><BookOpen size={20} /></span><Badge tone={item.apiUrl ? (loaded ? 'sage' : 'gold') : 'neutral'}>{item.apiUrl ? (loaded ? t('fullCollection') : t('localCollection')) : (settings.lang === 'ar' ? 'خارجي' : 'External')}</Badge></div><h3>{collectionName(item, settings.lang)}</h3><p>{collectionAuthor(item, settings.lang)}</p><div className="collection-card-footer"><span>{item.hadiths.length ? `${item.hadiths.length} ${settings.lang === 'ar' ? 'نصًا محليًا' : 'local texts'}` : t('externalLink')}</span><Chevron size={15} /></div></button>; })}</div>

      <div className="hadith-workspace">
        <aside className="hadith-list-panel content-card">
          <div className="hadith-list-search"><Search size={17} /><input aria-label={t('searchHadith')} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('searchHadith')} />{query && <IconButton label={t('close')} onClick={() => setQuery('')}><RefreshCw size={15} /></IconButton>}</div>
          <div className="hadith-list-title"><div><h2>{collectionName(collection, settings.lang)}</h2><p>{collectionAuthor(collection, settings.lang)}</p></div><Badge tone="sage">{filteredHadiths.length}</Badge></div>
          <div className="chapter-filter"><Filter size={14} /><select value={chapter} aria-label={settings.lang === 'ar' ? 'تصفية حسب الباب' : 'Filter by chapter'} onChange={(event) => setChapter(event.target.value)}><option value="all">{t('all')} · {t('chapter')}</option>{chapters.map((item) => <option key={item.book} value={item.book}>{t('chapter')} {item.book} · {item.count}</option>)}</select></div>
          <div className="hadith-list">{filteredHadiths.slice(0, visibleCount).map((hadith) => <button type="button" key={`${hadith.hadithnumber}-${hadith.arabicnumber || ''}`} className={cx('hadith-list-item', selectedHadith?.hadithnumber === hadith.hadithnumber && 'active')} onClick={() => selectHadith(hadith)}><span className="hadith-list-number">{hadith.hadithnumber}</span><span><strong>{t('hadithNumber')} {hadith.hadithnumber}{hadith.arabicnumber ? ` · ${hadith.arabicnumber}` : ''}</strong><small dir="rtl" lang="ar">{hadith.text.slice(0, 85)}…</small></span><Chevron size={15} /></button>)}{!filteredHadiths.length && <EmptyState icon={Search} title={t('noResults')} description={t('noResultsText')} />}</div>
          {visibleCount < filteredHadiths.length && <button type="button" className="button button-secondary full-width hadith-load-more" onClick={() => setVisibleCount((count) => count + 60)}>{settings.lang === 'ar' ? `عرض المزيد (${filteredHadiths.length - visibleCount})` : `Show more (${filteredHadiths.length - visibleCount})`}</button>}
          <div className="hadith-list-footer">{seedCollection.apiUrl && !hadithData[collectionId] ? <button type="button" className="button button-secondary full-width" onClick={loadFull} disabled={loading}>{loading ? <LoaderCircle className="spin" size={16} /> : <Download size={16} />}{t('loadFullCollection')}</button> : <span><CheckCircle2 size={14} />{hadithData[collectionId] ? t('fullCollection') : t('localCollection')}</span>}<a href={seedCollection.sourceUrl} target="_blank" rel="noreferrer">{t('source')}<ExternalLink size={13} /></a></div>
          {error && <ErrorState message={t('error')} onRetry={loadFull} />}
        </aside>

        <section className="hadith-reader content-card">
          {selectedHadith ? <>
            <div className="hadith-reader-top"><div><Badge tone="gold">{collectionName(collection, settings.lang)}</Badge><span className="reference">{t('hadithNumber')} {selectedHadith.hadithnumber}</span></div><div className="hadith-reader-actions"><IconButton label={t('save')} className={isBookmarked('hadith', hadithKey) ? 'is-saved' : ''} onClick={() => toggleBookmark('hadith', hadithKey)}><Bookmark size={18} fill={isBookmarked('hadith', hadithKey) ? 'currentColor' : 'none'} /></IconButton><IconButton label={t('copy')} onClick={copyHadith}><Copy size={18} /></IconButton><IconButton label={t('share')} onClick={shareHadith}><Share2 size={18} /></IconButton></div></div>
            <div className="hadith-meta-grid"><div><span>{t('collection')}</span><strong>{collectionName(collection, settings.lang)}</strong></div><div><span>{t('reference')}</span><strong>{selectedHadith.reference ? `${t('chapter')} ${selectedHadith.reference.book} · ${t('hadithNumber')} ${selectedHadith.reference.hadith}` : '—'}</strong></div>{selectedHadith.narrator && <div><span>{t('narrator')}</span><strong dir="auto">{selectedHadith.narrator}</strong></div>}</div>
            <blockquote className="hadith-arabic" dir="rtl" lang="ar">{selectedHadith.text}</blockquote>
            <div className="hadith-grades"><h3>{t('grades')}</h3>{selectedHadith.grades?.length ? <div className="grade-list">{selectedHadith.grades.map((grade, index) => <span key={`${grade.name}-${index}`}><strong>{grade.name}</strong><Badge tone={/daif|weak/i.test(grade.grade) ? 'clay' : 'sage'}>{grade.grade}</Badge></span>)}</div> : <p className="muted">{settings.lang === 'ar' ? 'لا يوجد حكم مذكور في هذا المدخل بالمصدر؛ لم نضف حكمًا من عندنا.' : 'No grade is attached to this entry in the source; none has been added.'}</p>}</div>
            <div className="hadith-reader-footer"><span><ShieldCheck size={15} />{settings.lang === 'ar' ? 'النص والمرجع والأحكام منقولة كما هي من المصدر' : 'Text, reference, and grades preserved from the source'}</span><a href={seedCollection.sourceUrl} target="_blank" rel="noreferrer">{t('onlineReading')}<ExternalLink size={14} /></a></div>
          </> : <EmptyState icon={MessageSquareText} title={settings.lang === 'ar' ? 'لا توجد نصوص محلية في هذه المجموعة' : 'No local texts in this collection'} description={t('noApi')} action={seedCollection.sourceUrl ? <button type="button" className="button button-primary" onClick={openSource}>{t('onlineReading')}<ExternalLink size={15} /></button> : null} />}
        </section>
      </div>
      <div className="content-method-note"><ShieldCheck size={18} /><p><strong>{t('methodology')}:</strong> {settings.lang === 'ar' ? 'لا نستنتج الراوي أو الحكم. تظهر أسماء المقيّمين ودرجاتهم فقط عندما تتضمنها بيانات المصدر.' : 'We do not infer narrators or grades. Grader names and ratings appear only when supplied by the source.'}</p></div>
    </div>
  );
}
