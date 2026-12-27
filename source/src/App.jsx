import React from 'react';
import { useApp } from './lib/store';
import { translate } from './lib/utils';
import Layout from './components/Layout';
import { Modal, Toast } from './components/Ui';
import HomePage from './pages/HomePage';
import QuranPage from './pages/QuranPage';
import TafsirPage from './pages/TafsirPage';
import HadithPage from './pages/HadithPage';
import AdhkarPage from './pages/AdhkarPage';
import MultipliedAdhkarPage from './pages/MultipliedAdhkarPage';
import PrayerTimesPage from './pages/PrayerTimesPage';
import ScholarsPage from './pages/ScholarsPage';
import BookmarksPage from './pages/BookmarksPage';
import SourcesPage from './pages/SourcesPage';
import SettingsPage from './pages/SettingsPage';
import SearchPage from './pages/SearchPage';

function NotFound() {
  const { settings, navigate } = useApp();
  return <div className="not-found"><span>404</span><h1>{settings.lang === 'ar' ? 'الصفحة غير موجودة' : 'Page not found'}</h1><p>{settings.lang === 'ar' ? 'ربما تغيّر الرابط أو أن القسم غير متاح.' : 'The link may have changed or the section is unavailable.'}</p><button type="button" className="button button-primary" onClick={() => navigate('home')}>{settings.lang === 'ar' ? 'العودة للرئيسية' : 'Back home'}</button></div>;
}

export default function App() {
  const { route, settings, searchOpen, setSearchOpen, toast } = useApp();
  const root = route.split('/')[0] || 'home';
  const pages = {
    home: <HomePage />, quran: <QuranPage />, tafsir: <TafsirPage />, hadith: <HadithPage />,
    adhkar: route.split('/')[1] === 'multiplied' ? <MultipliedAdhkarPage /> : <AdhkarPage />, prayer: <PrayerTimesPage />, scholars: <ScholarsPage />,
    bookmarks: <BookmarksPage />, sources: <SourcesPage />, settings: <SettingsPage />,
    search: <SearchPage />,
  };
  return (
    <Layout>
      {pages[root] || <NotFound />}
      <Modal open={searchOpen} onClose={() => setSearchOpen(false)} title={translate(settings.lang, 'globalSearch')} className="global-search-modal">
        <SearchPage modal onClose={() => setSearchOpen(false)} />
      </Modal>
      <Toast toast={toast} />
    </Layout>
  );
}
