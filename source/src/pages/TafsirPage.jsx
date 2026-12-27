import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen, Search, ChevronLeft, ChevronRight, ExternalLink, RefreshCw,
  Copy, Bookmark, GitCompareArrows, ShieldCheck, LoaderCircle, ArrowLeft,
  ArrowRight, X, LibraryBig,
} from 'lucide-react';
import { useApp } from '../lib/store';
import { cx, normalizeArabicCompact, copyText, translate } from '../lib/utils';
import quranMeta from '../data/quran-meta.json';
import { tafsirs } from '../data/library';
import { surahName, tafsirAuthor, tafsirName } from '../lib/bilingual';
import { AyahContent } from '../components/Ayah';
import { Badge, ErrorState, IconButton, PageHeader } from '../components/Ui';

const apiTafsirs = tafsirs.filter((item) => item.api);

export default function TafsirPage() {
  const { route, navigate, settings, lastRead, quranData, loadQuran, toggleBookmark, isBookmarked, notify } = useApp();
  const [data, setData] = useState(quranData);
  const routeTafsirId = tafsirs.some((item) => item.id === route.split('/')[3]) ? route.split('/')[3] : null;
  const [tafsirId, setTafsirId] = useState(routeTafsirId || apiTafsirs[0].id);
  const [tafsirData, setTafsirData] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [compare, setCompare] = useState(false);
  const [compareData, setCompareData] = useState({});
  const [compareErrors, setCompareErrors] = useState({});
  const [compareLoading, setCompareLoading] = useState(false);
  const [search, setSearch] = useState('');
  // Keep fetched tafsir only for this session. We do not persist copyrighted
  // editions in localStorage; the source API remains the attribution point.
  const cacheRef = useRef({});
  const t = (key) => translate(settings.lang, key);
  const isRtl = settings.lang === 'ar';
  const Arrow = isRtl ? ArrowLeft : ArrowRight;
  const Chevron = isRtl ? ChevronLeft : ChevronRight;
  const routeParts = route.split('/');
  const surahNumber = Math.min(114, Math.max(1, Number(routeParts[1]) || lastRead.surah || 1));
  const surah = quranMeta.surahs[surahNumber - 1];
  const ayahNumber = Math.min(surah.numberOfAyahs, Math.max(1, Number(routeParts[2]) || (surahNumber === lastRead.surah ? lastRead.ayah : 1) || 1));
  const selectedTafsir = tafsirs.find((item) => item.id === tafsirId) || tafsirs[0];

  useEffect(() => {
    if (routeTafsirId) setTafsirId(routeTafsirId);
  }, [routeTafsirId]);

  useEffect(() => {
    let alive = true;
    if (quranData) setData(quranData);
    else loadQuran().then((value) => { if (alive) setData(value); }).catch(() => {});
    return () => { alive = false; };
  }, [quranData, loadQuran]);

  const verse = data?.surahs?.[surahNumber - 1]?.ayahs?.[ayahNumber - 1];
  const currentDataKey = `${tafsirId}:${surahNumber}`;
  const currentBookData = tafsirData[currentDataKey];
  const currentTafsirAyah = currentBookData?.ayahs?.find((item) => item.numberInSurah === ayahNumber);

  const fetchTafsir = useCallback(async (id, surah, force = false) => {
    const book = tafsirs.find((item) => item.id === id);
    if (!book?.api) return null;
    const key = `${id}:${surah}`;
    if (!force && cacheRef.current[key]) return cacheRef.current[key];
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 25000);
    try {
      const response = await fetch(`https://api.alquran.cloud/v1/surah/${surah}/${id}`, { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      if (payload.code !== 200 || !payload.data?.ayahs) throw new Error('Invalid tafsir response');
      const value = { ...payload.data, sourceId: id, fetchedAt: Date.now() };
      cacheRef.current = { ...cacheRef.current, [key]: value };
      const entries = Object.entries(cacheRef.current).slice(-12);
      cacheRef.current = Object.fromEntries(entries);
      return value;
    } finally {
      window.clearTimeout(timeout);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    setError(null);
    if (!selectedTafsir.api) { setLoading(false); return undefined; }
    setLoading(true);
    fetchTafsir(selectedTafsir.id, surahNumber)
      .then((value) => { if (alive && value) setTafsirData((current) => ({ ...current, [`${selectedTafsir.id}:${surahNumber}`]: value })); })
      .catch((err) => {
        if (!alive) return;
        const cached = cacheRef.current[`${selectedTafsir.id}:${surahNumber}`];
        if (cached) setTafsirData((current) => ({ ...current, [`${selectedTafsir.id}:${surahNumber}`]: cached }));
        else setError(err);
      })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [selectedTafsir, surahNumber, fetchTafsir]);

  useEffect(() => {
    if (!compare) return undefined;
    let alive = true;
    setCompareLoading(true);
    setCompareErrors({});
    Promise.allSettled(apiTafsirs.map((book) => fetchTafsir(book.id, surahNumber)))
      .then((results) => {
        if (!alive) return;
        const values = {};
        const errors = {};
        results.forEach((result, index) => {
          const id = apiTafsirs[index].id;
          if (result.status === 'fulfilled' && result.value) values[id] = result.value;
          else errors[id] = result.reason?.message || 'API error';
        });
        setCompareData(values);
        setCompareErrors(errors);
      })
      .finally(() => { if (alive) setCompareLoading(false); });
    return () => { alive = false; };
  }, [compare, surahNumber, fetchTafsir]);

  const searchResults = useMemo(() => {
    if (!search.trim() || !currentBookData?.ayahs) return [];
    const query = normalizeArabicCompact(search);
    return currentBookData.ayahs.filter((item) => normalizeArabicCompact(item.text).includes(query)).slice(0, 40);
  }, [search, currentBookData]);

  const selectSurah = (value) => navigate(`tafsir/${value}/1`);
  const selectAyah = (value) => navigate(`tafsir/${surahNumber}/${value}`);
  const changeBook = (id) => { setTafsirId(id); setSearch(''); setError(null); if (routeTafsirId) navigate(`tafsir/${surahNumber}/${ayahNumber}/${id}`); };
  const retry = () => { setError(null); fetchTafsir(tafsirId, surahNumber, true).then((value) => { if (value) setTafsirData((current) => ({ ...current, [`${tafsirId}:${surahNumber}`]: value })); }).catch(setError); };
  const retryCompare = async (id) => {
    setCompareErrors((current) => ({ ...current, [id]: null }));
    try {
      const value = await fetchTafsir(id, surahNumber, true);
      if (value) setCompareData((current) => ({ ...current, [id]: value }));
    } catch (err) {
      setCompareErrors((current) => ({ ...current, [id]: err.message || 'API error' }));
    }
  };
  const externalSource = selectedTafsir.quranComId
    ? `https://quran.com/${surahNumber}/${ayahNumber}/tafsirs/${selectedTafsir.quranComId}`
    : selectedTafsir.source;
  const copyTafsir = async () => {
    if (!currentTafsirAyah) return;
    const ok = await copyText(`${currentTafsirAyah.text}\n— ${tafsirName(selectedTafsir, settings.lang)}، ${surahNumber}:${ayahNumber}`);
    notify(ok ? t('copied') : t('error'), ok ? 'success' : 'error');
  };
  const bookmarkTafsir = () => toggleBookmark('tafsir', `${tafsirId}:${surahNumber}:${ayahNumber}`);

  return (
    <div className="tafsir-page page-enter">
      <PageHeader eyebrow={settings.lang === 'ar' ? 'مكتبة التفاسير الكلاسيكية' : 'CLASSICAL TAFSIR LIBRARY'} title={t('tafsir')} description={settings.lang === 'ar' ? 'اقرأ الآية، قارن الشروحات، وانتقل مباشرة بين المفسرين.' : 'Read the ayah, compare explanations, and move between commentators.'} actions={<button type="button" className={cx('button button-secondary compare-button', compare && 'active')} onClick={() => setCompare((value) => !value)}><GitCompareArrows size={17} />{settings.lang === 'ar' ? 'مقارنة التفاسير' : 'Compare tafsirs'}</button>} />

      <div className="tafsir-navigation content-card">
        <label><span>{t('surah')}</span><select value={surahNumber} onChange={(event) => selectSurah(event.target.value)}>{quranMeta.surahs.map((item) => <option key={item.number} value={item.number}>{item.number} · {surahName(item, settings.lang)}</option>)}</select></label>
        <label><span>{t('ayah')}</span><select value={ayahNumber} onChange={(event) => selectAyah(event.target.value)}>{Array.from({ length: surah.numberOfAyahs }, (_, index) => index + 1).map((number) => <option key={number} value={number}>{number}</option>)}</select></label>
        <div className="tafsir-nav-buttons"><IconButton label={t('previous')} disabled={ayahNumber <= 1} onClick={() => selectAyah(ayahNumber - 1)}><Chevron size={18} /></IconButton><span>{surahNumber}:{ayahNumber}</span><IconButton label={t('next')} disabled={ayahNumber >= surah.numberOfAyahs} onClick={() => selectAyah(ayahNumber + 1)}><Chevron size={18} /></IconButton></div>
      </div>

      <div className="tafsir-book-strip" role="tablist" aria-label={t('tafsir')}>
        {tafsirs.map((book) => <button type="button" role="tab" aria-selected={tafsirId === book.id} className={cx('tafsir-book-tab', tafsirId === book.id && 'active')} key={book.id} onClick={() => changeBook(book.id)}><span className="tafsir-book-icon"><BookOpen size={19} /></span><span><strong>{tafsirName(book, settings.lang)}</strong><small>{tafsirAuthor(book, settings.lang)}</small></span><Badge tone={book.api ? 'sage' : 'gold'}>{book.api ? 'API' : (settings.lang === 'ar' ? 'خارجي' : 'External')}</Badge></button>)}
      </div>

      <div className="tafsir-workspace">
        <section className="tafsir-reader content-card">
          <div className="tafsir-verse-heading"><div><Badge tone="gold">{surahName(surah, settings.lang)}</Badge><span className="reference">{surahNumber}:{ayahNumber}</span></div><div><IconButton label={t('save')} className={isBookmarked('tafsir', `${tafsirId}:${surahNumber}:${ayahNumber}`) ? 'is-saved' : ''} onClick={bookmarkTafsir}><Bookmark size={17} fill={isBookmarked('tafsir', `${tafsirId}:${surahNumber}:${ayahNumber}`) ? 'currentColor' : 'none'} /></IconButton><IconButton label={t('copy')} onClick={copyTafsir} disabled={!currentTafsirAyah}><Copy size={17} /></IconButton></div></div>
          <div className="tafsir-quran-verse" dir="rtl" lang="ar">{verse ? <AyahContent surah={surahNumber} ayah={ayahNumber} text={verse.text} /> : <LoaderCircle className="spin" size={22} />}</div>
          <div className="tafsir-book-heading"><div><h2>{tafsirName(selectedTafsir, settings.lang)}</h2><p>{tafsirAuthor(selectedTafsir, settings.lang)}</p></div><Badge tone={selectedTafsir.api ? 'sage' : 'gold'}>{selectedTafsir.api ? 'AlQuran Cloud API' : (settings.lang === 'ar' ? 'مصدر خارجي' : 'External source')}</Badge></div>
          {selectedTafsir.api ? <>
            {loading && <div className="tafsir-loading"><LoaderCircle className="spin" size={23} />{t('loading')}</div>}
            {error && <ErrorState message={t('error')} onRetry={retry} />}
            {currentTafsirAyah && <div className="tafsir-text" dir="rtl" lang="ar">{currentTafsirAyah.text}</div>}
            {!loading && !error && !currentTafsirAyah && <div className="inline-empty"><BookOpen size={22} /><p>{settings.lang === 'ar' ? 'لا يوجد نص للآية في هذه النسخة.' : 'No text for this ayah in this edition.'}</p></div>}
            <div className="tafsir-source-footer"><span>{t('source')}: AlQuran Cloud · {tafsirName(selectedTafsir, settings.lang)}</span><a href={`https://api.alquran.cloud/v1/surah/${surahNumber}/${selectedTafsir.id}`} target="_blank" rel="noreferrer">{t('source')}<ExternalLink size={13} /></a></div>
          </> : <div className="external-tafsir-note"><ShieldCheck size={25} /><h3>{t('noApi')}</h3><p>{settings.lang === 'ar' ? 'النص الكامل لهذه الطبعة غير مضمّن محليًا. يمكنك فتح الآية في قارئ Quran.com الخارجي ومراجعة حقوق النسخة.' : 'The full text of this edition is not bundled locally. Open this ayah in the external Quran.com reader and review the edition’s terms.'}</p><a className="button button-primary" href={externalSource} target="_blank" rel="noreferrer">{t('onlineReading')}<ExternalLink size={16} /></a></div>}
        </section>

        <aside className="tafsir-side-panel">
          <div className="tafsir-search content-card"><Search size={17} /><input aria-label={settings.lang === 'ar' ? 'ابحث داخل التفسير' : 'Search this tafsir'} value={search} onChange={(event) => setSearch(event.target.value)} placeholder={settings.lang === 'ar' ? `ابحث داخل ${tafsirName(selectedTafsir, 'ar')} لهذه السورة…` : `Search ${selectedTafsir.en} in this surah…`} />{search && <IconButton label={t('close')} onClick={() => setSearch('')}><X size={15} /></IconButton>}</div>
          {search && <div className="tafsir-search-results content-card"><div className="reader-results-heading"><strong>{t('results')}</strong><span>{searchResults.length}</span></div>{searchResults.map((item) => <button type="button" key={item.numberInSurah} onClick={() => selectAyah(item.numberInSurah)}><span>{surahNumber}:{item.numberInSurah}</span><p dir="rtl" lang="ar">{item.text}</p></button>)}{!searchResults.length && <p className="muted">{t('noResultsText')}</p>}</div>}
          <div className="tafsir-method-note"><ShieldCheck size={19} /><div><strong>{t('methodology')}</strong><p>{t('methodologyText')}</p></div></div>
        </aside>
      </div>

      {compare && <section className="compare-section"><div className="section-title-row"><div><h2>{settings.lang === 'ar' ? 'مقارنة شروحات الآية' : 'Compare this ayah'}</h2><p>{surahNumber}:{ayahNumber} · {surahName(surah, settings.lang)}</p></div><Badge tone="sage">{Object.keys(compareData).length} / {apiTafsirs.length}</Badge></div>{compareLoading && <div className="tafsir-loading"><LoaderCircle className="spin" size={22} />{t('loading')}</div>}<div className="compare-grid">{apiTafsirs.map((book) => { const item = compareData[book.id]; const ayah = item?.ayahs?.find((row) => row.numberInSurah === ayahNumber); return <article className="compare-card content-card" key={book.id}><div className="compare-card-title"><h3>{tafsirName(book, settings.lang)}</h3><Badge tone="sage">API</Badge></div><p className="compare-author">{tafsirAuthor(book, settings.lang)}</p>{compareErrors[book.id] ? <div className="compare-error"><p className="muted">{settings.lang === 'ar' ? 'تعذر جلب هذا التفسير من المصدر.' : 'This tafsir could not be fetched from the source.'}</p><button type="button" className="text-button" onClick={() => retryCompare(book.id)}>{t('retry')}</button></div> : ayah ? <p className="compare-text" dir="rtl" lang="ar">{ayah.text}</p> : <p className="muted">{compareLoading ? t('loading') : t('noResultsText')}</p>}<button type="button" className="text-button" onClick={() => { changeBook(book.id); setCompare(false); }}>{t('open')}<Arrow size={14} /></button></article>; })}</div></section>}
    </div>
  );
}
