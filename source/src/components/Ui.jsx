import React from 'react';
import { X, AlertCircle, LoaderCircle, Search, ArrowLeft, ArrowRight } from 'lucide-react';
import { cx, translate } from '../lib/utils';
import { useApp } from '../lib/store';

export function Logo({ compact = false }) {
  const { settings } = useApp();
  const isArabic = settings.lang === 'ar';
  const name = isArabic ? 'خير أمة' : 'Khair Ummah';
  const direction = isArabic ? 'rtl' : 'ltr';
  return (
    <div className={cx('brand', compact && 'brand-compact')} aria-label={name}>
      {!compact ? <div className="brand-type">
        <strong className="brand-wordmark" lang={settings.lang} dir={direction}>{name}</strong>
        <span>{isArabic ? 'مكتبتك للقرآن والعلم' : 'Qur’an · Sunnah · Knowledge'}</span>
      </div> : <strong className="brand-compact-wordmark" lang={settings.lang} dir={direction}>{name}</strong>}
    </div>
  );
}

export function Pattern({ className = '' }) {
  return (
    <svg className={cx('islamic-pattern', className)} viewBox="0 0 320 180" aria-hidden="true">
      <defs>
        <pattern id="geo-pattern" width="80" height="80" patternUnits="userSpaceOnUse">
          <path d="M40 2 78 40 40 78 2 40Z M40 14 66 40 40 66 14 40Z M2 2 78 78 M78 2 2 78" fill="none" stroke="currentColor" strokeWidth=".8" />
          <circle cx="40" cy="40" r="5" fill="none" stroke="currentColor" strokeWidth=".8" />
        </pattern>
      </defs>
      <rect width="320" height="180" fill="url(#geo-pattern)" />
    </svg>
  );
}

export function IconButton({ label, children, className = '', ...props }) {
  return <button type="button" className={cx('icon-button', className)} aria-label={label} title={label} {...props}>{children}</button>;
}

export function Badge({ children, tone = 'sage', className = '' }) {
  return <span className={cx('badge', `badge-${tone}`, className)}>{children}</span>;
}

export function SectionHeader({ title, subtitle, action, onAction, className = '' }) {
  const { settings } = useApp();
  const Arrow = settings.lang === 'ar' ? ArrowLeft : ArrowRight;
  return (
    <div className={cx('section-header', className)}>
      <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
      {action && <button type="button" className="text-button" onClick={onAction}>{action}<Arrow size={15} /></button>}
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, actions, className = '' }) {
  return (
    <div className={cx('page-header', className)}>
      <div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{description && <p>{description}</p>}</div>
      {actions && <div className="page-header-actions">{actions}</div>}
    </div>
  );
}

export function LoadingState({ label = 'جارٍ التحميل…', className = '' }) {
  return <div className={cx('state-card', 'loading-state', className)} role="status"><Logo compact /><LoaderCircle className="spin" size={22} /><span>{label}</span></div>;
}

export function ErrorState({ message = 'تعذر تحميل المحتوى', onRetry, lang = 'ar' }) {
  const { settings } = useApp();
  const t = (key) => translate(settings.lang, key);
  return (
    <div className="state-card state-error" role="alert">
      <AlertCircle size={23} />
      <div><strong>{message || t('error')}</strong><p>{t('apiError')}</p></div>
      {onRetry && <button type="button" className="button button-small button-secondary" onClick={onRetry}>{t('retry')}</button>}
    </div>
  );
}

export function EmptyState({ icon: Icon = Search, title, description, action }) {
  return <div className="empty-state"><div className="empty-icon"><Icon size={25} /></div><h2>{title}</h2>{description && <p>{description}</p>}{action}</div>;
}

export function Modal({ open, onClose, title, children, className = '' }) {
  const { settings } = useApp();
  const dialogRef = React.useRef(null);
  const closeRef = React.useRef(onClose);
  const previousFocus = React.useRef(null);
  closeRef.current = onClose;

  React.useEffect(() => {
    if (!open) return undefined;
    const dialog = dialogRef.current;
    previousFocus.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const getFocusable = () => dialog ? Array.from(dialog.querySelectorAll(focusableSelector)).filter((element) => element.offsetParent !== null) : [];
    const initialTarget = dialog?.querySelector('[data-autofocus]') || dialog?.querySelector('.modal-body input, .modal-body select, .modal-body textarea, .modal-body a[href], .modal-body button:not([disabled])') || dialog;
    const focusTimer = window.setTimeout(() => initialTarget?.focus?.(), 0);
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== 'Tab' || !dialog) return;
      const focusable = getFocusable();
      if (!focusable.length) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const activeInside = dialog.contains(document.activeElement);
      if (event.shiftKey && (!activeInside || document.activeElement === first)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (!activeInside || document.activeElement === last)) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      if (previousFocus.current?.isConnected) previousFocus.current.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section ref={dialogRef} tabIndex={-1} className={cx('modal', className)} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-header"><h2>{title}</h2><IconButton label={settings.lang === 'ar' ? 'إغلاق' : 'Close'} onClick={onClose}><X size={20} /></IconButton></div>
        <div className="modal-body">{children}</div>
      </section>
    </div>
  );
}

export function Toast({ toast }) {
  if (!toast) return null;
  return <div className={cx('toast', toast.type === 'error' && 'toast-error')} role="status">{toast.message}</div>;
}

export function AyahNumber({ number, small = false }) {
  const { settings } = useApp();
  return <span className={cx('ayah-number', small && 'ayah-number-small')} aria-label={settings.lang === 'ar' ? `الآية ${number}` : `Ayah ${number}`}>{number}</span>;
}

export function BookCover({ book, large = false }) {
  const { settings } = useApp();
  const isArabic = settings.lang === 'ar';
  const palette = ['forest', 'olive', 'gold', 'clay', 'night'][book.titleAr.length % 5];
  if (book.cover) {
    return <div className={cx('book-cover', 'book-cover-photo', large && 'book-cover-large')} aria-hidden="true"><img src={book.cover} alt="" loading={large ? 'eager' : 'lazy'} decoding="async" /><span className="book-cover-photo-label">PDF</span></div>;
  }
  return (
    <div className={cx('book-cover', `cover-${palette}`, large && 'book-cover-large')} aria-hidden="true">
      <Pattern />
      <div className="book-cover-rule" />
      <strong lang={settings.lang} dir={isArabic ? 'rtl' : 'ltr'}>{isArabic ? book.titleAr : book.titleEn}</strong>
      <span lang={settings.lang} dir={isArabic ? 'rtl' : 'ltr'}>{isArabic ? book.authorAr : book.authorEn}</span>
      <div className="book-cover-footer">{isArabic ? 'خير أمة · مكتبة رقمية' : 'Khair Ummah · Digital library'}</div>
    </div>
  );
}

export function BackButton({ onClick, label = 'رجوع' }) {
  const { settings } = useApp();
  const Icon = settings.lang === 'ar' ? ArrowLeft : ArrowRight;
  return <button type="button" className="back-button" onClick={onClick}><Icon size={17} />{label}</button>;
}
