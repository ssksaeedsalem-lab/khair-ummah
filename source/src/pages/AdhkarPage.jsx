import React, { useEffect, useMemo, useState } from 'react';
import {
  Sun, Moon, Sparkles, MoonStar, Sunrise, Home, Landmark, Utensils,
  Plane, HeartHandshake, BookOpen, Search, RotateCcw, Bookmark, Copy,
  Share2, Volume2, ChevronLeft, ChevronRight, ShieldCheck, ExternalLink,
  LoaderCircle, Check, Plus, Minus, ListFilter, ArrowLeft, ArrowRight,
} from 'lucide-react';
import { useApp } from '../lib/store';
import { cx, normalizeArabicCompact, copyText, shareText, translate } from '../lib/utils';
import adhkarSeed from '../data/adhkar-seed.json';
import officialIndex from '../data/adhkar-official-index.json';
import multipliedData from '../data/multiplied-adhkar.json';
import { Badge, EmptyState, ErrorState, IconButton, PageHeader } from '../components/Ui';

const multipliedEntryCount = multipliedData.categories.reduce((total, category) => total + category.entries.length, 0);

const groups = [
  { id: 'morning', ar: 'أذكار الصباح', en: 'Morning Adhkar', icon: Sun, seed: 'morning', descriptionAr: 'من الفجر إلى طلوع الشمس', descriptionEn: 'From Fajr until sunrise' },
  { id: 'evening', ar: 'أذكار المساء', en: 'Evening Adhkar', icon: MoonStar, seed: 'evening', descriptionAr: 'من العصر إلى غروب الشمس', descriptionEn: 'From Asr until sunset' },
  { id: 'after-prayer', ar: 'بعد الصلاة', en: 'After Prayer', icon: Sparkles, officialIds: [25], descriptionAr: 'الأذكار بعد السلام من الصلاة', descriptionEn: 'Remembrance after the obligatory prayer' },
  { id: 'before-sleep', ar: 'قبل النوم', en: 'Before Sleep', icon: Moon, officialIds: [28], descriptionAr: 'أذكار النوم', descriptionEn: 'Adhkar at bedtime' },
  { id: 'waking', ar: 'عند الاستيقاظ', en: 'Upon Waking', icon: Sunrise, officialIds: [1], descriptionAr: 'دعاء الاستيقاظ من النوم', descriptionEn: 'Upon waking from sleep' },
  { id: 'home', ar: 'أذكار المنزل', en: 'Home Adhkar', icon: Home, officialIds: [6, 7, 8, 9, 10, 11], descriptionAr: 'دخول المنزل وخروجه والخلاء والوضوء', descriptionEn: 'Home, restroom and ablution' },
  { id: 'mosque', ar: 'أذكار المسجد', en: 'Mosque Adhkar', icon: Landmark, officialIds: [12, 13, 14], descriptionAr: 'الذهاب إلى المسجد ودخوله والخروج منه', descriptionEn: 'Going to, entering and leaving the mosque' },
  { id: 'food', ar: 'أذكار الطعام', en: 'Food & Drink', icon: Utensils, officialIds: [69, 70, 71, 72], descriptionAr: 'قبل الطعام وبعده', descriptionEn: 'Before and after eating' },
  { id: 'travel', ar: 'أذكار السفر', en: 'Travel Adhkar', icon: Plane, officialIds: [96, 97, 98, 99, 100, 101, 102, 103, 104, 105], descriptionAr: 'الركوب والسفر والعودة', descriptionEn: 'Riding, travelling and returning' },
  { id: 'prophetic', ar: 'الأدعية النبوية', en: 'Prophetic Supplications', icon: HeartHandshake, officialIds: [34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46], descriptionAr: 'الهم والكرب والدين والاستغفار', descriptionEn: 'Worry, distress, debt and forgiveness' },
  { id: 'general', ar: 'كل الفصول والأدعية', en: 'All Chapters & Duas', icon: BookOpen, descriptionAr: 'تصفح الفهرس الرسمي الكامل', descriptionEn: 'Browse the complete official index' },
  { id: 'multiplied', ar: 'الأذكار المضاعفة', en: 'Multiplied Adhkar', icon: Sparkles, custom: true, count: multipliedEntryCount, descriptionAr: 'صيغ موثقة مع عدّها ومراجعها', descriptionEn: 'Verified formulas with counts and references' },
];

const officialTitle = (id) => officialIndex.find((item) => item.ID === Number(id))?.TITLE || `الفصل ${id}`;

export default function AdhkarPage() {
  const { route, navigate, settings, counters, incrementCounter, resetCounter, toggleBookmark, isBookmarked, adhkarData, loadAdhkarCategory, notify } = useApp();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showSource, setShowSource] = useState({});
  const t = (key) => translate(settings.lang, key);
  const isRtl = settings.lang === 'ar';
  const Arrow = isRtl ? ArrowLeft : ArrowRight;
  const Chevron = isRtl ? ChevronLeft : ChevronRight;
  const routeParts = route.split('/');
  const groupId = groups.some((group) => group.id === routeParts[1]) ? routeParts[1] : 'morning';
  const group = groups.find((item) => item.id === groupId) || groups[0];
  const officialId = routeParts[1] === 'official' ? Number(routeParts[2]) || 27 : null;
  const isOfficialSingle = routeParts[1] === 'official';
  const activeGroup = isOfficialSingle ? { id: 'official', ar: officialTitle(officialId), en: `Hisn al-Muslim · Chapter ${officialId}`, sourceTitle: officialTitle(officialId), officialIds: [officialId], descriptionAr: 'من الواجهة الرسمية لحصن المسلم', descriptionEn: 'From the official Hisn al-Muslim API' } : group;

  const seedItems = useMemo(() => adhkarSeed.items.filter((item) => item.categoryId === activeGroup.seed || (activeGroup.seed && item.categoryId === 'both')), [activeGroup]);
  const officialItems = useMemo(() => {
    if (!activeGroup.officialIds) return [];
    return activeGroup.officialIds.map((id) => adhkarData[id]).filter(Boolean).flatMap((category) => category.items);
  }, [activeGroup, adhkarData]);
  const items = isOfficialSingle || activeGroup.officialIds ? officialItems : seedItems;
  const filteredItems = useMemo(() => {
    const normalized = normalizeArabicCompact(query);
    if (!normalized) return items;
    return items.filter((item) => normalizeArabicCompact(`${item.text} ${item.source || ''} ${item.countDescription || ''}`).includes(normalized));
  }, [items, query]);
  const completed = items.filter((item) => (counters[item.id] || 0) >= item.repeat).length;
  const progress = items.length ? Math.round(completed / items.length * 100) : 0;

  const loadOfficial = async () => {
    if (!activeGroup.officialIds?.length) return;
    setLoading(true); setError(null);
    try {
      await Promise.all(activeGroup.officialIds.map((id) => loadAdhkarCategory(id)));
    } catch (err) { setError(err); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    setQuery(''); setError(null);
    if (activeGroup.officialIds?.length) loadOfficial();
  }, [groupId, officialId]);

  const selectGroup = (id) => navigate(`adhkar/${id}`);
  const selectOfficial = (id) => navigate(`adhkar/official/${id}`);
  const copyItem = async (item) => {
    const ok = await copyText(`${item.text}\n— ${item.source || 'حصن المسلم'}`);
    notify(ok ? t('copied') : t('error'), ok ? 'success' : 'error');
  };
  const shareItem = async (item) => {
    const result = await shareText(settings.lang === 'ar' ? 'ذكر' : 'Dhikr', item.text, window.location.href);
    if (result === 'copied') notify(t('copied'));
  };
  const toggleSource = (id) => setShowSource((current) => ({ ...current, [id]: !current[id] }));

  return (
    <div className="adhkar-page page-enter">
      <PageHeader eyebrow={settings.lang === 'ar' ? 'حصن المسلم · ذكر وتدبر' : 'HISN AL-MUSLIM · REMEMBRANCE'} title={t('adhkar')} description={settings.lang === 'ar' ? 'أذكار يومك بطريقة هادئة وسهلة على الجوال، مع العدّاد والمراجع.' : 'Your daily remembrance, made calm and mobile-friendly with counters and references.'} actions={<Badge tone="gold"><Sparkles size={14} />{settings.lang === 'ar' ? 'وظيفتك اليومية' : 'Your daily wird'}</Badge>} />

      <div className="adhkar-category-grid">{groups.map((item) => { const Icon = item.icon; const active = !isOfficialSingle && item.id === groupId; const count = item.custom ? item.count : item.seed ? adhkarSeed.items.filter((row) => row.categoryId === item.seed || row.categoryId === 'both').length : item.officialIds?.length || officialIndex.length; return <button type="button" key={item.id} className={cx('adhkar-category-card', active && 'active')} onClick={() => selectGroup(item.id)}><span className={`adhkar-category-icon category-${item.id}`}><Icon size={22} /></span><span><strong>{settings.lang === 'ar' ? item.ar : item.en}</strong><small>{settings.lang === 'ar' ? item.descriptionAr : item.descriptionEn}</small></span><span className="category-count">{item.seed || item.custom ? `${count} ${settings.lang === 'ar' ? 'صيغة' : 'formula(s)'}` : item.officialIds ? `${count} ${settings.lang === 'ar' ? 'فصول' : 'chapters'}` : `${officialIndex.length} ${settings.lang === 'ar' ? 'فصلًا' : 'chapters'}`}</span></button>; })}</div>

      <div className="adhkar-toolbar content-card"><div className="adhkar-current-title"><span className="adhkar-current-icon">{React.createElement(activeGroup.icon || BookOpen, { size: 23 })}</span><div><h2>{settings.lang === 'ar' ? activeGroup.ar : activeGroup.en}</h2><p dir="auto">{settings.lang === 'ar' ? activeGroup.descriptionAr : activeGroup.sourceTitle ? `${activeGroup.sourceTitle} · ${activeGroup.descriptionEn}` : activeGroup.descriptionEn}</p></div></div><div className="adhkar-progress"><div><span>{t('progress')}</span><strong>{progress}%</strong></div><span className="progress-track"><i style={{ width: `${progress}%` }} /></span><small>{completed} / {items.length || '—'} {t('completed')}</small></div><div className="adhkar-search"><Search size={17} /><input aria-label={settings.lang === 'ar' ? 'ابحث في الأذكار' : 'Search adhkar'} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={settings.lang === 'ar' ? 'ابحث في الأذكار…' : 'Search adhkar…'} />{query && <IconButton label={t('close')} onClick={() => setQuery('')}><RotateCcw size={15} /></IconButton>}</div></div>

      {isOfficialSingle && <div className="official-category-note"><ShieldCheck size={16} />{settings.lang === 'ar' ? 'النص يُعرض من الواجهة الرسمية لحصن المسلم؛ راجع شروط المصدر.' : 'Text is loaded from the official Hisn al-Muslim API; review the source terms.'}<a href={`https://www.hisnmuslim.com/api/ar/${officialId}.json`} target="_blank" rel="noreferrer">{t('source')}<ExternalLink size={13} /></a></div>}
      {error && <ErrorState message={t('error')} onRetry={loadOfficial} />}
      {loading && <div className="adhkar-loading"><LoaderCircle className="spin" size={25} />{t('loading')}</div>}

      {!loading && groupId === 'general' && !isOfficialSingle ? <div className="official-index-browser"><div className="official-index-heading"><div><h2>{settings.lang === 'ar' ? 'فهرس حصن المسلم' : 'Hisn al-Muslim index'}</h2><p>{settings.lang === 'ar' ? 'اختر فصلًا لفتح أذكاره من المصدر الرسمي.' : 'Choose a chapter to load its adhkar from the official source.'}</p></div><Badge tone="sage">{officialIndex.length}</Badge></div><div className="official-index-grid">{officialIndex.filter((item) => !query || normalizeArabicCompact(`${item.TITLE} Chapter ${item.ID}`).includes(normalizeArabicCompact(query))).map((item) => <button type="button" key={item.ID} onClick={() => selectOfficial(item.ID)}><span>{item.ID}</span><div className="official-index-copy"><strong>{settings.lang === 'ar' ? item.TITLE : `Chapter ${item.ID}`}</strong>{settings.lang === 'en' && <small dir="rtl" lang="ar">{item.TITLE}</small>}</div><Chevron size={15} /></button>)}</div></div> : <div className="dhikr-list">{filteredItems.map((item, index) => {
        const count = counters[item.id] || 0;
        const target = Number(item.repeat) || 1;
        const itemProgress = Math.min(100, Math.round(count / target * 100));
        const done = count >= target;
        const saved = isBookmarked('adhkar', item.id);
        return <article className={cx('dhikr-card content-card', done && 'dhikr-complete')} key={item.id}>
          <div className="dhikr-card-top"><span className="dhikr-index">{String(index + 1).padStart(2, '0')}</span><div className="dhikr-badges"><Badge tone={done ? 'sage' : 'neutral'}>{done ? t('completed') : `${target} ×`}</Badge>{item.official && <Badge tone="gold">{settings.lang === 'ar' ? 'API رسمي' : 'Official API'}</Badge>}</div><div className="dhikr-actions"><IconButton label={saved ? t('removeFavorite') : t('addFavorite')} className={saved ? 'is-saved' : ''} onClick={() => toggleBookmark('adhkar', item.id)}><Bookmark size={17} fill={saved ? 'currentColor' : 'none'} /></IconButton><IconButton label={t('copy')} onClick={() => copyItem(item)}><Copy size={17} /></IconButton><IconButton label={t('share')} onClick={() => shareItem(item)}><Share2 size={17} /></IconButton></div></div>
          <p className="dhikr-text" dir="rtl" lang="ar">{item.text}</p>{!isRtl && item.translation && <p className="dhikr-translation" lang="en" dir="ltr">{item.translation}</p>}
          {item.note && <p className="dhikr-note" dir="auto">{item.note}</p>}
          <div className="dhikr-counter-row"><div className="dhikr-counter"><button type="button" className="counter-main" onClick={() => incrementCounter(item.id, target)} aria-label={`${t('counter')} ${count}/${target}`}><span>{done ? <Check size={28} /> : count}</span><small>{done ? t('completed') : `${t('counter')} · ${target}`}</small></button><div className="counter-progress"><i style={{ width: `${itemProgress}%` }} /></div></div><div className="counter-side"><button type="button" className="button button-secondary" onClick={() => resetCounter(item.id)}><RotateCcw size={15} />{t('reset')}</button><span>{Math.max(0, target - count)} {settings.lang === 'ar' ? 'متبقية' : 'remaining'}</span></div></div>
          <div className="dhikr-reference-row"><button type="button" className="text-button" onClick={() => toggleSource(item.id)}>{t('reference')}<Chevron size={14} /></button>{item.audio && <audio controls preload="none" src={item.audio}><source src={item.audio} type="audio/mpeg" />Your browser does not support audio.</audio>}</div>
          {showSource[item.id] && <div className="dhikr-source-detail"><strong>{t('source')}</strong><p dir="auto">{item.source || 'حصن المسلم'}</p>{item.fadl && <><strong>{settings.lang === 'ar' ? 'الفضل' : 'Virtue'}</strong><p dir="auto">{item.fadl}</p></>}{item.hadithText && <><strong>{settings.lang === 'ar' ? 'نص الحديث' : 'Hadith text'}</strong><p dir="rtl" lang="ar">{item.hadithText}</p></>}<a href={item.official ? `https://www.hisnmuslim.com/api/ar/${item.categoryId || activeGroup.officialIds?.[0] || officialId}.json` : adhkarSeed.source.url} target="_blank" rel="noreferrer">{t('source')}<ExternalLink size={13} /></a></div>}
        </article>;
      })}{!filteredItems.length && !loading && <EmptyState icon={Search} title={t('noResults')} description={t('noResultsText')} />}</div>}

      <div className="content-method-note"><ShieldCheck size={18} /><p><strong>{t('sources')}:</strong> {settings.lang === 'ar' ? 'أذكار الصباح والمساء من Dataset بـ MIT مع التخريج، وبقية الفصول عبر الواجهة الرسمية. حقوق النصوص الأصلية محفوظة لأصحابها.' : 'Morning/evening adhkar come from the MIT-licensed dataset with references; other chapters load from the official API. Original text rights remain with their authors.'}</p><button type="button" onClick={() => navigate('sources')}>{t('sources')}<Arrow size={14} /></button></div>
    </div>
  );
}
