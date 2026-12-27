import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen, Search, Plus, Minus, Bookmark, Copy, Share2, Play, Pause,
  SkipBack, SkipForward, Repeat, Repeat1, X, ChevronLeft,
  ChevronRight, List, Map, BookMarked, Headphones, ExternalLink,
  LoaderCircle, Volume2, ArrowLeft, ArrowRight, Settings2, Check,
} from 'lucide-react';
import { useApp } from '../lib/store';
import { useRecitationPlayer } from '../lib/useRecitationPlayer';
import {
  appRouteUrl, cx, normalizeArabicCompact, ayahDisplayParts, copyText, shareText, translate,
} from '../lib/utils';
import quranMeta from '../data/quran-meta.json';
import { reciters } from '../data/library';
import { surahName } from '../lib/bilingual';
import ReadingStreak from '../components/ReadingStreak';
import { AyahContent, Bismillah } from '../components/Ayah';
import { AyahNumber, Badge, ErrorState, IconButton, Logo, PageHeader } from '../components/Ui';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const formatAudioTime = (value) => {
  const seconds = Math.max(0, Math.floor(Number(value) || 0));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

function withSurah(surah, ayah) {
  return { ...ayah, surahNumber: surah.number, surahName: surah.name, surahNameEn: surah.englishName };
}

export default function QuranPage() {
  const {
    route, navigate, settings, setSettings, lastRead, updateLastRead, markQuranReading,
    quranData, loadQuran, toggleBookmark, isBookmarked, notify,
  } = useApp();
  const t = (key) => translate(settings.lang, key);
  const isRtl = settings.lang === 'ar';
  const Arrow = isRtl ? ArrowLeft : ArrowRight;
  const Chevron = isRtl ? ChevronLeft : ChevronRight;
  const parts = route.split('/');
  const mode = parts[1] === 'page' ? 'page' : parts[1] === 'juz' ? 'juz' : 'surah';
  const routeSurah = Number(parts[1]);
  const selectedSurah = mode === 'surah' && routeSurah >= 1 && routeSurah <= 114 ? routeSurah : (lastRead.surah || 1);
  const selectedAyah = mode === 'surah' && Number(parts[2]) > 0 ? Number(parts[2]) : 1;
  const pageNumber = mode === 'page' ? clamp(Number(parts[2]) || 1, 1, 604) : (lastRead.page || 1);
  const juzNumber = mode === 'juz' ? clamp(Number(parts[2]) || 1, 1, 30) : 1;

  const [data, setData] = useState(quranData);
  const [loadError, setLoadError] = useState(null);
  const [surahQuery, setSurahQuery] = useState('');
  const [readerQuery, setReaderQuery] = useState('');
  const [listOpen, setListOpen] = useState(false);
  const [activeAyah, setActiveAyah] = useState(null);
  const lastReadKey = useRef('');

  useEffect(() => {
    // Opening any Qur’an reader mode counts as one reading day.
    markQuranReading();
  }, [markQuranReading, route]);

  useEffect(() => {
    let alive = true;
    if (quranData) { setData(quranData); return undefined; }
    loadQuran().then((value) => { if (alive) setData(value); }).catch((error) => { if (alive) setLoadError(error); });
    return () => { alive = false; };
  }, [quranData, loadQuran]);

  const currentSurah = data?.surahs?.[selectedSurah - 1];
  const currentAyahs = useMemo(() => {
    if (!data) return [];
    if (mode === 'surah') return (data.surahs[selectedSurah - 1]?.ayahs || []).map((ayah) => withSurah(data.surahs[selectedSurah - 1], ayah));
    if (mode === 'page') return data.surahs.flatMap((surah) => surah.ayahs.filter((ayah) => ayah.page === pageNumber).map((ayah) => withSurah(surah, ayah)));
    return data.surahs.flatMap((surah) => surah.ayahs.filter((ayah) => ayah.juz === juzNumber).map((ayah) => withSurah(surah, ayah)));
  }, [data, mode, selectedSurah, pageNumber, juzNumber]);

  const groups = useMemo(() => {
    const result = [];
    currentAyahs.forEach((ayah) => {
      let group = result.find((item) => item.surahNumber === ayah.surahNumber);
      if (!group) {
        const surah = data.surahs[ayah.surahNumber - 1];
        group = { surahNumber: ayah.surahNumber, surah, ayahs: [] };
        result.push(group);
      }
      group.ayahs.push(ayah);
    });
    return result;
  }, [currentAyahs, data]);

  const searchResults = useMemo(() => {
    if (!data || !readerQuery.trim()) return [];
    const query = normalizeArabicCompact(readerQuery);
    if (!query) return [];
    const results = [];
    for (const surah of data.surahs) {
      for (const ayah of surah.ayahs) {
        if (normalizeArabicCompact(ayah.text).includes(query)) {
          results.push(withSurah(surah, ayah));
          if (results.length >= 80) return results;
        }
      }
    }
    return results;
  }, [data, readerQuery]);

  const referenceMatch = readerQuery.trim().match(/^(\d{1,3})\s*[:：/]\s*(\d{1,3})$/);
  const filteredSurahs = quranMeta.surahs.filter((surah) => {
    const query = normalizeArabicCompact(surahQuery);
    return !query || normalizeArabicCompact(`${surah.name} ${surah.englishName} ${surah.number}`).includes(query);
  });

  useEffect(() => {
    if (!currentSurah || mode !== 'surah') return;
    const ayah = currentSurah.ayahs[selectedAyah - 1] || currentSurah.ayahs[0];
    if (ayah) setActiveAyah(withSurah(currentSurah, ayah));
  }, [currentSurah, selectedAyah, mode]);

  useEffect(() => {
    if (!currentSurah || mode !== 'surah') return;
    const ayah = currentSurah.ayahs[selectedAyah - 1] || currentSurah.ayahs[0];
    if (!ayah) return;
    const key = `${selectedSurah}:${ayah.numberInSurah}`;
    if (lastReadKey.current !== key) {
      lastReadKey.current = key;
      updateLastRead(selectedSurah, ayah.numberInSurah, ayah.page);
    }
  }, [currentSurah, selectedAyah, mode, updateLastRead]);

  const selectAyah = useCallback((ayah) => {
    setActiveAyah(ayah);
    updateLastRead(ayah.surahNumber, ayah.numberInSurah, ayah.page);
  }, [updateLastRead]);

  const {
    audioRef, audioProps, playerOpen, audioState, audioMode, audioAyah,
    currentItem, sourceUrl, errorMessage, errorKind, repeatMode, continuous,
    progress, reciterId, playAyah, playFullSurah, togglePlay, stepAudio,
    changeReciter, retryPlayback, closePlayer, seek, cycleRepeat, toggleContinuous,
  } = useRecitationPlayer({ data, onActiveAyah: setActiveAyah, notify, lang: settings.lang });

  const openTafsir = (ayah) => navigate(`tafsir/${ayah.surahNumber}/${ayah.numberInSurah}`);
  const saveAyah = (ayah) => toggleBookmark('quran', `${ayah.surahNumber}:${ayah.numberInSurah}`);
  const copyAyah = async (ayah) => {
    const ok = await copyText(`${ayah.text}\n(${surahName(ayah, settings.lang)} ${ayah.surahNumber}:${ayah.numberInSurah})`);
    notify(ok ? t('copied') : t('error'), ok ? 'success' : 'error');
  };
  const shareAyah = async (ayah) => {
    const result = await shareText(surahName(ayah, settings.lang), ayah.text, appRouteUrl(`quran/${ayah.surahNumber}/${ayah.numberInSurah}`));
    if (result === 'copied') notify(t('copied'));
    if (result === 'error') notify(t('error'), 'error');
  };
  const openReference = () => {
    if (!referenceMatch) return;
    const surah = Number(referenceMatch[1]); const ayah = Number(referenceMatch[2]);
    if (surah >= 1 && surah <= 114 && ayah >= 1 && ayah <= (data?.surahs[surah - 1]?.ayahs.length || 0)) navigate(`quran/${surah}/${ayah}`);
  };

  const verseActions = (ayah) => {
    const isCurrentAudio = playerOpen && audioAyah === ayah.number;
    const isBusy = isCurrentAudio && (audioState === 'playing' || audioState === 'loading');
    const playLabel = isBusy ? t('pause') : t('play');
    return (
      <span className="verse-actions" onClick={(event) => event.stopPropagation()}>
        <IconButton
          label={playLabel}
          className={isCurrentAudio ? 'ayah-audio-toggle active' : 'ayah-audio-toggle'}
          aria-pressed={isBusy}
          onClick={() => isCurrentAudio ? togglePlay() : playAyah(ayah)}
        >
          {isCurrentAudio && audioState === 'loading' ? <LoaderCircle className="spin" size={15} /> : isBusy ? <Pause size={15} fill="currentColor" /> : <Play size={15} />}
        </IconButton>
        <IconButton label={t('tafsirAyah')} onClick={() => openTafsir(ayah)}><BookOpen size={15} /></IconButton>
        <IconButton label={t('save')} className={isBookmarked('quran', `${ayah.surahNumber}:${ayah.numberInSurah}`) ? 'is-saved' : ''} onClick={() => saveAyah(ayah)}><Bookmark size={15} fill={isBookmarked('quran', `${ayah.surahNumber}:${ayah.numberInSurah}`) ? 'currentColor' : 'none'} /></IconButton>
        <IconButton label={t('copy')} onClick={() => copyAyah(ayah)}><Copy size={15} /></IconButton>
        <IconButton label={t('share')} onClick={() => shareAyah(ayah)}><Share2 size={15} /></IconButton>
      </span>
    );
  };

  const renderVerse = (ayah, index, mushaf = false) => {
    const firstParts = ayahDisplayParts(ayah.surahNumber, ayah.numberInSurah, ayah.text);
    const hideBismillah = Boolean(firstParts && ayah.numberInSurah === 1);
    const isCurrent = audioAyah === ayah.number;
    return (
      <span key={`${ayah.surahNumber}:${ayah.numberInSurah}`} className={cx('verse-unit', mushaf && 'mushaf-verse-unit', isCurrent && 'verse-current', activeAyah?.number === ayah.number && activeAyah?.surahNumber === ayah.surahNumber && 'verse-active')} onClick={() => selectAyah(ayah)}>
        <AyahContent surah={ayah.surahNumber} ayah={ayah.numberInSurah} text={ayah.text} hideBismillah={hideBismillah} />
        <AyahNumber number={ayah.numberInSurah} />
        {verseActions(ayah)}
      </span>
    );
  };

  const renderReader = () => {
    if (readerQuery.trim()) {
      return (
        <div className="reader-search-results">
          <div className="reader-results-heading"><strong>{t('results')}</strong><span>{searchResults.length}{searchResults.length === 80 ? '+' : ''}</span></div>
          {referenceMatch && <button type="button" className="reference-jump" onClick={openReference}><BookMarked size={18} />{t('open')} {referenceMatch[1]}:{referenceMatch[2]}<Arrow size={16} /></button>}
          {searchResults.length ? searchResults.map((ayah) => <button type="button" className="search-ayah-result" key={`${ayah.surahNumber}:${ayah.numberInSurah}`} onClick={() => { setReaderQuery(''); navigate(`quran/${ayah.surahNumber}/${ayah.numberInSurah}`); }}><div><Badge tone="sage">{surahName(ayah, settings.lang)}</Badge><span>{ayah.surahNumber}:{ayah.numberInSurah}</span></div><p dir="rtl" lang="ar"><AyahContent surah={ayah.surahNumber} ayah={ayah.numberInSurah} text={ayah.text} /></p></button>) : <div className="inline-empty"><Search size={22} /><p>{t('noResultsText')}</p></div>}
        </div>
      );
    }
    if (mode === 'surah' && currentSurah) {
      const first = currentSurah.ayahs[0];
      const bismillah = ayahDisplayParts(currentSurah.number, 1, first?.text || '');
      const showBismillah = currentSurah.number !== 1 && currentSurah.number !== 9 && bismillah;
      return (
        <article className="surah-reader">
          <header className="surah-header"><div className="surah-header-ornament">✦</div><span className="surah-header-number">{currentSurah.number}</span><h2>{surahName(currentSurah, settings.lang)}</h2><p>{settings.lang === 'ar' ? `${currentSurah.englishName} · ` : ''}{currentSurah.revelationType === 'Meccan' ? (settings.lang === 'ar' ? 'مكية' : 'Meccan') : (settings.lang === 'ar' ? 'مدنية' : 'Medinan')} · {currentSurah.numberOfAyahs || currentSurah.ayahs.length} {t('ayah')}</p><div className="surah-header-line" /></header>
          {showBismillah && <Bismillah text={bismillah.prefix} />}
          <div className="verses-list">{currentAyahs.map((ayah, index) => <div className={cx('verse-row', audioAyah === ayah.number && 'verse-row-current')} key={`${ayah.surahNumber}:${ayah.numberInSurah}`}>{renderVerse(ayah, index)}</div>)}</div>
          <div className="surah-pagination"><button type="button" className="button button-secondary" disabled={selectedSurah <= 1} onClick={() => navigate(`quran/${selectedSurah - 1}/1`)}><Chevron size={16} />{settings.lang === 'ar' ? 'السورة السابقة' : 'Previous surah'}</button><span>{selectedSurah} / 114</span><button type="button" className="button button-secondary" disabled={selectedSurah >= 114} onClick={() => navigate(`quran/${selectedSurah + 1}/1`)}>{settings.lang === 'ar' ? 'السورة التالية' : 'Next surah'}<Chevron size={16} /></button></div>
        </article>
      );
    }
    return (
      <div className="mushaf-page">
        <div className="mushaf-page-label"><Map size={16} />{mode === 'page' ? `${t('page')} ${pageNumber}` : `${t('juz')} ${juzNumber}`}<span>{mode === 'page' ? `604 ${settings.lang === 'ar' ? 'صفحة' : 'pages'}` : `30 ${settings.lang === 'ar' ? 'جزءًا' : 'juz'}`}</span></div>
        {groups.map((group) => {
          const first = group.surah.ayahs[0];
          const bismillah = ayahDisplayParts(group.surah.number, 1, first?.text || '');
          const showBismillah = group.surah.number !== 1 && group.surah.number !== 9 && bismillah && group.ayahs.some((ayah) => ayah.numberInSurah === 1);
          return <section className="mushaf-surah-group" key={group.surahNumber}><div className="mushaf-surah-title"><span>{group.surahNumber}</span><h2>{surahName(group.surah, settings.lang)}</h2></div>{showBismillah && <Bismillah text={bismillah.prefix} />}<p className="mushaf-verses" dir="rtl" lang="ar">{group.ayahs.map((ayah) => renderVerse(ayah, 0, true))}</p></section>;
        })}
        <div className="page-navigation"><button type="button" className="button button-secondary" disabled={pageNumber <= 1 && mode === 'page'} onClick={() => mode === 'page' ? navigate(`quran/page/${pageNumber - 1}`) : navigate(`quran/juz/${juzNumber - 1}`)}><Chevron size={16} />{t('previous')}</button><span>{mode === 'page' ? `${pageNumber} / 604` : `${juzNumber} / 30`}</span><button type="button" className="button button-secondary" disabled={(mode === 'page' && pageNumber >= 604) || (mode === 'juz' && juzNumber >= 30)} onClick={() => mode === 'page' ? navigate(`quran/page/${pageNumber + 1}`) : navigate(`quran/juz/${juzNumber + 1}`)}>{t('next')}<Chevron size={16} /></button></div>
      </div>
    );
  };

  const playerItem = currentItem;
  const playerVisible = playerOpen && Boolean(playerItem);

  if (loadError) return <div className="page-narrow"><ErrorState message={t('error')} onRetry={() => { setLoadError(null); loadQuran().then(setData).catch(setLoadError); }} /></div>;
  if (!data) return <div className="quran-loading"><Logo compact /><LoaderCircle className="spin" size={28} /><h2>{t('loading')}</h2><p>{settings.lang === 'ar' ? 'نحمّل النص المحلي للمصحف…' : 'Loading the local Mushaf text…'}</p></div>;

  return (
    <div className={cx('quran-page page-enter', playerOpen && 'has-audio-player')}>
      <PageHeader eyebrow={settings.lang === 'ar' ? 'المصحف الشريف · رواية حفص عن عاصم' : 'THE NOBLE QUR’AN · HAFS AN ASIM'} title={t('quran')} description={settings.lang === 'ar' ? 'اقرأ بنص عثماني موثّق، واستمع وتابع موضعك بسهولة.' : 'Read verified Uthmani text, listen, and keep your place.'} actions={<div className="font-controls"><span>{t('fontSize')}</span><IconButton label={settings.lang === 'ar' ? 'أ صغر' : 'Decrease font size'} onClick={() => setSettings((current) => ({ ...current, fontSize: clamp(current.fontSize - 2, 22, 48) }))}><Minus size={16} /></IconButton><strong>{settings.fontSize}</strong><IconButton label={settings.lang === 'ar' ? 'أ كبر' : 'Increase font size'} onClick={() => setSettings((current) => ({ ...current, fontSize: clamp(current.fontSize + 2, 22, 48) }))}><Plus size={16} /></IconButton></div>} />
      <ReadingStreak compact />
      <div className="quran-source-note"><Badge tone="gold">Tanzil · Uthmani</Badge><span>{settings.lang === 'ar' ? 'النص محفوظ حرفيًا — Basmalah يفصل للعرض فقط' : 'Source text preserved verbatim; Basmalah is split for display only.'}</span><button type="button" onClick={() => navigate('sources')}>{t('sources')}<ExternalLink size={13} /></button></div>

      <div className="quran-toolbar">
        <div className="mode-tabs"><button type="button" className={mode === 'surah' ? 'active' : ''} onClick={() => navigate(`quran/${selectedSurah}/1`)}><BookOpen size={16} />{t('surahs')}</button><button type="button" className={mode === 'page' ? 'active' : ''} onClick={() => navigate(`quran/page/${pageNumber}`)}><Map size={16} />{t('pages')}</button><button type="button" className={mode === 'juz' ? 'active' : ''} onClick={() => navigate(`quran/juz/${juzNumber}`)}><List size={16} />{t('juz')}</button></div>
        <div className="reader-search"><Search size={17} /><input aria-label={settings.lang === 'ar' ? 'ابحث في المصحف' : 'Search the Qur’an'} value={readerQuery} onChange={(event) => setReaderQuery(event.target.value)} placeholder={settings.lang === 'ar' ? 'ابحث بكلمة عربية أو اكتب 2:255…' : 'Search Arabic or enter 2:255…'} />{readerQuery && <IconButton label={t('close')} onClick={() => setReaderQuery('')}><X size={15} /></IconButton>}</div>
        <label className="reciter-select"><Headphones size={17} /><select value={reciterId} onChange={(event) => changeReciter(event.target.value)} aria-label={settings.lang === 'ar' ? 'اختر القارئ' : 'Choose reciter'}>{reciters.map((reciter) => <option key={reciter.id} value={reciter.id}>{settings.lang === 'ar' ? reciter.ar : reciter.en}</option>)}</select></label>
      </div>

      <div className="quran-navigation-row">
        <button type="button" className="button button-secondary mobile-surah-list-button" onClick={() => setListOpen((value) => !value)}><List size={16} />{t('surahs')}</button>
        {mode === 'page' && <label className="navigation-select"><span>{t('page')}</span><select value={pageNumber} onChange={(event) => navigate(`quran/page/${event.target.value}`)}>{Array.from({ length: 604 }, (_, index) => index + 1).map((number) => <option key={number} value={number}>{number}</option>)}</select></label>}
        {mode === 'juz' && <label className="navigation-select"><span>{t('juz')}</span><select value={juzNumber} onChange={(event) => navigate(`quran/juz/${event.target.value}`)}>{Array.from({ length: 30 }, (_, index) => index + 1).map((number) => <option key={number} value={number}>{number}</option>)}</select></label>}
        {mode === 'surah' && <label className="navigation-select"><span>{t('surah')}</span><select value={selectedSurah} onChange={(event) => navigate(`quran/${event.target.value}/1`)}>{quranMeta.surahs.map((surah) => <option key={surah.number} value={surah.number}>{surah.number} · {surahName(surah, settings.lang)}</option>)}</select></label>}
        <div className="reading-mode-note"><Volume2 size={15} />{settings.lang === 'ar' ? 'اضغط على الآية للاستماع أو الحفظ' : 'Tap an ayah to listen or save'}</div>
      </div>

      <div className="quran-layout">
        <aside className={cx('surah-sidebar', listOpen && 'surah-sidebar-open')}>
          <div className="surah-sidebar-search"><Search size={16} /><input aria-label={t('searchSurah')} value={surahQuery} onChange={(event) => setSurahQuery(event.target.value)} placeholder={t('searchSurah')} /></div>
          <div className="surah-list-heading"><span>{t('surahs')}</span><span>114</span></div>
          <div className="surah-list">{filteredSurahs.map((surah) => <button type="button" key={surah.number} className={cx('surah-list-item', selectedSurah === surah.number && mode === 'surah' && 'active')} onClick={() => { navigate(`quran/${surah.number}/1`); setListOpen(false); }}><span className="surah-list-number">{surah.number}</span><span><strong>{surahName(surah, settings.lang)}</strong><small>{settings.lang === 'ar' ? `${surah.englishName} · ` : ''}{surah.numberOfAyahs} {t('ayah')}</small></span></button>)}</div>
        </aside>
        <section className="reader-panel">{renderReader()}</section>
      </div>

      {playerVisible && <div className="audio-player" role="region" aria-label={settings.lang === 'ar' ? 'مشغل التلاوة' : 'Recitation player'}>
        <div className="audio-player-main">
          <div className="audio-disc"><Volume2 size={20} /></div>
          <div className="audio-track-info">
            <strong>{surahName(playerItem, settings.lang)} <span>· {audioMode === 'surah' ? (settings.lang === 'ar' ? 'تلاوة كاملة' : 'full surah') : (settings.lang === 'ar' ? `الآية ${playerItem.numberInSurah}` : `Ayah ${playerItem.numberInSurah}`)}</span></strong>
            <small>{settings.lang === 'ar' ? reciters.find((item) => item.id === reciterId)?.ar : reciters.find((item) => item.id === reciterId)?.en} · MP3Quran</small>
          </div>
          <div className="audio-controls">
            <IconButton label={t('previous')} onClick={() => stepAudio(-1)}><SkipBack size={18} /></IconButton>
            <button type="button" className="audio-play-button" onClick={togglePlay} aria-label={audioState === 'playing' ? t('pause') : t('play')}>{audioState === 'loading' ? <LoaderCircle className="spin" size={20} /> : audioState === 'playing' ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}</button>
            <IconButton label={t('next')} onClick={() => stepAudio(1)}><SkipForward size={18} /></IconButton>
            <IconButton label={`${t('repeat')}: ${repeatMode}`} className={repeatMode !== 'off' ? 'active' : ''} onClick={cycleRepeat}>{repeatMode === 'one' ? <Repeat1 size={18} /> : <Repeat size={18} />}</IconButton>
          </div>
        </div>
        <div className="audio-seek-row">
          <input className="audio-seek" type="range" min="0" max={progress.duration || 0} step="0.1" value={Math.min(progress.current, progress.duration || progress.current)} onChange={(event) => seek(event.target.value)} aria-label={settings.lang === 'ar' ? 'موضع التلاوة' : 'Playback position'} disabled={!sourceUrl || !progress.duration} />
          <span dir="ltr">{formatAudioTime(progress.current)} / {formatAudioTime(progress.duration)}</span>
        </div>
        {errorKind && <div className="audio-error" role="alert"><span>{errorMessage}</span><button type="button" onClick={retryPlayback}>{t('retry')}</button></div>}
        <div className="audio-player-secondary">
          <label><Headphones size={14} /><select value={reciterId} onChange={(event) => changeReciter(event.target.value)} aria-label={settings.lang === 'ar' ? 'اختر القارئ' : 'Choose reciter'}>{reciters.map((reciter) => <option key={reciter.id} value={reciter.id}>{settings.lang === 'ar' ? reciter.ar : reciter.en}</option>)}</select></label>
          {sourceUrl && <a href={sourceUrl} target="_blank" rel="noreferrer" title={t('source')}><ExternalLink size={16} />{t('source')}</a>}
          <button type="button" onClick={toggleContinuous} className={continuous ? 'active' : ''}><Repeat size={15} />{settings.lang === 'ar' ? 'متابعة' : 'Continuous'}</button>
          <IconButton label={t('close')} onClick={closePlayer}><X size={18} /></IconButton>
        </div>
      </div>}
      {playerVisible && <button type="button" className="mp3quran-button" onClick={() => playFullSurah(reciterId, currentItem?.surahNumber || selectedSurah)}><Headphones size={15} />MP3Quran · {settings.lang === 'ar' ? 'تلاوة السورة كاملة' : 'full surah'}<ExternalLink size={13} /></button>}
      <audio ref={audioRef} preload="metadata" {...audioProps} />
    </div>
  );
}
