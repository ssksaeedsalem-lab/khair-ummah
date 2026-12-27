import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, BookOpen, ChevronLeft, ChevronRight, Download,
  ExternalLink, FileText, LoaderCircle, Minus, Plus, RotateCcw, ShieldCheck,
} from 'lucide-react';
import { useApp } from '../lib/store';
import { Badge, BackButton, IconButton } from './Ui';

let pdfjsModulePromise;

async function loadPdfjs() {
  if (!pdfjsModulePromise) {
    pdfjsModulePromise = Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]).then(([pdfjs, worker]) => {
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      return pdfjs;
    }).catch((error) => {
      pdfjsModulePromise = null;
      throw error;
    });
  }
  return pdfjsModulePromise;
}

function clampPage(value, count) {
  const number = Number(value);
  if (!Number.isFinite(number) || !count) return 1;
  return Math.min(count, Math.max(1, Math.round(number)));
}

export default function PdfReader({ book }) {
  const { settings, navigate } = useApp();
  const isArabic = settings.lang === 'ar';
  const t = (arabic, english) => isArabic ? arabic : english;
  const [document, setDocument] = useState(null);
  const [pageCount, setPageCount] = useState(book.pages || 0);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [scale, setScale] = useState(1.35);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const canvasRef = useRef(null);
  const documentRef = useRef(null);
  const renderTaskRef = useRef(null);
  const renderSequence = useRef(0);

  useEffect(() => {
    let alive = true;
    let loadingTask;
    // A canvas can outlive the previous book in React's render pipeline.
    // Clear it so a previous scan cannot flash while the new file loads.
    if (canvasRef.current) {
      canvasRef.current.width = 1;
      canvasRef.current.height = 1;
      canvasRef.current.style.width = '';
      canvasRef.current.style.height = '';
    }
    setDocument(null);
    setPageCount(book.pages || 0);
    setPageNumber(1);
    setPageInput('1');
    setStatus('loading');
    setError('');
    loadPdfjs().then((pdfjs) => {
      if (!alive) return null;
      loadingTask = pdfjs.getDocument({ url: book.pdfUrl });
      return loadingTask.promise;
    }).then((pdf) => {
      if (!alive) {
        pdf?.destroy();
        return;
      }
      documentRef.current = pdf;
      setDocument(pdf);
      setPageCount(pdf.numPages);
      setStatus('ready');
    }).catch((reason) => {
      if (!alive) return;
      setError(reason?.message || t('تعذر فتح ملف PDF', 'The PDF could not be opened'));
      setStatus('error');
    });
    return () => {
      alive = false;
      renderSequence.current += 1;
      renderTaskRef.current?.cancel();
      renderTaskRef.current = null;
      loadingTask?.destroy();
      if (documentRef.current) {
        documentRef.current.destroy();
        documentRef.current = null;
      }
      setDocument(null);
    };
  }, [book.id, book.pdfUrl, attempt]);

  useEffect(() => {
    if (!document || (status !== 'ready' && status !== 'rendering')) return undefined;
    let alive = true;
    const sequence = ++renderSequence.current;
    setStatus('rendering');
    setError('');
    const renderPage = async () => {
      const page = await document.getPage(pageNumber);
      if (!alive || sequence !== renderSequence.current) return;
      const viewport = page.getViewport({ scale });
      const canvas = canvasRef.current;
      if (!canvas) return;
      const outputScale = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(viewport.width * outputScale));
      canvas.height = Math.max(1, Math.floor(viewport.height * outputScale));
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = 'auto';
      const context = canvas.getContext('2d', { alpha: false });
      if (!context) throw new Error(t('تعذر إنشاء مساحة الرسم', 'Canvas is unavailable'));
      const task = page.render({
        canvasContext: context,
        viewport,
        transform: outputScale === 1 ? undefined : [outputScale, 0, 0, outputScale, 0, 0],
      });
      renderTaskRef.current = task;
      await task.promise;
      if (alive && sequence === renderSequence.current) {
        setStatus('ready');
        page.cleanup();
      }
    };
    renderPage().catch((reason) => {
      if (!alive || sequence !== renderSequence.current || reason?.name === 'RenderingCancelledException') return;
      setError(reason?.message || t('تعذر عرض الصفحة', 'This page could not be rendered'));
      setStatus('error');
    });
    return () => {
      alive = false;
      renderTaskRef.current?.cancel();
      renderTaskRef.current = null;
    };
    // Status is deliberately not a dependency: rendering changes it to
    // "rendering" and back without cancelling the active page render.
  }, [document, pageNumber, scale]);

  useEffect(() => { setPageInput(String(pageNumber)); }, [pageNumber]);

  const goToPage = useCallback((value) => {
    const next = clampPage(value, pageCount || book.pages || 1);
    setPageNumber(next);
    setPageInput(String(next));
  }, [pageCount, book.pages]);

  const changePageInput = (event) => {
    setPageInput(event.target.value);
    if (event.target.value && Number(event.target.value) >= 1 && Number(event.target.value) <= pageCount) {
      goToPage(event.target.value);
    }
  };

  const zoom = (direction) => setScale((current) => Math.min(2.5, Math.max(0.65, current + direction * 0.2)));
  const previous = () => goToPage(pageNumber - 1);
  const next = () => goToPage(pageNumber + 1);
  const Arrow = isArabic ? ArrowLeft : ArrowRight;

  return (
    <div className="pdf-reader-page page-enter">
      <div className="pdf-reader-topline">
        <BackButton onClick={() => navigate(`library/${book.id}`)} label={t('رجوع إلى الكتاب', 'Back to book')} />
        <Badge tone="gold"><ShieldCheck size={14} />{t('نسخة ACO', 'ACO edition')}</Badge>
      </div>
      <div className="pdf-reader-heading">
        <div>
          <div className="eyebrow">{t('مكتبة خير أمة', 'KHAIR UMMAH LIBRARY')}</div>
          <h1>{isArabic ? book.titleAr : book.titleEn}</h1>
          <p>{isArabic ? book.authorAr : book.authorEn}</p>
        </div>
        <div className="pdf-reader-heading-actions">
          <a className="button button-secondary" href={book.pdfUrl} download><Download size={16} />{t('تنزيل PDF', 'Download PDF')}</a>
          <a className="button button-secondary" href={book.sourceUrl} target="_blank" rel="noreferrer"><ExternalLink size={15} />{t('المصدر', 'Source')}</a>
        </div>
      </div>

      <div className="pdf-reader-toolbar" aria-label={t('أدوات قارئ PDF', 'PDF reader controls')}>
        <div className="pdf-page-controls">
          <IconButton label={t('الصفحة السابقة', 'Previous page')} onClick={previous} disabled={pageNumber <= 1 || status === 'loading'}><ChevronLeft size={18} /></IconButton>
          <label className="pdf-page-input"><span>{t('صفحة', 'Page')}</span><input type="number" min="1" max={pageCount || book.pages} value={pageInput} onChange={changePageInput} onBlur={() => goToPage(pageInput || pageNumber)} aria-label={t('رقم الصفحة', 'Page number')} /><span dir="ltr">/ {pageCount || book.pages}</span></label>
          <IconButton label={t('الصفحة التالية', 'Next page')} onClick={next} disabled={pageNumber >= (pageCount || book.pages) || status === 'loading'}><ChevronRight size={18} /></IconButton>
        </div>
        <div className="pdf-zoom-controls">
          <IconButton label={t('تصغير', 'Zoom out')} onClick={() => zoom(-1)} disabled={scale <= 0.65}><Minus size={17} /></IconButton>
          <span dir="ltr">{Math.round(scale * 100)}%</span>
          <IconButton label={t('تكبير', 'Zoom in')} onClick={() => zoom(1)} disabled={scale >= 2.5}><Plus size={17} /></IconButton>
          <button type="button" className="text-button" onClick={() => setScale(1.35)}><RotateCcw size={14} />{t('ملء الشاشة', 'Fit')}</button>
        </div>
      </div>

      <div className="pdf-reader-workspace">
        <div className="pdf-canvas-frame">
          {status === 'loading' && <div className="pdf-state" role="status"><LoaderCircle className="spin" size={25} /><strong>{t('جارٍ فتح الكتاب…', 'Opening the book…')}</strong><span>{t('قد تستغرق النسخة المصوّرة بعض الوقت', 'The scanned edition may take a moment to load')}</span></div>}
          {status === 'error' && <div className="pdf-state pdf-state-error" role="alert"><FileText size={27} /><strong>{t('تعذر عرض الكتاب', 'The book could not be displayed')}</strong><p>{error}</p><button type="button" className="button button-primary" onClick={() => setAttempt((value) => value + 1)}><RotateCcw size={15} />{t('إعادة المحاولة', 'Try again')}</button></div>}
          {status === 'rendering' && <div className="pdf-rendering-note" role="status"><LoaderCircle className="spin" size={15} />{t('جارٍ رسم الصفحة…', 'Rendering page…')}</div>}
          <canvas ref={canvasRef} className={`pdf-canvas ${status === 'loading' || status === 'error' || status === 'rendering' ? 'pdf-canvas-hidden' : ''}`} aria-label={t(`صفحة ${pageNumber} من ${book.titleAr}`, `Page ${pageNumber} of ${book.titleEn}`)} />
        </div>
        <aside className="pdf-reader-aside">
          <div className="pdf-aside-card"><BookOpen size={20} /><div><strong>{t('قراءة هادئة', 'A quiet reading space')}</strong><p>{t('استخدم أزرار الصفحات والتكبير للتنقل في النسخة المصوّرة.', 'Use the page and zoom controls to move through the scanned edition.')}</p></div></div>
          <div className="pdf-aside-card"><ShieldCheck size={20} /><div><strong>{t('الطبعة وحقوق المصدر', 'Edition & source rights')}</strong><p>{isArabic ? 'تم فحص صفحة العنوان وبيانات الطبعة، والنسخة متاحة عبر إرشادات Arabic Collections Online.' : 'The title page and edition were inspected; the digitized copy is offered under ACO’s public-domain guidance.'}</p><a href={book.licenseUrl} target="_blank" rel="noreferrer">{t('إرشادات ACO', 'ACO copyright guidance')}<ExternalLink size={13} /></a></div></div>
          <div className="pdf-aside-meta"><span>{t('عدد الصفحات', 'Pages')}</span><strong dir="ltr">{pageCount || book.pages}</strong><span>{t('الصيغة', 'Format')}</span><strong>{isArabic ? 'PDF مصوّر' : 'Scanned PDF'}</strong></div>
        </aside>
      </div>
      <div className="pdf-reader-bottom-nav"><button type="button" className="button button-secondary" onClick={previous} disabled={pageNumber <= 1}><Arrow size={15} />{t('السابق', 'Previous')}</button><span dir="ltr">{pageNumber} / {pageCount || book.pages}</span><button type="button" className="button button-secondary" onClick={next} disabled={pageNumber >= (pageCount || book.pages)}>{t('التالي', 'Next')}<Arrow size={15} /></button></div>
    </div>
  );
}
