import React, { useMemo, useState } from 'react';
import {
  ArrowLeft, ArrowRight, BookOpen, Headphones, Sparkles, Sun, Moon,
  ScrollText, LibraryBig, UsersRound, Bookmark, Clock3, Play, Search,
  ShieldCheck, ChevronLeft, ChevronRight, Plus, MessageSquareText,
} from 'lucide-react';
import { useApp } from '../lib/store';
import { cx, getDailyIndex, translate } from '../lib/utils';
import { collectionName, historyTitle, surahName, traditionName } from '../lib/bilingual';
import quranMeta from '../data/quran-meta.json';
import hadithSeed from '../data/hadith-seed.json';
import adhkarSeed from '../data/adhkar-seed.json';
import { books, scholars } from '../data/library';
import { AyahContent } from '../components/Ayah';
import { Badge, BookCover, SectionHeader } from '../components/Ui';
import ScholarIllustration from '../components/ScholarIllustration';

export default function HomePage() {
  const { settings, navigate, lastRead, updateLastRead, bookmarks, toggleBookmark, isBookmarked, counters, history } = useApp();
  const [expandedAyah, setExpandedAyah] = useState(false);
  const [expandedHadith, setExpandedHadith] = useState(false);
  const [query, setQuery] = useState('');
  const t = (key) => translate(settings.lang, key);
  const isRtl = settings.lang === 'ar';
  const Arrow = isRtl ? ArrowLeft : ArrowRight;
  const Chevron = isRtl ? ChevronLeft : ChevronRight;
  const dayIndex = getDailyIndex(quranMeta.dailyAyahs.length);
  const dailyAyah = quranMeta.dailyAyahs[dayIndex];
  const nawawi = hadithSeed.collections.find((collection) => collection.id === 'nawawi');
  const dailyHadith = nawawi.hadiths[getDailyIndex(nawawi.hadiths.length)];
  const dailyHadithCollection = hadithSeed.collections.find((collection) => collection.id === 'nawawi');
  const morningItems = adhkarSeed.items.filter((item) => item.categoryId === 'morning' || item.categoryId === 'both');
  const eveningItems = adhkarSeed.items.filter((item) => item.categoryId === 'evening' || item.categoryId === 'both');
  const progress = (items) => items.length ? Math.round(items.filter((item) => (counters[item.id] || 0) >= item.repeat).length / items.length * 100) : 0;
  const featuredBooks = books.filter((book) => book.featured).slice(0, 4);
  const recent = history.slice(0, 3);

  const openQuran = (surah = lastRead.surah || 1, ayah = lastRead.ayah || 1) => navigate(`quran/${surah}/${ayah}`);
  const openTafsir = (surah = dailyAyah.surah, ayah = dailyAyah.ayah) => navigate(`tafsir/${surah}/${ayah}`);
  const submitSearch = (event) => {
    event.preventDefault();
    if (query.trim()) navigate(`search/${encodeURIComponent(query.trim())}`);
  };
  const ayahKey = `${dailyAyah.surah}:${dailyAyah.ayah}`;
  const hadithKey = `${dailyHadithCollection.id}:${dailyHadith.hadithnumber}`;

  return (
    <div className="home-page page-enter">
      <section className="hero-card">
        <div className="hero-copy">
          <div className="hero-kicker"><span className="kicker-line" />{t('homeGreeting')}</div>
          <h1 className="hero-title" lang={settings.lang} dir={isRtl ? 'rtl' : 'ltr'}>{isRtl ? 'خير أمة' : 'Khair Ummah'}</h1><div className="hero-tagline">{settings.lang === 'ar' ? 'نورٌ للقلب، وعلمٌ للحياة' : 'Light for the heart, knowledge for life'}</div>
          <p>{t('homeSubtitle')}</p>
          <div className="hero-actions">
            <button type="button" className="button button-gold" onClick={() => openQuran()}><BookOpen size={18} />{lastRead.updatedAt ? t('continueReading') : t('startReading')}<Arrow size={17} /></button>
            <button type="button" className="button button-ghost-light" onClick={() => navigate('quran')}><Headphones size={18} />{t('listen')}</button>
          </div>
          <div className="hero-meta"><span>114 {settings.lang === 'ar' ? 'سورة' : 'surahs'}</span><i /><span>6,236 {settings.lang === 'ar' ? 'آية' : 'ayahs'}</span><i /><span>30 {settings.lang === 'ar' ? 'جزءًا' : 'juz'}</span></div>
        </div>
      </section>

      <form className="home-search" onSubmit={submitSearch}>
        <Search size={20} />
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('search')} aria-label={t('globalSearch')} />
        <button type="submit" className="button button-small">{t('globalSearch')}<Arrow size={15} /></button>
      </form>

      <div className="home-grid">
        <section className="home-main-column">
          <SectionHeader title={t('dailyAyah')} subtitle={t('dailyVerseSource')} action={t('tafsir')} onAction={() => openTafsir()} />
          <article className="daily-ayah-card content-card">
            <div className="card-topline"><Badge tone="gold">{surahName({ name: dailyAyah.surahName, englishName: dailyAyah.surahNameEn }, settings.lang)}</Badge><span className="reference">{dailyAyah.surah} : {dailyAyah.ayah}</span><button type="button" className={cx('save-icon', isBookmarked('quran', ayahKey) && 'is-saved')} onClick={() => toggleBookmark('quran', ayahKey)} aria-label={t('save')}><Bookmark size={18} fill={isBookmarked('quran', ayahKey) ? 'currentColor' : 'none'} /></button></div>
            <div className={cx('daily-ayah-text', expandedAyah && 'expanded')} dir="rtl" lang="ar"><AyahContent surah={dailyAyah.surah} ayah={dailyAyah.ayah} text={dailyAyah.text} /></div>
            <div className="card-actions"><button type="button" className="text-button" onClick={() => setExpandedAyah((value) => !value)}>{expandedAyah ? t('showLess') : t('readMore')}</button><button type="button" className="text-button accent" onClick={() => openTafsir()}>{t('tafsirAyah')}<Arrow size={15} /></button></div>
          </article>

          <SectionHeader title={t('dailyHadith')} subtitle={t('dailyHadithSource')} action={t('hadith')} onAction={() => navigate('hadith')} />
          <article className="daily-hadith-card content-card">
            <div className="hadith-card-heading"><div className="hadith-icon"><MessageSquareText size={21} /></div><div><Badge tone="sage">{collectionName(dailyHadithCollection, settings.lang)}</Badge><span className="reference">{t('hadithNumber')} {dailyHadith.hadithnumber}</span></div><button type="button" className={cx('save-icon', isBookmarked('hadith', hadithKey) && 'is-saved')} onClick={() => toggleBookmark('hadith', hadithKey)} aria-label={t('save')}><Bookmark size={18} fill={isBookmarked('hadith', hadithKey) ? 'currentColor' : 'none'} /></button></div>
            <p className={cx('hadith-excerpt', expandedHadith && 'expanded')} dir="rtl" lang="ar">{dailyHadith.text}</p>
            <div className="card-actions"><button type="button" className="text-button" onClick={() => setExpandedHadith((value) => !value)}>{expandedHadith ? t('showLess') : t('readMore')}</button><button type="button" className="text-button accent" onClick={() => navigate(`hadith/nawawi/${dailyHadith.hadithnumber}`)}>{t('read')}<Arrow size={15} /></button></div>
          </article>

          <SectionHeader title={t('quickAccess')} />
          <div className="quick-access-grid">
            {[
              { id: 'tafsir', icon: ScrollText, title: t('tafsir'), text: settings.lang === 'ar' ? 'قارن شروحات المفسرين' : 'Compare classical explanations', tone: 'olive' },
              { id: 'hadith', icon: MessageSquareText, title: t('hadith'), text: settings.lang === 'ar' ? 'ابحث في المجموعات الأصلية' : 'Search the original collections', tone: 'gold' },
              { id: 'library', icon: LibraryBig, title: t('library'), text: settings.lang === 'ar' ? 'مراجع ومصنفات مختارة' : 'Curated classical references', tone: 'clay' },
              { id: 'scholars', icon: UsersRound, title: t('scholars'), text: settings.lang === 'ar' ? 'تعرّف على العلماء ومصنفاتهم' : 'Explore scholars and their works', tone: 'night' },
            ].map((item) => { const Icon = item.icon; return <button type="button" className="quick-access-card" key={item.id} onClick={() => navigate(item.id)}><span className={`quick-icon quick-${item.tone}`}><Icon size={21} /></span><span><strong>{item.title}</strong><small>{item.text}</small></span><Chevron size={16} /></button>; })}
          </div>
        </section>

        <aside className="home-side-column">
          <section className="adhkar-shortcuts">
            <SectionHeader title={t('adhkar')} action={t('viewAll')} onAction={() => navigate('adhkar')} />
            <button type="button" className="adhkar-shortcut morning-shortcut" onClick={() => navigate('adhkar/morning')}><span className="shortcut-icon"><Sun size={23} /></span><span><strong>{t('morning')}</strong><small>{progress(morningItems)}% {t('completed')}</small><span className="mini-progress"><i style={{ width: `${progress(morningItems)}%` }} /></span></span><Chevron size={17} /></button>
            <button type="button" className="adhkar-shortcut evening-shortcut" onClick={() => navigate('adhkar/evening')}><span className="shortcut-icon"><Moon size={23} /></span><span><strong>{t('evening')}</strong><small>{progress(eveningItems)}% {t('completed')}</small><span className="mini-progress"><i style={{ width: `${progress(eveningItems)}%` }} /></span></span><Chevron size={17} /></button>
          </section>

          <section className="continue-card content-card">
            <div className="continue-icon"><BookOpen size={22} /></div><div><span className="eyebrow">{t('continueSubtitle')}</span><h3>{settings.lang === 'ar' ? `سورة ${lastRead.surah || 1}` : `Surah ${lastRead.surah || 1}`}</h3><p>{settings.lang === 'ar' ? `الآية ${lastRead.ayah || 1} · الصفحة ${lastRead.page || 1}` : `Ayah ${lastRead.ayah || 1} · Page ${lastRead.page || 1}`}</p></div>
            <button type="button" className="round-arrow" onClick={() => openQuran()} aria-label={t('continueReading')}><Play size={18} fill="currentColor" /></button>
          </section>

          <section className="side-note"><ShieldCheck size={19} /><p>{settings.lang === 'ar' ? 'نص القرآن من Tanzil، والنصوص الدينية لا تُنشأ آليًا.' : 'Qur’an text from Tanzil. Religious texts are never generated automatically.'}</p><button type="button" onClick={() => navigate('sources')}>{t('sources')}<Arrow size={14} /></button></section>
        </aside>
      </div>

      <section className="home-section">
        <SectionHeader title={t('featuredBooks')} subtitle={settings.lang === 'ar' ? 'من التراث العلمي إلى المراجع المعاصرة' : 'From classical heritage to contemporary references'} action={t('viewAll')} onAction={() => navigate('library')} />
        <div className="featured-books-grid">{featuredBooks.map((book) => <button type="button" className="featured-book" key={book.id} onClick={() => navigate(`library/${book.id}`)}><BookCover book={book} /><span className="featured-book-info"><strong>{settings.lang === 'ar' ? book.titleAr : book.titleEn}</strong><small>{settings.lang === 'ar' ? book.authorAr : book.authorEn}</small><span>{t('read')}<Arrow size={14} /></span></span></button>)}</div>
      </section>

      <section className="home-section scholars-home-section">
        <SectionHeader title={t('featuredScholars')} action={t('viewAll')} onAction={() => navigate('scholars')} />
        <div className="scholars-strip">{scholars.slice(0, 5).map((scholar, index) => <button type="button" className="scholar-chip" key={scholar.id} onClick={() => navigate('scholars')}><ScholarIllustration scholar={scholar} className="scholar-avatar" /><span><strong>{settings.lang === 'ar' ? scholar.ar : scholar.en}</strong><small>{traditionName(scholar.tradition, settings.lang)}</small></span></button>)}</div>
      </section>

      {recent.length > 0 && <section className="home-section recent-section"><SectionHeader title={t('recentlyRead')} /><div className="recent-list">{recent.map((item) => <button type="button" key={`${item.type}-${item.id}`} onClick={() => navigate(item.route)}><Clock3 size={17} /><span><strong>{historyTitle(item, settings.lang, { quranMeta, books })}</strong><small>{item.type === 'quran' ? t('quran') : t('library')}</small></span><Chevron size={16} /></button>)}</div></section>}
    </div>
  );
}
