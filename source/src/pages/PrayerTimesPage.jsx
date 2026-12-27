import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle, Bell, BellOff, BellRing, CalendarDays, Check, Clock3,
  ExternalLink, LoaderCircle, LocateFixed, MapPin, Navigation, RefreshCw, Search,
} from 'lucide-react';
import { useApp } from '../lib/store';
import { usePrayer, prayerErrorText, prayerLocationErrorText } from '../lib/prayer-store';
import {
  PRAYER_KEYS, PRAYER_METHODS, PRAYER_ROWS, cleanPrayerTime, formatCountdown,
  formatPrayerTime, getNextPrayer, getPrayerRows, prayerCountdownSeconds,
} from '../lib/prayer';
import { formatDate } from '../lib/utils';
import { placeLabel, placeName, searchPlaces } from '../lib/geocoding';
import { Badge, PageHeader } from '../components/Ui';

function coordinatesOf(value) {
  if (!value) return null;
  const latitude = Number(value.latitude);
  const longitude = Number(value.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  return { latitude, longitude };
}

export default function PrayerTimesPage() {
  const { settings, notify, navigate } = useApp();
  const isArabic = settings.lang === 'ar';
  const {
    location, place, applyLocation, detectLocation, locating, locationError,
    method, changeMethod, timeFormat, changeTimeFormat, cache, timings, timeZone,
    loading, errorCode, fetchTimings, now, notificationsEnabled, toggleNotifications,
    permission, prayerNotifications, togglePrayerNotification,
  } = usePrayer();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [manualLat, setManualLat] = useState(() => location ? String(location.latitude) : '');
  const [manualLng, setManualLng] = useState(() => location ? String(location.longitude) : '');
  const searchId = useRef(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  useEffect(() => {
    if (location) {
      setManualLat(String(location.latitude));
      setManualLng(String(location.longitude));
    }
  }, [location?.latitude, location?.longitude]);
  useEffect(() => { setResults([]); setSearchError(false); }, [query]);

  const displayPlace = place || (location ? {
    names: { ar: 'موقعي الحالي', en: 'Current location' },
    latitude: location.latitude, longitude: location.longitude,
  } : null);
  const rows = getPrayerRows(timings);
  const nextPrayer = timings ? getNextPrayer(timings, now, timeZone) : null;
  const nextRow = nextPrayer ? PRAYER_ROWS.find((row) => row.key === nextPrayer.key) : null;
  const remaining = prayerCountdownSeconds(nextPrayer, now, timeZone);

  const retry = useCallback(() => {
    if (location) fetchTimings(location, method, true);
  }, [location, method, fetchTimings]);

  const doSearch = useCallback(async (event) => {
    event.preventDefault();
    if (!String(query || '').trim()) { setSearchError(true); return; }
    const current = ++searchId.current;
    setSearching(true);
    setSearchError(false);
    const response = await searchPlaces(query, settings.lang);
    if (!mounted.current || current !== searchId.current) return;
    setResults(response.places);
    setSearchError(response.error === 'unavailable');
    setSearching(false);
  }, [query, settings.lang]);

  const choosePlace = useCallback((result) => {
    if (!applyLocation(result, result, 'search')) return;
    setResults([]);
    setQuery('');
    notify(isArabic ? `تم اختيار ${placeName(result, settings.lang)}.` : `${placeName(result, settings.lang)} selected.`, 'success');
  }, [applyLocation, isArabic, notify, settings.lang]);

  const submitManualLocation = useCallback((event) => {
    event.preventDefault();
    const coordinates = coordinatesOf({ latitude: manualLat, longitude: manualLng });
    if (!coordinates) return;
    applyLocation(coordinates, {
      names: { ar: 'موقع مخصص', en: 'Custom location' },
      latitude: coordinates.latitude, longitude: coordinates.longitude,
    }, 'manual');
    notify(isArabic ? 'تم حفظ الموقع اليدوي.' : 'Custom location saved.', 'success');
  }, [manualLat, manualLng, applyLocation, isArabic, notify]);

  return <div className="prayer-page page-enter">
    <PageHeader eyebrow={isArabic ? 'وقتك للصلاة · حسب موقعك' : 'YOUR PRAYER TIME · BY LOCATION'} title={isArabic ? 'مواقيت الصلاة' : 'Prayer times'} description={isArabic ? 'ابحث عن مكانك أو حدده تلقائيًا، واختر طريقة الحساب وتنبيهات كل صلاة.' : 'Search for your place or detect it automatically, then choose a calculation method and per-prayer alerts.'} actions={<Badge tone="sage"><MapPin size={14} />{location ? (isArabic ? 'الموقع محفوظ' : 'Location saved') : (isArabic ? 'الموقع غير محدد' : 'Location not set')}</Badge>} />

    <section className="prayer-next-card content-card">
      <div className="prayer-next-icon"><Clock3 size={25} /></div>
      <div><span className="eyebrow">{isArabic ? 'الصلاة القادمة' : 'NEXT PRAYER'}</span><h2>{nextPrayer ? `${isArabic ? nextRow?.ar : nextRow?.en}${nextPrayer.tomorrow ? (isArabic ? ' · غدًا' : ' · tomorrow') : ''}` : (isArabic ? 'حدّد موقعك لعرض الصلاة القادمة' : 'Choose your location to see the next prayer')}</h2><p>{nextPrayer ? `${formatPrayerTime(nextPrayer.time, timeFormat, settings.lang)} · ${formatCountdown(remaining, settings.lang)}` : (isArabic ? 'يمكنك البحث عن مدينة أو إدخال الإحداثيات.' : 'You can search for a city or enter coordinates.')}</p></div>
      {nextPrayer && <Badge tone="gold">{formatPrayerTime(nextPrayer.time, timeFormat, settings.lang)}</Badge>}
    </section>

    <div className="prayer-layout">
      <section className="prayer-times-card content-card">
        <div className="section-title-row"><div><h2><CalendarDays size={19} />{formatDate(now, settings.lang)}</h2><p>{timeZone ? (isArabic ? `المنطقة الزمنية: ${timeZone}` : `Time zone: ${timeZone}`) : (isArabic ? 'المواقيت حسب موقعك' : 'Times based on your location')}</p></div><button type="button" className="icon-button" onClick={retry} disabled={!location || loading} aria-label={isArabic ? 'تحديث المواقيت' : 'Refresh prayer times'}><RefreshCw size={18} className={loading ? 'spin' : ''} /></button></div>
        {errorCode && <div className="prayer-error" role="alert"><AlertCircle size={17} /><span>{prayerErrorText(errorCode, isArabic)}</span>{location && <button type="button" onClick={retry}>{isArabic ? 'إعادة المحاولة' : 'Try again'}</button>}</div>}
        {loading && <div className="prayer-loading" role="status"><LoaderCircle size={18} className="spin" />{isArabic ? 'جارٍ جلب المواقيت…' : 'Loading prayer times…'}</div>}
        <div className="prayer-grid">{rows.map((row) => <div className="prayer-time-row" key={row.key}><span>{isArabic ? row.ar : row.en}</span><strong dir="ltr">{row.time ? formatPrayerTime(row.time, timeFormat, settings.lang) : '—'}</strong>{PRAYER_KEYS.includes(row.key) && <button type="button" className={`prayer-row-alert ${prayerNotifications[row.key] === false ? 'muted' : ''}`} aria-pressed={prayerNotifications[row.key] !== false} aria-label={`${isArabic ? 'تنبيه' : 'Notify'} ${isArabic ? row.ar : row.en}`} onClick={() => togglePrayerNotification(row.key)}>{prayerNotifications[row.key] === false ? <BellOff size={15} /> : <Bell size={15} />}</button>}</div>)}</div>
        {!timings && !loading && <p className="prayer-empty-note">{isArabic ? 'حدد موقعك أو ادخله يدويًا لعرض المواقيت.' : 'Set your location or enter it manually to see prayer times.'}</p>}
        <div className="prayer-time-format"><span>{isArabic ? 'صيغة العرض' : 'Display format'}</span><div className="time-format-switch" role="group" aria-label={isArabic ? 'صيغة الوقت' : 'Time format'}><button type="button" className={timeFormat === '24' ? 'active' : ''} aria-pressed={timeFormat === '24'} onClick={() => changeTimeFormat('24')}>24-hour</button><button type="button" className={timeFormat === '12' ? 'active' : ''} aria-pressed={timeFormat === '12'} onClick={() => changeTimeFormat('12')}>12-hour</button></div></div>
      </section>

      <aside className="prayer-side-column">
        <section className="prayer-location-card content-card">
          <div className="prayer-card-heading"><MapPin size={20} /><div><h2>{isArabic ? 'موقعك' : 'Your location'}</h2><p>{displayPlace ? placeLabel(displayPlace, settings.lang) : (isArabic ? 'يُستخدم لحساب المواقيت فقط.' : 'Used only to calculate prayer times.')}</p></div></div>
          <button type="button" className="button button-primary full-width" onClick={() => detectLocation(false)} disabled={locating}>{locating ? <LoaderCircle size={17} className="spin" /> : <LocateFixed size={17} />}{locating ? (isArabic ? 'جارٍ تحديد موقعك…' : 'Detecting your location…') : (isArabic ? 'تحديد موقعي تلقائيًا' : 'Detect my location automatically')}</button>
          {location && <div className="prayer-coordinates" dir="ltr"><Navigation size={14} />{Number(location.latitude).toFixed(3)}, {Number(location.longitude).toFixed(3)}</div>}
          {locationError && <div className="prayer-location-error" role="alert"><AlertCircle size={15} />{prayerLocationErrorText(locationError, isArabic)}</div>}
          <form className="prayer-place-search" onSubmit={doSearch} role="search"><label htmlFor="prayer-place-search">{isArabic ? 'البحث عن مدينة أو دولة أو مكان' : 'Search city, country or place'}</label><div><Search size={15} /><input id="prayer-place-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={isArabic ? 'مثال: العين أو الإمارات' : 'e.g. Al Ain or UAE'} autoComplete="off" /><button type="submit" className="button button-secondary button-small" disabled={searching}>{searching ? (isArabic ? 'جارٍ البحث…' : 'Searching…') : (isArabic ? 'بحث' : 'Search')}</button></div></form>
          {results.length > 0 && <ul className="place-search-results">{results.map((result) => <li key={result.id}><button type="button" onClick={() => choosePlace(result)}><strong>{placeName(result, settings.lang)}</strong><span>{placeLabel(result, settings.lang)}</span></button></li>)}</ul>}
          {searchError && <p className="prayer-location-error" role="alert">{isArabic ? 'تعذر البحث. حاول مرة أخرى أو أدخل الإحداثيات.' : 'Search is unavailable. Try again or enter coordinates.'}</p>}
          <details className="prayer-manual"><summary>{isArabic ? 'إدخال الموقع يدويًا' : 'Enter location manually'}</summary><form onSubmit={submitManualLocation}><label><span>{isArabic ? 'Latitude' : 'Latitude'}</span><input aria-label={isArabic ? 'Latitude' : 'Latitude'} type="number" step="any" min="-90" max="90" value={manualLat} onChange={(event) => setManualLat(event.target.value)} required /></label><label><span>{isArabic ? 'Longitude' : 'Longitude'}</span><input aria-label={isArabic ? 'Longitude' : 'Longitude'} type="number" step="any" min="-180" max="180" value={manualLng} onChange={(event) => setManualLng(event.target.value)} required /></label><button type="submit" className="button button-secondary full-width"><Check size={16} />{isArabic ? 'حفظ واستخدام الموقع' : 'Save and use location'}</button></form></details>
          <p className="geocoding-attribution"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a> · Photon</p>
        </section>

        <section className="prayer-notification-card content-card">
          <div className="prayer-card-heading">{notificationsEnabled ? <BellRing size={20} /> : <Bell size={20} />}<div><h2>{isArabic ? 'تنبيهات الصلاة' : 'Prayer notifications'}</h2><p>{isArabic ? 'تعمل أثناء بقاء الصفحة مفتوحة، ويمكنك اختيار الصلوات.' : 'Works while this page stays open; choose individual prayers.'}</p></div></div>
          <button type="button" className="button button-secondary full-width" onClick={toggleNotifications} disabled={permission === 'unsupported'}>{notificationsEnabled ? <BellRing size={17} /> : <Bell size={17} />}{notificationsEnabled ? (isArabic ? 'إيقاف التنبيهات' : 'Turn off notifications') : (isArabic ? 'تفعيل تنبيهات المواقيت' : 'Enable prayer notifications')}</button>
          {permission === 'denied' && <p className="prayer-permission-note">{isArabic ? 'إذن التنبيهات مرفوض من إعدادات المتصفح.' : 'Notification permission is blocked in browser settings.'}</p>}
          <div className="prayer-alert-preferences"><span>{isArabic ? 'الصلوات المفعّلة' : 'Enabled prayers'}</span>{PRAYER_KEYS.map((key) => { const row = PRAYER_ROWS.find((item) => item.key === key); return <button type="button" key={key} className={prayerNotifications[key] !== false ? 'active' : ''} aria-pressed={prayerNotifications[key] !== false} onClick={() => togglePrayerNotification(key)}>{isArabic ? row.ar : row.en}</button>; })}</div>
        </section>

        <section className="prayer-method-card content-card">
          <label><span>{isArabic ? 'طريقة حساب المواقيت' : 'Calculation method'}</span><select value={method} onChange={(event) => changeMethod(event.target.value)}>{PRAYER_METHODS.map((item) => <option key={item.id} value={item.id}>{isArabic ? item.ar : item.en}</option>)}</select></label><p>{isArabic ? 'قد تختلف المواقيت حسب الطريقة والمسجد المحلي.' : 'Times may vary by calculation method and local mosque.'}</p>
        </section>
      </aside>
    </div>
    <p className="prayer-source-note"><Clock3 size={15} />{isArabic ? 'الحساب عبر Aladhan API. راجع مسجدك المحلي للتأكد من الإقامة.' : 'Calculated with Aladhan API. Check your local mosque for iqamah times.'} <a href="https://aladhan.com/prayer-times-api" target="_blank" rel="noreferrer">{isArabic ? 'مصدر الخدمة' : 'Service source'}<ExternalLink size={13} /></a></p>
  </div>;
}
