import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { readStorage, writeStorage } from './utils';
import { calculateReadingStreak, localDateKey } from './prayer';

const AppContext = createContext(null);

function usePersistentState(key, initialValue) {
  const [value, setValue] = useState(() => readStorage(key, initialValue));
  useEffect(() => writeStorage(key, value), [key, value]);
  return [value, setValue];
}

function currentRoute() {
  const raw = window.location.hash.replace(/^#\/?/, '');
  return raw || 'home';
}

export function AppProvider({ children }) {
  const [route, setRoute] = useState(currentRoute);
  const [settings, setSettings] = usePersistentState('jami-settings-v1', { theme: 'light', lang: 'ar', fontSize: 30 });
  const [bookmarks, setBookmarks] = usePersistentState('jami-bookmarks-v1', { quran: [], hadith: [], adhkar: [], tafsir: [] });
  const [lastRead, setLastRead] = usePersistentState('jami-last-read-v1', { surah: 1, ayah: 1, page: 1, updatedAt: null });
  const [history, setHistory] = usePersistentState('jami-history-v1', []);
  const [counters, setCounters] = usePersistentState('jami-counters-v1', {});
  const [quranReading, setQuranReading] = usePersistentState('jami-quran-reading-v1', { days: [] });
  const [toast, setToast] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [quranData, setQuranData] = useState(null);
  const [quranError, setQuranError] = useState(null);
  const [hadithData, setHadithData] = useState({});
  const [adhkarData, setAdhkarData] = useState({});
  const quranPromise = useRef(null);
  const toastTimer = useRef(null);
  const readingStreak = useMemo(() => calculateReadingStreak(quranReading?.days), [quranReading]);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    // Capture the native Android/desktop prompt at app startup. Settings is a
    // route component, so listening only there can miss the one-shot event.
    const onBeforeInstallPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    const onAppInstalled = () => {
      setInstallPrompt(null);
      notify(settings.lang === 'ar' ? 'تم تثبيت خير أمة' : 'Khair Ummah installed', 'success');
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, [notify, settings.lang]);

  const clearInstallPrompt = useCallback(() => setInstallPrompt(null), []);

  const navigate = useCallback((path = 'home') => {
    const clean = String(path).replace(/^\/+/, '').replace(/^#\/?/, '') || 'home';
    if (currentRoute() !== clean) window.location.hash = `/${clean}`;
    setRoute(clean);
    setSearchOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    // Remove the legacy persistent tafsir cache. Tafsir is now session-only
    // because edition rights are not assumed from API availability.
    try { localStorage.removeItem('jami-tafsir-cache-v1'); } catch { /* storage may be unavailable */ }
  }, []);

  useEffect(() => {
    // Remove book bookmarks/history from older versions without affecting
    // Qur’an, hadith, adhkar, or tafsir saved items.
    setBookmarks((current) => {
      const next = { ...(current || {}) };
      delete next.books;
      return next;
    });
    setHistory((current) => (Array.isArray(current) ? current : []).filter((item) => item?.type !== 'book' && item?.type !== 'books'));
  }, [setBookmarks, setHistory]);

  useEffect(() => {
    const onHash = () => setRoute(currentRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    document.documentElement.lang = settings.lang;
    document.documentElement.dir = settings.lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.style.setProperty('--quran-size', `${settings.fontSize}px`);
    document.documentElement.style.colorScheme = settings.theme;
    document.title = settings.lang === 'ar' ? 'خير أمة | Khair Ummah — القرآن والعلم ومواقيت الصلاة' : 'Khair Ummah — Qur’an, Sunnah, Adhkar & Prayer Times';
    const description = document.querySelector('meta[name="description"]');
    if (description) description.content = settings.lang === 'ar' ? 'خير أمة | Khair Ummah — القرآن والتفسير والحديث والأذكار ومواقيت الصلاة.' : 'Khair Ummah — Qur’an, tafsir, hadith, adhkar and prayer times.';
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = settings.theme === 'dark' ? '#292824' : '#f8f4ec';
    const colorScheme = document.querySelector('meta[name="color-scheme"]');
    if (colorScheme) colorScheme.content = settings.theme;
  }, [settings]);

  useEffect(() => {
    const onKey = (event) => {
      const tag = event.target?.tagName?.toLowerCase();
      const typing = tag === 'input' || tag === 'textarea' || event.target?.isContentEditable;
      if (event.key === '/' && !typing) {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const loadQuran = useCallback(async () => {
    if (quranData) return quranData;
    if (quranPromise.current) return quranPromise.current;
    setQuranError(null);
    quranPromise.current = import('../data/quran-full.json')
      .then((module) => {
        const data = module.default || module;
        setQuranData(data);
        return data;
      })
      .catch((error) => {
        setQuranError(error);
        quranPromise.current = null;
        throw error;
      });
    return quranPromise.current;
  }, [quranData]);

  const toggleBookmark = useCallback((type, id) => {
    const key = String(id);
    // Keep the notification outside the state updater: React StrictMode may
    // invoke updaters more than once in development.
    const exists = (bookmarks[type] || []).includes(key);
    notify(exists ? (settings.lang === 'ar' ? 'أُزيل من المحفوظات' : 'Removed from saved items') : (settings.lang === 'ar' ? 'أُضيف إلى المحفوظات' : 'Added to saved items'));
    setBookmarks((current) => {
      const list = current[type] || [];
      const existsNow = list.includes(key);
      return { ...current, [type]: existsNow ? list.filter((item) => item !== key) : [...list, key] };
    });
  }, [bookmarks, notify, setBookmarks, settings.lang]);

  const isBookmarked = useCallback((type, id) => (bookmarks[type] || []).includes(String(id)), [bookmarks]);

  const addHistory = useCallback((item) => {
    setHistory((current) => {
      const entry = { ...item, at: Date.now() };
      const without = current.filter((old) => !(old.type === item.type && old.id === item.id));
      return [entry, ...without].slice(0, 16);
    });
  }, [setHistory]);

  const markQuranReading = useCallback(() => {
    const today = localDateKey();
    setQuranReading((current) => {
      const days = Array.isArray(current?.days) ? current.days : [];
      if (days.includes(today)) return current;
      return { days: [...days, today].sort() };
    });
  }, [setQuranReading]);

  const updateLastRead = useCallback((surah, ayah, page) => {
    const value = { surah: Number(surah), ayah: Number(ayah), page: Number(page) || 1, updatedAt: Date.now() };
    setLastRead(value);
    markQuranReading();
    addHistory({ type: 'quran', id: `${surah}:${ayah}`, title: settings.lang === 'ar' ? `سورة ${surah} • الآية ${ayah}` : `Surah ${surah} · Ayah ${ayah}`, route: `quran/${surah}/${ayah}` });
    return value;
  }, [addHistory, markQuranReading, setLastRead, settings.lang]);

  const incrementCounter = useCallback((id, target = 1) => {
    setCounters((current) => {
      const value = (current[id] || 0) + 1;
      return { ...current, [id]: Math.min(value, target) };
    });
  }, [setCounters]);

  const resetCounter = useCallback((id) => setCounters((current) => ({ ...current, [id]: 0 })), [setCounters]);

  const loadHadith = useCallback(async (collection) => {
    if (!collection?.apiUrl) throw new Error('This collection is an external source link.');
    if (hadithData[collection.id]) return hadithData[collection.id];
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 25000);
    try {
      const response = await fetch(collection.apiUrl, { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      if (!Array.isArray(payload.hadiths)) throw new Error('Invalid hadith response');
      const hadiths = payload.hadiths.filter((item) => item && typeof item.text === 'string' && item.text.trim());
      if (!hadiths.length) throw new Error('The hadith source returned no readable records');
      const value = { ...collection, hadiths, readableCount: hadiths.length, loadedFromApi: true };
      setHadithData((current) => ({ ...current, [collection.id]: value }));
      return value;
    } finally {
      window.clearTimeout(timeout);
    }
  }, [hadithData]);

  const loadAdhkarCategory = useCallback(async (categoryId) => {
    if (adhkarData[categoryId]) return adhkarData[categoryId];
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(`https://www.hisnmuslim.com/api/ar/${categoryId}.json`, { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      const title = Object.keys(payload)[0];
      const rows = title && Array.isArray(payload[title]) ? payload[title] : [];
      const items = rows.filter((row) => row && typeof row.ARABIC_TEXT === 'string' && row.ARABIC_TEXT.trim()).map((row) => ({
        id: `official-${categoryId}-${row.ID}`,
        text: row.ARABIC_TEXT,
        repeat: Number(row.REPEAT) || 1,
        source: `حصن المسلم — ${title} — ${row.ID}`,
        categoryId,
        categoryTitle: title,
        audio: row.AUDIO?.replace(/^http:/, 'https:'),
      }));
      if (!title || !items.length) throw new Error('The adhkar source returned no readable records');
      const value = {
        id: categoryId,
        title,
        items,
        official: true,
      };
      setAdhkarData((current) => ({ ...current, [categoryId]: value }));
      return value;
    } finally {
      window.clearTimeout(timeout);
    }
  }, [adhkarData]);

  const value = useMemo(() => ({
    route, navigate, settings, setSettings, bookmarks, toggleBookmark, isBookmarked,
    lastRead, updateLastRead, history, addHistory, counters, incrementCounter, resetCounter,
    readingStreak, markQuranReading,
    toast, notify, searchOpen, setSearchOpen, quranData, quranError, loadQuran,
    hadithData, loadHadith, adhkarData, loadAdhkarCategory, installPrompt, clearInstallPrompt,
  }), [route, navigate, clearInstallPrompt, settings, setSettings, bookmarks, toggleBookmark, isBookmarked, lastRead, updateLastRead, history, addHistory, counters, incrementCounter, resetCounter, readingStreak, markQuranReading, toast, notify, searchOpen, quranData, quranError, loadQuran, hadithData, loadHadith, adhkarData, loadAdhkarCategory, installPrompt]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}
