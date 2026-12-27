import React, { useMemo, useState } from 'react';
import {
  ArrowLeft, ArrowRight, Bookmark, Check, Copy, ExternalLink, RotateCcw,
  Search, ShieldCheck, Share2, Sparkles,
} from 'lucide-react';
import { useApp } from '../lib/store';
import { copyText, normalizeArabicCompact, shareText, translate } from '../lib/utils';
import multipliedData from '../data/multiplied-adhkar.json';
import { Badge, IconButton, PageHeader } from '../components/Ui';

function EntryActions({ entry, isArabic, saved, onSave, onCopy, onShare }) {
  return <div className="multiplied-actions">
    <IconButton label={isArabic ? (saved ? 'إزالة من المحفوظات' : 'إضافة إلى المحفوظات') : (saved ? 'Remove from saved' : 'Save dhikr')} className={saved ? 'is-saved' : ''} onClick={onSave}><Bookmark size={17} fill={saved ? 'currentColor' : 'none'} /></IconButton>
    <IconButton label={isArabic ? 'نسخ' : 'Copy'} onClick={onCopy}><Copy size={17} /></IconButton>
    <IconButton label={isArabic ? 'مشاركة' : 'Share'} onClick={onShare}><Share2 size={17} /></IconButton>
  </div>;
}

function SourceLinks({ entry, isArabic }) {
  return <div className="multiplied-source-links">
    <a href={entry.url} target="_blank" rel="noreferrer">{isArabic ? 'نص المصدر' : 'Primary source'}<ExternalLink size={12} /></a>
    {entry.secondaryUrl && <a href={entry.secondaryUrl} target="_blank" rel="noreferrer">{isArabic ? 'رواية ثانية' : 'Second narration'}<ExternalLink size={12} /></a>}
  </div>;
}

function Counter({ entry, count, onIncrement, onReset, isArabic }) {
  if (!entry.repeat) return <p className="multiplied-no-count">{isArabic ? 'لا يوجد عدّاد: لم يحدد النص عددًا.' : 'No counter: the text does not specify a count.'}</p>;
  const target = entry.repeat;
  const done = count >= target;
  const progress = Math.min(100, Math.round(count / target * 100));
  return <div className="multiplied-counter-row">
    <div className="multiplied-counter">
      <button type="button" className="counter-main" onClick={onIncrement} aria-label={`${isArabic ? 'العدّاد' : 'Counter'} ${count}/${target}`}>
        <span>{done ? <Check size={25} /> : count}</span><small>{done ? (isArabic ? 'اكتمل' : 'Completed') : `${isArabic ? 'العدّاد' : 'Counter'} · ${target}`}</small>
      </button>
      <span className="progress-track"><i style={{ width: `${progress}%` }} /></span>
    </div>
    <div className="multiplied-counter-side"><button type="button" className="button button-secondary button-small" onClick={onReset}><RotateCcw size={14} />{isArabic ? 'إعادة' : 'Reset'}</button><span>{Math.max(0, target - count)} {isArabic ? 'متبقية' : 'remaining'}</span></div>
  </div>;
}

function EntryCard({ entry, category, isArabic, settings, counters, incrementCounter, resetCounter, toggleBookmark, isBookmarked, notify }) {
  const saved = isBookmarked('adhkar', entry.id);
  const count = counters[entry.id] || 0;
  const copy = async () => {
    const ok = await copyText(`${entry.text}\n— ${isArabic ? entry.sourceAr : entry.sourceEn}\n${entry.url}`);
    notify(ok ? translate(settings.lang, 'copied') : translate(settings.lang, 'error'), ok ? 'success' : 'error');
  };
  const share = async () => {
    const result = await shareText(isArabic ? category.ar : category.en, entry.text, entry.url);
    if (result === 'copied') notify(translate(settings.lang, 'copied'));
  };
  const additional = entry.additional === true;
  return <article className={`multiplied-entry ${additional ? 'additional-entry' : ''}`}>
    <div className="multiplied-entry-top">
      <div className="multiplied-badges"><Badge tone={additional ? 'clay' : 'sage'}>{additional ? (isArabic ? 'صيغة إضافية' : 'Additional formula') : (isArabic ? 'صيغة من حديث' : 'Formula from a hadith')}</Badge>{entry.repeat && <Badge tone="gold">{isArabic ? 'عدّ موثق' : 'Evidenced count'}</Badge>}</div>
      <EntryActions entry={entry} isArabic={isArabic} saved={saved} onSave={() => toggleBookmark('adhkar', entry.id)} onCopy={copy} onShare={share} />
    </div>
    <p className="multiplied-arabic" dir="rtl" lang="ar">{entry.text}</p>
    {!isArabic && entry.translation && <p className="multiplied-translation" lang="en" dir="ltr">{entry.translation}</p>}
    <div className="multiplied-meta-grid">
      <div><span>{isArabic ? 'العدد' : 'Count'}</span><strong>{isArabic ? entry.countAr : entry.countEn}</strong></div>
      <div><span>{isArabic ? 'الحكم' : 'Authenticity'}</span><strong>{isArabic ? entry.authenticityAr : entry.authenticityEn}</strong></div>
      <div className="multiplied-source-cell"><span>{isArabic ? 'المصدر والتخريج' : 'Source and reference'}</span><strong>{isArabic ? entry.sourceAr : entry.sourceEn}</strong><SourceLinks entry={entry} isArabic={isArabic} /></div>
    </div>
    <div className={`multiplied-virtue ${!entry.virtueAr ? 'empty' : ''}`}><span>{isArabic ? 'الفضل الوارد' : 'Stated virtue'}</span><p>{entry.virtueAr ? (isArabic ? entry.virtueAr : entry.virtueEn) : (isArabic ? 'لا يُذكر فضل خاص في هذه الرواية.' : 'No specific virtue is stated in this narration.')}</p></div>
    {(entry.noteAr || entry.noteEn) && <p className="multiplied-note">{isArabic ? entry.noteAr : entry.noteEn}</p>}
    <Counter entry={entry} count={count} onIncrement={() => incrementCounter(entry.id, entry.repeat)} onReset={() => resetCounter(entry.id)} isArabic={isArabic} />
  </article>;
}

export default function MultipliedAdhkarPage() {
  const { settings, navigate, counters, incrementCounter, resetCounter, toggleBookmark, isBookmarked, notify } = useApp();
  const [query, setQuery] = useState('');
  const isArabic = settings.lang === 'ar';
  const Arrow = isArabic ? ArrowLeft : ArrowRight;
  const normalizedQuery = normalizeArabicCompact(query);
  const matches = (value) => !normalizedQuery || normalizeArabicCompact(value).includes(normalizedQuery);
  const categories = useMemo(() => multipliedData.categories.map((category) => ({
    ...category,
    entries: category.entries.filter((entry) => matches(`${category.ar} ${category.en} ${category.descriptionAr} ${category.descriptionEn} ${entry.text} ${entry.translation} ${entry.sourceAr} ${entry.sourceEn} ${entry.countAr} ${entry.countEn} ${entry.virtueAr} ${entry.virtueEn}`)),
  })).filter((category) => category.entries.length || matches(`${category.ar} ${category.en} ${category.descriptionAr} ${category.descriptionEn}`)), [normalizedQuery]);
  const additional = multipliedData.additional;
  const showAdditional = matches(`${additional.text} ${additional.translation} ${additional.sourceAr} ${additional.sourceEn} ${additional.noteAr} ${additional.noteEn}`);

  const entryProps = { settings, counters, incrementCounter, resetCounter, toggleBookmark, isBookmarked, notify, isArabic };

  return <div className="multiplied-adhkar-page page-enter">
    <PageHeader eyebrow={isArabic ? 'ذكرٌ موثّق · أعدادٌ من النص' : 'VERIFIED REMEMBRANCE · COUNTS FROM THE TEXT'} title={isArabic ? 'الأذكار المضاعفة' : 'Multiplied Adhkar'} description={isArabic ? 'صيغ مختارة من أحاديث موثقة، مع الفصل الواضح بين الحديث والصيغ الإضافية.' : 'Selected formulas from verified hadiths, clearly separating hadith wording from additional formulas.'} actions={<Badge tone="gold"><Sparkles size={14} />{isArabic ? 'مراجع أساسية' : 'Primary references'}</Badge>} />

    <section className="multiplied-intro content-card"><ShieldCheck size={23} /><div><h2>{isArabic ? 'منهج العرض' : 'How we present the formulas'}</h2><p>{isArabic ? multipliedData.noticeAr : multipliedData.noticeEn}</p></div></section>

    <div className="multiplied-toolbar content-card">
      <button type="button" className="text-button" onClick={() => navigate('adhkar/morning')}><Arrow size={15} />{isArabic ? 'العودة إلى الأذكار' : 'Back to adhkar'}</button>
      <div className="multiplied-search"><Search size={17} /><label className="sr-only" htmlFor="multiplied-search">{isArabic ? 'ابحث في الأذكار المضاعفة' : 'Search multiplied adhkar'}</label><input id="multiplied-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={isArabic ? 'ابحث بالنص أو المصدر أو الفضل…' : 'Search text, source or virtue…'} />{query && <button type="button" className="text-button" onClick={() => setQuery('')}>{isArabic ? 'مسح' : 'Clear'}</button>}</div>
    </div>

    <div className="multiplied-category-list">
      {categories.map((category) => <section className="multiplied-category content-card" key={category.id} aria-labelledby={`multiplied-${category.id}`}>
        <header className="multiplied-category-heading"><span className="multiplied-category-icon" aria-hidden="true"><Sparkles size={21} /></span><div><h2 id={`multiplied-${category.id}`}>{isArabic ? category.ar : category.en}</h2><p>{isArabic ? category.descriptionAr : category.descriptionEn}</p></div><Badge tone="neutral">{category.entries.length} {isArabic ? 'صيغة' : 'formula(s)'}</Badge></header>
        <div className="multiplied-entries">{category.entries.map((entry) => <EntryCard key={entry.id} entry={entry} category={category} {...entryProps} />)}</div>
      </section>)}

      {showAdditional && <section className="multiplied-category additional-formula-card content-card" aria-labelledby="multiplied-additional">
        <header className="multiplied-category-heading"><span className="multiplied-category-icon" aria-hidden="true"><ShieldCheck size={21} /></span><div><h2 id="multiplied-additional">{isArabic ? additional.ar : additional.en}</h2><p>{isArabic ? 'بطاقة مستقلة للصيغ التي لا تحدد عددًا أو فضلًا خاصًا.' : 'A separate card for formulas without a specific count or virtue.'}</p></div><Badge tone="clay">{isArabic ? 'إضافية' : 'Additional'}</Badge></header>
        <EntryCard entry={{ ...additional, additional: true }} category={additional} {...entryProps} />
      </section>}
      {!categories.length && !showAdditional && <div className="multiplied-empty content-card"><Search size={25} /><h2>{isArabic ? 'لا توجد نتائج' : 'No results'}</h2><p>{isArabic ? 'جرّب كلمة أخرى أو امسح البحث.' : 'Try another word or clear the search.'}</p></div>}
    </div>

    <div className="content-method-note"><ShieldCheck size={18} /><p><strong>{isArabic ? 'المراجع:' : 'References:'}</strong> {isArabic ? 'نصوص مختصرة مع روابط Sunnah.com للمصادر الأساسية. الأحكام منسوبة إلى أصحابها، ولا نضيف عددًا أو فضلًا من عندنا.' : 'Short excerpts with links to the primary sources on Sunnah.com. Grades belong to their stated authorities; we add no count or virtue of our own.'}</p><button type="button" onClick={() => navigate('sources')}>{isArabic ? 'المصادر والتراخيص' : 'Sources & licenses'}<Arrow size={14} /></button></div>
  </div>;
}
