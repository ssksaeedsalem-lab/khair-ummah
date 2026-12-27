import React, { useState } from 'react';
import {
  Home, BookOpen, LibraryBig, MessageSquareText, Sparkles, UsersRound,
  Bookmark, ShieldCheck, Settings, Search, Moon, Sun, Globe2, Menu, X,
  Headphones, ScrollText, ChevronLeft, ChevronRight,
} from 'lucide-react';
import { useApp } from '../lib/store';
import { useScrollReveal } from '../lib/useScrollReveal';
import { cx, translate } from '../lib/utils';
import { IconButton, Logo, Modal, Pattern } from './Ui';

const navItems = [
  { id: 'home', icon: Home, key: 'home' },
  { id: 'quran', icon: BookOpen, key: 'quran' },
  { id: 'tafsir', icon: ScrollText, key: 'tafsir' },
  { id: 'hadith', icon: MessageSquareText, key: 'hadith' },
  { id: 'adhkar', icon: Sparkles, key: 'adhkar' },
  { id: 'library', icon: LibraryBig, key: 'library' },
  { id: 'scholars', icon: UsersRound, key: 'scholars' },
];

const secondaryItems = [
  { id: 'bookmarks', icon: Bookmark, key: 'bookmarks' },
  { id: 'sources', icon: ShieldCheck, key: 'sources' },
  { id: 'settings', icon: Settings, key: 'settings' },
];

function routeRoot(route) {
  return route.split('/')[0] || 'home';
}

export default function Layout({ children }) {
  const { route, navigate, settings, setSettings, searchOpen, setSearchOpen, bookmarks } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const t = (key) => translate(settings.lang, key);
  const root = routeRoot(route);
  useScrollReveal(route);
  const isRtl = settings.lang === 'ar';
  const Chevron = isRtl ? ChevronLeft : ChevronRight;
  const savedCount = Object.values(bookmarks).reduce((sum, list) => sum + (list?.length || 0), 0);

  const go = (id) => { navigate(id); setMenuOpen(false); };
  const toggleTheme = () => setSettings((current) => ({ ...current, theme: current.theme === 'light' ? 'dark' : 'light' }));
  const toggleLang = () => setSettings((current) => ({ ...current, lang: current.lang === 'ar' ? 'en' : 'ar' }));

  const navLink = (item, mobile = false) => {
    const Icon = item.icon;
    const active = root === item.id;
    return (
      <button type="button" key={item.id} className={cx('nav-link', active && 'nav-link-active', mobile && 'mobile-nav-link')} onClick={() => go(item.id)} aria-current={active ? 'page' : undefined}>
        <Icon size={mobile ? 21 : 19} strokeWidth={active ? 2.2 : 1.8} />
        <span>{t(item.key)}</span>
        {item.id === 'bookmarks' && savedCount > 0 && <span className="nav-count">{savedCount}</span>}
      </button>
    );
  };

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label={settings.lang === 'ar' ? 'التنقل الجانبي' : 'Sidebar'}>
        <button type="button" className="brand-button" onClick={() => go('home')}><Logo /></button>
        <div className="sidebar-label">{settings.lang === 'ar' ? 'المكتبة' : 'LIBRARY'}</div>
        <nav className="sidebar-nav" aria-label={settings.lang === 'ar' ? 'التنقل الرئيسي' : 'Main navigation'}>{navItems.map((item) => navLink(item))}</nav>
        <div className="sidebar-label sidebar-label-secondary">{settings.lang === 'ar' ? 'مساحتك' : 'YOUR SPACE'}</div>
        <nav className="sidebar-nav" aria-label={settings.lang === 'ar' ? 'مساحتك' : 'Your space'}>{secondaryItems.map((item) => navLink(item))}</nav>
        <div className="sidebar-bottom">
          <div className="source-mini"><ShieldCheck size={17} /><div><strong>{settings.lang === 'ar' ? 'نص موثق' : 'Verified text'}</strong><span>Tanzil · CC BY 3.0</span></div></div>
          <button type="button" className="sidebar-settings" onClick={() => go('settings')}><Settings size={16} />{t('settings')}</button>
        </div>
      </aside>

      <div className="app-body">
        <header className="topbar">
          <div className="topbar-start">
            <IconButton label={t('menu')} className="mobile-menu-button" onClick={() => setMenuOpen(true)}><Menu size={21} /></IconButton>
            <div className="mobile-brand"><Logo compact /></div>
            <div className="topbar-breadcrumb"><span>{t('home')}</span><Chevron size={13} /><strong>{t(root === 'home' ? 'home' : root)}</strong></div>
          </div>
          <div className="topbar-actions">
            <button type="button" className="search-trigger" aria-label={t('searchShort')} title={t('searchShort')} onClick={() => setSearchOpen(true)}><Search size={17} /><span>{t('searchShort')}</span><kbd>/</kbd></button>
            <IconButton label={settings.theme === 'light' ? t('dark') : t('light')} onClick={toggleTheme}>{settings.theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}</IconButton>
            <button type="button" className="language-button" onClick={toggleLang} title={t('language')} aria-label={t('language')}><Globe2 size={17} /><span>{settings.lang === 'ar' ? 'EN' : 'ع'}</span></button>
            <IconButton label={t('bookmarks')} className="topbar-saved" onClick={() => go('bookmarks')}><Bookmark size={19} />{savedCount > 0 && <span className="saved-dot" />}</IconButton>
          </div>
        </header>
        <main className="main-content" id="main-content">{children}</main>
        <footer className="app-footer"><div className="footer-brand"><Logo compact /><span>{t('footer')}</span></div><button type="button" onClick={() => go('sources')}>{t('sources')}</button><span className="footer-dot">•</span><span>{t('madeWith')}</span></footer>
      </div>

      <nav className="mobile-bottom-nav" aria-label={settings.lang === 'ar' ? 'التنقل السريع' : 'Quick navigation'}>
        {navItems.slice(0, 5).map((item) => navLink(item, true))}
      </nav>

      <Modal open={menuOpen} onClose={() => setMenuOpen(false)} title={t('menu')} className="mobile-menu-modal">
        <div className="mobile-menu-brand"><Logo /><Pattern /></div>
        <nav className="mobile-menu-nav" aria-label={t('menu')}>{[...navItems, ...secondaryItems].map((item) => navLink(item))}</nav>
      </Modal>
    </div>
  );
}
