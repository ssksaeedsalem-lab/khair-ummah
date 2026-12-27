import React, { useEffect, useRef, useState } from 'react';
import { Settings, Sun, Moon, Globe2, Type, Bell, Download, Trash2, Keyboard, ShieldCheck, Smartphone, Check, X, RotateCcw, ExternalLink } from 'lucide-react';
import { useApp } from '../lib/store';
import { cx, translate } from '../lib/utils';
import { Badge, PageHeader } from '../components/Ui';

export default function SettingsPage() {
  const { settings, setSettings, notify, navigate, installPrompt, clearInstallPrompt } = useApp();
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [isInstalled, setIsInstalled] = useState(() => window.matchMedia('(display-mode: standalone)').matches || Boolean(window.navigator.standalone));

  useEffect(() => {
    const updateInstalled = () => setIsInstalled(window.matchMedia('(display-mode: standalone)').matches || Boolean(window.navigator.standalone));
    const displayMode = window.matchMedia('(display-mode: standalone)');
    window.addEventListener('appinstalled', updateInstalled);
    displayMode.addEventListener?.('change', updateInstalled);
    return () => {
      window.removeEventListener('appinstalled', updateInstalled);
      displayMode.removeEventListener?.('change', updateInstalled);
    };
  }, []);
  const [device] = useState(() => {
    const ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
    if (/Android/.test(ua)) return 'android';
    return 'desktop';
  });
  const [reminderTime, setReminderTime] = useState(() => {
    try { return JSON.parse(localStorage.getItem('jami-reminder-time-v1')) || '07:00'; } catch { return '07:00'; }
  });
  const [reminderEnabled, setReminderEnabled] = useState(() => {
    try { return JSON.parse(localStorage.getItem('jami-reminder-enabled-v1')) || false; } catch { return false; }
  });
  const reminderTimer = useRef(null);
  const t = (key) => translate(settings.lang, key);

  useEffect(() => {
    try { localStorage.setItem('jami-reminder-time-v1', JSON.stringify(reminderTime)); localStorage.setItem('jami-reminder-enabled-v1', JSON.stringify(reminderEnabled)); } catch { /* ignore */ }
  }, [reminderTime, reminderEnabled]);

  useEffect(() => {
    if (!reminderEnabled || !('Notification' in window) || Notification.permission !== 'granted') return undefined;
    let cancelled = false;
    const [hours, minutes] = reminderTime.split(':').map(Number);
    const schedule = () => {
      if (cancelled) return;
      const now = new Date();
      const target = new Date(); target.setHours(hours, minutes, 0, 0);
      if (target <= now) target.setDate(target.getDate() + 1);
      reminderTimer.current = window.setTimeout(() => {
        if (cancelled) return;
        try {
          new Notification(settings.lang === 'ar' ? 'وقت أذكارك في خير أمة' : 'Time for your adhkar in Khair Ummah', {
            body: settings.lang === 'ar' ? 'خذ لحظة هادئة لذكر الله.' : 'Take a quiet moment to remember Allah.',
            icon: new URL('icon.svg', document.baseURI).href,
            tag: 'jami-daily-reminder',
          });
        } catch { /* Some mobile browsers require a service-worker notification. */ }
        schedule();
      }, Math.min(target - now, 2147483647));
    };
    schedule();
    return () => {
      cancelled = true;
      window.clearTimeout(reminderTimer.current);
      reminderTimer.current = null;
    };
  }, [reminderEnabled, reminderTime, settings.lang]);

  const requestReminder = async () => {
    if (!('Notification' in window)) { notify(settings.lang === 'ar' ? 'المتصفح لا يدعم التذكيرات' : 'This browser does not support reminders', 'error'); return; }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') { setReminderEnabled(true); notify(t('notificationsEnabled')); }
    else { setReminderEnabled(false); notify(t('notificationsDenied'), 'error'); }
  };
  const install = async () => {
    if (isInstalled) return;
    if (!installPrompt) {
      setInstallGuideOpen((open) => !open);
      return;
    }
    try {
      await installPrompt.prompt();
      const result = await installPrompt.userChoice;
      clearInstallPrompt();
      if (result.outcome === 'accepted') notify(settings.lang === 'ar' ? 'تم طلب تثبيت خير أمة' : 'Khair Ummah installation requested');
      else setInstallGuideOpen(true);
    } catch {
      clearInstallPrompt();
      setInstallGuideOpen(true);
      notify(settings.lang === 'ar' ? 'تعذر فتح نافذة التثبيت؛ اتبع تعليمات المتصفح.' : 'The install window could not open; follow your browser instructions.', 'error');
    }
  };
  const isAppDataKey = (key) => key.startsWith('jami-') || key.startsWith('khair-prayer-');
  const exportData = () => {
    const data = {};
    Object.keys(localStorage).filter(isAppDataKey).forEach((key) => { try { data[key] = JSON.parse(localStorage.getItem(key)); } catch { data[key] = localStorage.getItem(key); } });
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'jami-data-backup.json'; link.click(); URL.revokeObjectURL(url);
    notify(settings.lang === 'ar' ? 'تم تجهيز نسخة من بياناتك' : 'Your data backup is ready');
  };
  const clearData = () => {
    if (!window.confirm(settings.lang === 'ar' ? 'سيتم مسح المحفوظات والتفضيلات من هذا الجهاز. هل تريد المتابعة؟' : 'This will clear saved items and preferences on this device. Continue?')) return;
    Object.keys(localStorage).filter(isAppDataKey).forEach((key) => localStorage.removeItem(key));
    window.location.reload();
  };
  const installSteps = device === 'ios'
    ? (settings.lang === 'ar'
      ? ['افتح خير أمة في Safari.', 'اضغط زر المشاركة Share.', 'اختر Add to Home Screen / إضافة إلى الشاشة الرئيسية.', 'اضغط Add / إضافة، وفعّل Open as Web App إذا ظهر الخيار.']
      : ['Open Khair Ummah in Safari.', 'Tap the Share button.', 'Choose Add to Home Screen.', 'Tap Add, and enable Open as Web App if offered.'])
    : device === 'android'
      ? (installPrompt
        ? (settings.lang === 'ar'
          ? ['اضغط زر «تثبيت خير أمة».', 'اختر تثبيت في نافذة المتصفح.', 'بعد التثبيت يمكن فتح خير أمة من الشاشة الرئيسية.']
          : ['Tap “Install Khair Ummah”.', 'Choose Install in the browser window.', 'After installation, open Khair Ummah from your home screen.'])
        : (settings.lang === 'ar'
          ? ['افتح خير أمة في Chrome أو متصفح Android المدعوم.', 'اضغط قائمة ⋮ ثم Install app / تثبيت التطبيق.', 'إذا لم يظهر الخيار، تأكد من فتح الموقع عبر HTTPS.']
          : ['Open Khair Ummah in Chrome or a supported Android browser.', 'Open the ⋮ menu and choose Install app.', 'If it is unavailable, make sure the site is served over HTTPS.']))
      : (settings.lang === 'ar'
        ? ['افتح قائمة المتصفح واختر تثبيت التطبيق Install app.', 'أو اضغط أيقونة التثبيت في شريط العنوان إن ظهر.']
        : ['Open your browser menu and choose Install app.', 'Or use the install icon in the address bar, if shown.']);

  return (
    <div className="settings-page page-enter">
      <PageHeader eyebrow={settings.lang === 'ar' ? 'تجربتك، بطريقتك' : 'MAKE IT YOURS'} title={t('settings')} description={settings.lang === 'ar' ? 'المظهر واللغة وحجم الخط والتذكيرات والبيانات.' : 'Appearance, language, text size, reminders, and data.'} />
      <div className="settings-grid">
        <section className="settings-card content-card"><div className="settings-card-heading"><span><Sun size={20} /></span><div><h2>{t('theme')}</h2><p>{settings.lang === 'ar' ? 'اختر المظهر المريح لعينيك' : 'Choose a comfortable reading theme'}</p></div></div><div className="theme-options"><button type="button" className={cx(settings.theme === 'light' && 'active')} onClick={() => setSettings((current) => ({ ...current, theme: 'light' }))}><Sun size={19} /><span>{t('light')}</span>{settings.theme === 'light' && <Check size={15} />}</button><button type="button" className={cx(settings.theme === 'dark' && 'active')} onClick={() => setSettings((current) => ({ ...current, theme: 'dark' }))}><Moon size={19} /><span>{t('dark')}</span>{settings.theme === 'dark' && <Check size={15} />}</button></div></section>
        <section className="settings-card content-card"><div className="settings-card-heading"><span><Globe2 size={20} /></span><div><h2>{settings.lang === 'ar' ? 'لغة الواجهة' : 'Interface language'}</h2><p>{settings.lang === 'ar' ? 'العربية أولاً مع دعم الإنجليزية وRTL/LTR' : 'Arabic first with English and RTL/LTR support'}</p></div></div><div className="language-options"><button type="button" className={cx(settings.lang === 'ar' && 'active')} onClick={() => setSettings((current) => ({ ...current, lang: 'ar' }))}><strong>العربية</strong><span>{settings.lang === 'ar' ? 'RTL · العربية أولًا' : 'RTL · Arabic'}</span></button><button type="button" className={cx(settings.lang === 'en' && 'active')} onClick={() => setSettings((current) => ({ ...current, lang: 'en' }))}><strong>English</strong><span>{settings.lang === 'ar' ? 'LTR · ثانوي' : 'LTR · English'}</span></button></div></section>
        <section className="settings-card content-card settings-font-card"><div className="settings-card-heading"><span><Type size={20} /></span><div><h2>{t('fontSize')}</h2><p>{settings.lang === 'ar' ? 'اضبط حجم نص المصحف بدون تغيير النص' : 'Adjust Mushaf text size without changing the text'}</p></div><Badge tone="gold">{settings.fontSize}px</Badge></div><input className="font-slider" type="range" min="22" max="48" step="2" value={settings.fontSize} aria-label={t('fontSize')} aria-valuetext={`${settings.fontSize}px`} onChange={(event) => setSettings((current) => ({ ...current, fontSize: Number(event.target.value) }))} /><div className="font-slider-labels"><span>22px</span><span dir="rtl" lang="ar" style={{ fontSize: `${Math.max(22, settings.fontSize)}px` }}>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</span><span>48px</span></div></section>
        <section className="settings-card content-card"><div className="settings-card-heading"><span><Bell size={20} /></span><div><h2>{t('notifications')}</h2><p>{t('notificationsNote')}</p></div></div><label className="reminder-time"><span>{settings.lang === 'ar' ? 'وقت التذكير اليومي' : 'Daily reminder time'}</span><input type="time" value={reminderTime} onChange={(event) => setReminderTime(event.target.value)} /></label><button type="button" className={cx('button button-secondary full-width', reminderEnabled && 'is-saved')} onClick={reminderEnabled ? () => setReminderEnabled(false) : requestReminder}>{reminderEnabled ? <><Check size={16} />{t('notificationsEnabled')}</> : <><Bell size={16} />{t('enableNotifications')}</>}</button><p className="settings-footnote">{settings.lang === 'ar' ? 'قد تحتاج إلى إبقاء التطبيق مفتوحًا؛ إشعارات الخلفية الكاملة تحتاج خدمة Push.' : 'You may need to keep the app open; full background notifications require Push.'}</p></section>
        <section className="settings-card content-card install-card"><div className="settings-card-heading"><span><Smartphone size={20} /></span><div><h2>{t('pwa')}</h2><p>{t('installNote')}</p></div></div><button type="button" className="button button-primary full-width install-button" onClick={install} aria-expanded={installGuideOpen} disabled={isInstalled}><Download size={16} />{isInstalled ? t('installed') : t('installKhairUmmah')}</button>{installGuideOpen && <div className="install-guide" role="status"><strong>{settings.lang === 'ar' ? 'خطوات التثبيت على جهازك' : 'Installation steps for your device'}</strong><ol>{installSteps.map((step) => <li key={step}>{step}</li>)}</ol><p>{settings.lang === 'ar' ? 'يحتاج التثبيت إلى HTTPS. على iPhone لا يظهر beforeinstallprompt؛ استخدم تعليمات Safari أعلاه.' : 'Installation requires HTTPS. iPhone does not fire beforeinstallprompt; use the Safari steps above.'}</p></div>}<div className="offline-note"><ShieldCheck size={15} />{settings.lang === 'ar' ? 'النص المحلي والعمل دون اتصال بعد تحميل التطبيق؛ تلاوات MP3Quran والتفاسير الخارجية تحتاج اتصالًا ولا تُعدّ متاحة دون اتصال.' : 'Local text and the app shell work offline after caching; MP3Quran audio and external tafsir require a connection and are not promised offline.'}</div></section>
        <section className="settings-card content-card"><div className="settings-card-heading"><span><Keyboard size={20} /></span><div><h2>{t('shortcuts')}</h2><p>{settings.lang === 'ar' ? 'تنقل أسرع من لوحة المفاتيح' : 'Move faster from your keyboard'}</p></div></div><div className="shortcut-list"><div><span>{t('shortcutSearch')}</span><kbd>/</kbd></div><div><span>{t('shortcutClose')}</span><kbd>Esc</kbd></div></div></section>
        <section className="settings-card content-card settings-data-card"><div className="settings-card-heading"><span><ShieldCheck size={20} /></span><div><h2>{settings.lang === 'ar' ? 'بياناتك على جهازك' : 'Your data on this device'}</h2><p>{t('privacy')}</p></div></div><div className="data-actions"><button type="button" className="button button-secondary" onClick={exportData}><Download size={16} />{settings.lang === 'ar' ? 'تصدير نسخة احتياطية' : 'Export backup'}</button><button type="button" className="button button-danger" onClick={clearData}><Trash2 size={16} />{t('clear')}</button></div></section>
      </div>
      <div className="settings-about"><div><strong>{settings.lang === 'ar' ? 'خير أمة · Khair Ummah' : 'Khair Ummah'}</strong><span>{settings.lang === 'ar' ? 'إصدار الويب 1.0' : 'Web edition 1.0'}</span></div><button type="button" className="text-button" onClick={() => navigate('sources')}>{t('methodology')}<ExternalLink size={14} /></button></div>
    </div>
  );
}
