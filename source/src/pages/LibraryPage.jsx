import React, { useEffect, useMemo, useState } from 'react';
import {
  LibraryBig, Search, Bookmark, ExternalLink, ShieldCheck, BookOpen,
  Filter, ChevronLeft, ChevronRight, Clock3, ArrowLeft, ArrowRight,
  FileText, Globe2, X,
} from 'lucide-react';
import { useApp } from '../lib/store';
import { cx, normalizeArabicCompact, translate } from '../lib/utils';
import { books, categories } from '../data/library';
import { bookEdition, bookFormat, categoryName } from '../lib/bilingual';
import { Badge, BookCover, EmptyState, IconButton, Modal, PageHeader, SectionHeader } from '../components/Ui';
import PdfReader from '../components/PdfReader';

export default function LibraryPage() {
  const { route, navigate, settings, toggleBookmark, isBookmarked, history, addHistory } = useApp();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const t = (key) => translate(settings.lang, key);
  const isRtl = settings.lang === 'ar';
  const Arrow = isRtl ? ArrowLeft : ArrowRight;
  const Chevron = isRtl ? ChevronLeft : ChevronRight;
  const routeParts = route.split('/');
  const selectedBook = books.find((book) => book.id === routeParts[1]);
  const readerBook = selectedBook && routeParts[2] === 'read' ? selectedBook : null;

  useEffect(() => {
    if (selectedBook) addHistory({ type: 'book', id: selectedBook.id, title: settings.lang === 'ar' ? selectedBook.titleAr : selectedBook.titleEn, route: `library/${selectedBook.id}` });
  }, [selectedBook?.id]);

  const filteredBooks = useMemo(() => {
    const normalized = normalizeArabicCompact(query);
    return books.filter((book) => {
      if (category !== 'all' && book.category !== category) return false;
      if (!normalized) return true;
      return normalizeArabicCompact(`${book.titleAr} ${book.titleEn} ${book.authorAr} ${book.authorEn} ${book.descriptionAr} ${book.descriptionEn} ${book.category}`).includes(normalized);
    });
  }, [query, category]);
  const recentBooks = history.filter((item) => item.type === 'book').map((item) => books.find((book) => book.id === item.id)).filter(Boolean).slice(0, 4);
  const openBook = (book) => navigate(`library/${book.id}`);
  const readBook = (book) => navigate(`library/${book.id}/read`);
  const closeBook = () => navigate('library');

  if (readerBook) return <PdfReader book={readerBook} />;

  return (
    <div className="library-page page-enter">
      <PageHeader
        eyebrow={settings.lang === 'ar' ? 'مكتبة علمية · نسخ ACO' : 'SCHOLARLY LIBRARY · ACO EDITIONS'}
        title={t('library')}
        description={settings.lang === 'ar' ? 'نسخ PDF مفحوصة صفحة العنوان والطبعة، مع مصدر وحقوق واضحة لكل كتاب.' : 'PDF editions checked at the title page, with a documented source and rights for every title.'}
        actions={<button type="button" className="button button-secondary" onClick={() => navigate('sources')}><ShieldCheck size={17} />{t('sources')}</button>}
      />

      <div className="library-stats">
        <div><strong>{books.length}</strong><span>{settings.lang === 'ar' ? 'عنوانًا مفحوصًا' : 'checked titles'}</span></div>
        <div><strong>{categories.length - 1}</strong><span>{settings.lang === 'ar' ? 'تخصصات' : 'subjects'}</span></div>
        <div><strong>PDF</strong><span>{settings.lang === 'ar' ? 'قراءة داخل التطبيق' : 'in-app reading'}</span></div>
        <div className="library-stats-note"><ShieldCheck size={19} /><span>{settings.lang === 'ar' ? 'نسخ ACO مع سجل تحقق المصدر' : 'ACO copies with source verification records'}</span></div>
      </div>

      <div className="library-controls content-card">
        <div className="library-search"><Search size={19} /><input aria-label={t('searchBooks')} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('searchBooks')} />{query && <IconButton label={t('close')} onClick={() => setQuery('')}><X size={16} /></IconButton>}</div>
        <div className="library-filter-label"><Filter size={15} />{t('category')}</div>
      </div>
      <div className="category-chips">{categories.map((item) => <button type="button" key={item.id} className={cx('category-chip', category === item.id && 'active')} onClick={() => setCategory(item.id)}>{settings.lang === 'ar' ? item.ar : item.en}<span>{item.id === 'all' ? books.length : books.filter((book) => book.category === item.id).length}</span></button>)}</div>

      {recentBooks.length > 0 && <section className="recent-books"><SectionHeader title={t('recentlyRead')} /><div className="recent-book-chips">{recentBooks.map((book) => <button type="button" key={book.id} onClick={() => openBook(book)}><Clock3 size={15} />{settings.lang === 'ar' ? book.titleAr : book.titleEn}<Chevron size={14} /></button>)}</div></section>}

      <div className="library-results-heading"><span>{t('results')}: <strong>{filteredBooks.length}</strong></span>{category !== 'all' && <button type="button" className="text-button" onClick={() => setCategory('all')}>{t('clear')}<X size={13} /></button>}</div>
      {filteredBooks.length ? <div className="library-grid">{filteredBooks.map((book) => {
        const saved = isBookmarked('books', book.id);
        return <article className="library-book-card content-card" key={book.id}>
          <button type="button" className="book-cover-button" aria-label={settings.lang === 'ar' ? `فتح تفاصيل ${book.titleAr}` : `Open ${book.titleEn}`} onClick={() => openBook(book)}><BookCover book={book} /></button>
          <div className="library-book-info">
            <div className="library-book-badges"><Badge tone="gold">{categories.find((item) => item.id === book.category)?.[settings.lang === 'ar' ? 'ar' : 'en']}</Badge><span className="license-dot" title={settings.lang === 'ar' ? book.license : book.licenseEn}><ShieldCheck size={13} />{settings.lang === 'ar' ? 'PDF موثّق المصدر' : 'Source-verified PDF'}</span></div>
            <button type="button" className="library-book-title" onClick={() => openBook(book)}><h2>{settings.lang === 'ar' ? book.titleAr : book.titleEn}</h2><p>{settings.lang === 'ar' ? book.authorAr : book.authorEn}</p></button>
            <p className="library-book-description">{settings.lang === 'ar' ? book.descriptionAr : book.descriptionEn}</p>
            <div className="library-book-actions"><button type="button" className="text-button accent" onClick={() => readBook(book)}><FileText size={14} />{settings.lang === 'ar' ? 'اقرأ PDF' : 'Read PDF'}<Arrow size={14} /></button><IconButton label={saved ? t('removeFavorite') : t('addFavorite')} className={saved ? 'is-saved' : ''} onClick={() => toggleBookmark('books', book.id)}><Bookmark size={17} fill={saved ? 'currentColor' : 'none'} /></IconButton></div>
          </div>
        </article>;
      })}</div> : <EmptyState icon={LibraryBig} title={t('noResults')} description={t('noResultsText')} action={<button type="button" className="button button-secondary" onClick={() => { setQuery(''); setCategory('all'); }}>{t('clear')}</button>} />}

      <div className="content-method-note"><ShieldCheck size={18} /><p><strong>{t('methodology')}:</strong> {settings.lang === 'ar' ? 'نعرض فقط نسخًا فتحناها وفحصنا صفحة عنوانها وطبعتها. روابط البحث وحدها لا تعني إذن إعادة نشر نسخة.' : 'We only list PDFs we opened and checked at the title page and edition. A search link alone never grants redistribution permission.'}</p><button type="button" onClick={() => navigate('sources')}>{t('sources')}<Arrow size={14} /></button></div>

      <Modal open={Boolean(selectedBook)} onClose={closeBook} title={settings.lang === 'ar' ? 'تفاصيل الكتاب' : 'Book details'} className="book-detail-modal">
        {selectedBook && <div className="book-detail">
          <div className="book-detail-cover"><BookCover book={selectedBook} large /></div>
          <div className="book-detail-info">
            <Badge tone="gold">{categories.find((item) => item.id === selectedBook.category)?.[settings.lang === 'ar' ? 'ar' : 'en']}</Badge>
            <h2>{settings.lang === 'ar' ? selectedBook.titleAr : selectedBook.titleEn}</h2>
            <h3>{settings.lang === 'ar' ? selectedBook.authorAr : selectedBook.authorEn}</h3>
            <p>{settings.lang === 'ar' ? selectedBook.descriptionAr : selectedBook.descriptionEn}</p>
            <dl><div><dt>{settings.lang === 'ar' ? 'النسخة' : 'Edition'}</dt><dd>{bookEdition(selectedBook, settings.lang)}</dd></div><div><dt>{t('category')}</dt><dd>{categoryName(selectedBook.category, settings.lang)}</dd></div><div><dt>{settings.lang === 'ar' ? 'الصيغة' : 'Format'}</dt><dd>{bookFormat(selectedBook, settings.lang)}</dd></div></dl>
            <div className="book-license-box"><ShieldCheck size={19} /><div><strong>{t('license')}</strong><p>{settings.lang === 'ar' ? selectedBook.license : selectedBook.licenseEn}</p><a href={selectedBook.licenseUrl} target="_blank" rel="noreferrer">{selectedBook.sourceName}<ExternalLink size={12} /></a></div></div>
            <div className="book-detail-actions"><button type="button" className="button button-primary" onClick={() => readBook(selectedBook)}><FileText size={16} />{settings.lang === 'ar' ? 'افتح قارئ PDF' : 'Open PDF reader'}</button><a className="button button-secondary" href={selectedBook.sourceUrl} target="_blank" rel="noreferrer"><Globe2 size={15} />{settings.lang === 'ar' ? 'صفحة المصدر' : 'Source page'}</a><button type="button" className={cx('button button-secondary', isBookmarked('books', selectedBook.id) && 'is-saved')} onClick={() => toggleBookmark('books', selectedBook.id)}><Bookmark size={16} fill={isBookmarked('books', selectedBook.id) ? 'currentColor' : 'none'} />{isBookmarked('books', selectedBook.id) ? t('saved') : t('save')}</button></div>
            <p className="book-detail-footnote"><BookOpen size={14} />{settings.lang === 'ar' ? 'يُحمّل PDF من ملفات التطبيق نفسها؛ رابط المصدر للرجوع إلى النسخة الأصلية.' : 'The PDF is loaded from the app’s own files; the source link returns to the original digitization.'}</p>
          </div>
        </div>}
      </Modal>
    </div>
  );
}
