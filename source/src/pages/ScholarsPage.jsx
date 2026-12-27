import React, { useMemo, useState } from 'react';
import { UsersRound, Search, ExternalLink, BookOpen, ShieldCheck, ArrowLeft, ArrowRight, X } from 'lucide-react';
import { useApp } from '../lib/store';
import { cx, normalizeArabicCompact, translate } from '../lib/utils';
import { books, scholars } from '../data/library';
import { categoryName, traditionName } from '../lib/bilingual';
import { Badge, EmptyState, IconButton, Modal, PageHeader } from '../components/Ui';
import ScholarIllustration from '../components/ScholarIllustration';

const matches = {
  'ibn-taymiyyah': 'ابن تيمية', 'ibn-qayyim': 'ابن قيم', 'ibn-kathir': 'ابن كثير',
  ahmad: 'أحمد بن حنبل', bukhari: 'البخاري', muslim: 'مسلم', 'ibn-abd-al-wahhab': 'عبد الوهاب',
  'ibn-baz': 'ابن باز', 'ibn-uthaimeen': 'العثيمين', albani: 'الألباني', fawzan: 'الفوزان',
};

export default function ScholarsPage() {
  const { settings, navigate } = useApp();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const t = (key) => translate(settings.lang, key);
  const isRtl = settings.lang === 'ar';
  const Arrow = isRtl ? ArrowLeft : ArrowRight;
  const filtered = useMemo(() => {
    const normalized = normalizeArabicCompact(query);
    return scholars.filter((scholar) => !normalized || normalizeArabicCompact(`${scholar.ar} ${scholar.en} ${scholar.tradition}`).includes(normalized));
  }, [query]);
  const worksFor = (scholar) => books.filter((book) => book.authorAr.includes(matches[scholar.id] || scholar.ar));

  return (
    <div className="scholars-page page-enter">
      <PageHeader eyebrow={settings.lang === 'ar' ? 'رواد العلم · تراث موثّق' : 'SCHOLARS · DOCUMENTED HERITAGE'} title={t('scholars')} description={settings.lang === 'ar' ? 'تعرّف على العلماء ومصنفاتهم، وانتقل إلى مصادرهم الأصلية.' : 'Explore scholars and their works, then continue to their original sources.'} actions={<Badge tone="sage"><ShieldCheck size={14} />{settings.lang === 'ar' ? 'بدون سير ذاتية مولدة' : 'No generated biographies'}</Badge>} />
      <div className="scholars-intro content-card"><div className="scholars-intro-icon"><UsersRound size={26} /></div><div><h2>{settings.lang === 'ar' ? 'العلم أمانة، والمصدر أمانة' : 'Knowledge is a trust, and sources are a trust'}</h2><p>{settings.lang === 'ar' ? 'نعرض الأسماء والمصنفات والروابط فقط، ولا نضيف أقوالًا أو تواريخ أو أحكامًا دون مصدر. الرموز توضيحية وليست صورًا فوتوغرافية للعلماء.' : 'We show names, works, and links only—no unsourced sayings, dates, or rulings. The seals are illustrations, not scholar photographs.'}</p></div></div>
      <div className="scholars-search"><Search size={18} /><input aria-label={settings.lang === 'ar' ? 'ابحث عن عالم' : 'Search for a scholar'} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={settings.lang === 'ar' ? 'ابحث عن عالم…' : 'Search for a scholar…'} />{query && <IconButton label={t('close')} onClick={() => setQuery('')}><X size={16} /></IconButton>}</div>
      {filtered.length ? <div className="scholars-grid">{filtered.map((scholar, index) => { const works = worksFor(scholar); return <button type="button" className="scholar-card content-card" key={scholar.id} onClick={() => setSelected(scholar)}><ScholarIllustration scholar={scholar} className="scholar-card-avatar" /><div className="scholar-card-copy"><Badge tone="neutral">{traditionName(scholar.tradition, settings.lang)}</Badge><h2>{settings.lang === 'ar' ? scholar.ar : scholar.en}</h2><p>{works.length ? `${works.length} ${settings.lang === 'ar' ? 'مصنف في المكتبة' : 'works in the library'}` : settings.lang === 'ar' ? 'مصدر علمي خارجي' : 'External scholarly source'}</p></div><span className="scholar-card-arrow"><Arrow size={17} /></span></button>; })}</div> : <EmptyState icon={UsersRound} title={t('noResults')} description={t('noResultsText')} />}
      <div className="content-method-note"><ShieldCheck size={18} /><p>{settings.lang === 'ar' ? 'روابط العلماء تمثل مصادرهم أو مكتباتهم؛ لا يعني وجود رابط أن كل نسخة مرخصة لإعادة النشر.' : 'Scholar links lead to their sources or libraries; a link does not mean every edition is licensed for redistribution.'}</p></div>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={settings.lang === 'ar' ? 'العالم ومصنفاته' : 'Scholar and works'} className="scholar-detail-modal">
        {selected && <div className="scholar-detail"><div className="scholar-detail-heading"><ScholarIllustration scholar={selected} className="scholar-card-avatar" /><div><Badge tone="neutral">{traditionName(selected.tradition, settings.lang)}</Badge><h2>{settings.lang === 'ar' ? selected.ar : selected.en}</h2></div></div><h3>{settings.lang === 'ar' ? 'مصنفات مرتبطة بالمكتبة' : 'Works in the library'}</h3><div className="scholar-work-list">{worksFor(selected).length ? worksFor(selected).map((book) => <button type="button" key={book.id} onClick={() => { setSelected(null); navigate(`library/${book.id}`); }}><BookOpen size={17} /><span><strong>{settings.lang === 'ar' ? book.titleAr : book.titleEn}</strong><small>{categoryName(book.category, settings.lang)}</small></span><Arrow size={15} /></button>) : <p className="muted">{settings.lang === 'ar' ? 'لا توجد مصنفات مضافة لهذا العالم بعد؛ يمكن فتح مصدرهم الخارجي.' : 'No works have been added for this scholar yet; you can open their external source.'}</p>}</div><a className="button button-primary" href={selected.url} target="_blank" rel="noreferrer">{settings.lang === 'ar' ? 'فتح مصدر العالم' : 'Open scholar source'}<ExternalLink size={16} /></a></div>}
      </Modal>
    </div>
  );
}
