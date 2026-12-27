import React, { useMemo, useState } from 'react';
import { UsersRound, Search, ExternalLink, ShieldCheck, ArrowLeft, ArrowRight, X } from 'lucide-react';
import { useApp } from '../lib/store';
import { normalizeArabicCompact, translate } from '../lib/utils';
import { scholars } from '../data/library';
import { traditionName } from '../lib/bilingual';
import { Badge, EmptyState, IconButton, Modal, PageHeader } from '../components/Ui';
import ScholarIllustration from '../components/ScholarIllustration';

export default function ScholarsPage() {
  const { settings } = useApp();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const t = (key) => translate(settings.lang, key);
  const isRtl = settings.lang === 'ar';
  const Arrow = isRtl ? ArrowLeft : ArrowRight;
  const filtered = useMemo(() => {
    const normalized = normalizeArabicCompact(query);
    return scholars.filter((scholar) => !normalized || normalizeArabicCompact(`${scholar.ar} ${scholar.en} ${scholar.tradition}`).includes(normalized));
  }, [query]);

  return (
    <div className="scholars-page page-enter">
      <PageHeader eyebrow={settings.lang === 'ar' ? 'رواد العلم · تراث موثّق' : 'SCHOLARS · DOCUMENTED HERITAGE'} title={t('scholars')} description={settings.lang === 'ar' ? 'تعرّف على العلماء وانتقل إلى مصادرهم الأصلية.' : 'Explore scholars, then continue to their original sources.'} actions={<Badge tone="sage"><ShieldCheck size={14} />{settings.lang === 'ar' ? 'بدون سير ذاتية مولدة' : 'No generated biographies'}</Badge>} />
      <div className="scholars-intro content-card"><div className="scholars-intro-icon"><UsersRound size={26} /></div><div><h2>{settings.lang === 'ar' ? 'العلم أمانة، والمصدر أمانة' : 'Knowledge is a trust, and sources are a trust'}</h2><p>{settings.lang === 'ar' ? 'نعرض الأسماء والاتجاهات والروابط فقط، ولا نضيف أقوالًا أو تواريخ أو أحكامًا دون مصدر. الرموز توضيحية وليست صورًا فوتوغرافية للعلماء.' : 'We show names, traditions, and links only—no unsourced sayings, dates, or rulings. The seals are illustrations, not scholar photographs.'}</p></div></div>
      <div className="scholars-search"><Search size={18} /><input aria-label={settings.lang === 'ar' ? 'ابحث عن عالم' : 'Search for a scholar'} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={settings.lang === 'ar' ? 'ابحث عن عالم…' : 'Search for a scholar…'} />{query && <IconButton label={t('close')} onClick={() => setQuery('')}><X size={16} /></IconButton>}</div>
      {filtered.length ? <div className="scholars-grid">{filtered.map((scholar) => <button type="button" className="scholar-card content-card" key={scholar.id} onClick={() => setSelected(scholar)}><ScholarIllustration scholar={scholar} className="scholar-card-avatar" /><div className="scholar-card-copy"><Badge tone="neutral">{traditionName(scholar.tradition, settings.lang)}</Badge><h2>{settings.lang === 'ar' ? scholar.ar : scholar.en}</h2><p>{settings.lang === 'ar' ? 'مصدر علمي خارجي' : 'External scholarly source'}</p></div><span className="scholar-card-arrow"><Arrow size={17} /></span></button>)}</div> : <EmptyState icon={UsersRound} title={t('noResults')} description={t('noResultsText')} />}
      <div className="content-method-note"><ShieldCheck size={18} /><p>{settings.lang === 'ar' ? 'روابط العلماء تمثل مصادرهم؛ لا يعني وجود رابط أن كل نسخة مرخصة لإعادة النشر.' : 'Scholar links lead to their sources; a link does not mean every edition is licensed for redistribution.'}</p></div>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={settings.lang === 'ar' ? 'العالم ومصدره' : 'Scholar and source'} className="scholar-detail-modal">
        {selected && <div className="scholar-detail"><div className="scholar-detail-heading"><ScholarIllustration scholar={selected} className="scholar-card-avatar" /><div><Badge tone="neutral">{traditionName(selected.tradition, settings.lang)}</Badge><h2>{settings.lang === 'ar' ? selected.ar : selected.en}</h2></div></div><p className="muted">{settings.lang === 'ar' ? 'افتح المصدر الأصلي للتعرّف على أعماله ومراجعه.' : 'Open the original source to explore their works and references.'}</p><a className="button button-primary" href={selected.url} target="_blank" rel="noreferrer">{settings.lang === 'ar' ? 'فتح مصدر العالم' : 'Open scholar source'}<ExternalLink size={16} /></a></div>}
      </Modal>
    </div>
  );
}
