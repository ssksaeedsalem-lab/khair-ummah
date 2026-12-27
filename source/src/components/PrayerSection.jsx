import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell, BellOff, Clock3, LocateFixed, MapPin, RefreshCw, Search,
} from 'lucide-react';
import { useApp } from '../lib/store';
import { usePrayer, prayerErrorText, prayerLocationErrorText } from '../lib/prayer-store';
import {
  PRAYER_KEYS, PRAYER_METHODS, PRAYER_ROWS, formatCountdown, formatPrayerTime,
  getNextPrayer, getPrayerRows, prayerCountdownSeconds,
} from '../lib/prayer';
import { placeLabel, placeName, searchPlaces } from '../lib/geocoding';

function coordinatesOf(value) {
  if (!value) return null;
  const latitude = Number(value.latitude);
  const longitude = Number(value.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  return { latitude, longitude };
}

export default function PrayerSection() {
  const { settings, navigate, notify } = useApp();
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
  const [manualOpen, setManualOpen] = useState(false);
  const [manualLatitude, setManualLatitude] = useState(location ? String(location.latitude) : '');
  const [manualLongitude, setManualLongitude] = useState(location ? String(location.longitude) : '');
  const searchId = useRef(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  useEffect(() => {
    if (location) {
      setManualLatitude(String(location.latitude));
      setManualLongitude(String(location.longitude));
    }
  }, [location?.latitude, location?.longitude]);

  const displayPlace = place || (location ? {
    names: { ar: 'موقعي الحالي', en: 'Current location' },
    latitude: location.latitude, longitude: location.longitude,
  } : null);
  const rows = getPrayerRows(timings);
  const next = timings ? getNextPrayer(timings, now, timeZone) : null;
  const nextRow = next ? PRAYER_ROWS.find((row) => row.key === next.key) : null;
  const remaining = prayerCountdownSeconds(next, now, timeZone);

  const doSearch = useCallback(async (event) => {
    event?.preventDefault();
    if (!String(query || '').trim()) {
      setSearchError(true);
      return;
    }
    const current = ++searchId.current;
    setSearching(true);
    setSearchError(false);
    const response = await searchPlaces(query, settings.lang);
    if (!mounted.current || current !== searchId.current) return;
    setResults(response.places);
    setSearchError(response.error === 'unavailable');
    setSearching(false);
  }, [query, settings.lang]);

  useEffect(() => {
    setResults([]);
    setSearchError(false);
  }, [query]);

  const choosePlace = useCallback((result) => {
    if (!applyLocation(result, result, 'search')) return;
    setResults([]);
    setQuery('');
    setManualOpen(false);
    notify(isArabic ? `تم اختيار ${placeName(result, settings.lang)}.` : `${placeName(result, settings.lang)} selected.`, 'success');
  }, [applyLocation, isArabic, notify, settings.lang]);

  const saveManual = useCallback((event) => {
    event.preventDefault();
    const coordinates = coordinatesOf({ latitude: manualLatitude, longitude: manualLongitude });
    if (!coordinates) {
      setSearchError(true);
      return;
    }
    applyLocation(coordinates, {
      names: { ar: 'موقع مخصص', en: 'Custom location' },
      latitude: coordinates.latitude, longitude: coordinates.longitude,
    }, 'manual');
    setManualOpen(false);
    notify(isArabic ? 'تم حفظ الموقع اليدوي.' : 'Custom location saved.', 'success');
  }, [manualLatitude, manualLongitude, applyLocation, isArabic, notify]);

  const retry = useCallback(() => {
    if (location) fetchTimings(location, method, true);
  }, [location, method, fetchTimings]);

  return (
    <section id="prayer-times" className="homepage-prayer content-card" aria-labelledby="homepage-prayer-title">
      <div className="prayer-section-heading">
        <div>
          <span className="eyebrow">{isArabic ? 'مواقيت يومك' : 'Your daily prayer times'}</span>
          <h2 id="homepage-prayer-title">{isArabic ? 'مواقيت الصلاة' : 'Prayer times'}</h2>
          <p>{isArabic ? 'ست صفوف واضحة، مع الصلاة القادمة وعدّادها حسب موقعك.' : 'Six clear rows, with the next prayer and countdown for your location.'}</p>
        </div>
        <button type="button" className="text-button accent" onClick={() => navigate('prayer')}>{isArabic ? 'عرض التفاصيل' : 'View details'} <span aria-hidden="true">←</span></button>
      </div>

      <div className="prayer-location-bar">
        <div className="prayer-location-name">
          <span className="icon-badge" aria-hidden="true"><MapPin size={18} /></span>
          <div>
            <strong>{displayPlace ? placeLabel(displayPlace, settings.lang) : (isArabic ? 'تحديد موقعك' : 'Set your location')}</strong>
            <small className="prayer-coordinates" dir="ltr">{location ? `${Number(location.latitude).toFixed(4)}, ${Number(location.longitude).toFixed(4)}` : (isArabic ? 'ابحث عن مدينة أو دولة أو استخدم موقعك' : 'Search a city, country or place, or use your location')}</small>
          </div>
        </div>
        <div className="prayer-location-actions">
          <button className="button button-secondary button-small" type="button" onClick={() => detectLocation(false)} disabled={locating}>
            <LocateFixed size={15} /> {locating ? (isArabic ? 'جارٍ التحديد…' : 'Locating…') : (isArabic ? 'استخدم موقعي' : 'Use my location')}
          </button>
          <button className="button button-secondary button-small" type="button" aria-expanded={manualOpen} aria-controls="homepage-manual-location" onClick={() => setManualOpen((value) => !value)}>
            {isArabic ? 'إدخال يدوي' : 'Enter manually'}
          </button>
        </div>
      </div>

      {locationError && <p className="prayer-location-error inline-message error" role="alert">{prayerLocationErrorText(locationError, isArabic)}</p>}

      {manualOpen && (
        <form id="homepage-manual-location" className="manual-location-form" onSubmit={saveManual}>
          <div><label htmlFor="homepage-manual-latitude">{isArabic ? 'خط العرض' : 'Latitude'}</label><input id="homepage-manual-latitude" type="number" step="any" min="-90" max="90" inputMode="decimal" value={manualLatitude} onChange={(event) => setManualLatitude(event.target.value)} placeholder="24.1302" required /></div>
          <div><label htmlFor="homepage-manual-longitude">{isArabic ? 'خط الطول' : 'Longitude'}</label><input id="homepage-manual-longitude" type="number" step="any" min="-180" max="180" inputMode="decimal" value={manualLongitude} onChange={(event) => setManualLongitude(event.target.value)} placeholder="55.8009" required /></div>
          <button className="button button-secondary button-small" type="submit">{isArabic ? 'حفظ الموقع' : 'Save location'}</button>
        </form>
      )}

      <form className="place-search-form" onSubmit={doSearch} role="search">
        <Search size={17} aria-hidden="true" />
        <label className="sr-only" htmlFor="homepage-place-search">{isArabic ? 'البحث عن مدينة أو دولة' : 'Search for a city or country'}</label>
        <input id="homepage-place-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={isArabic ? 'ابحث باسم مدينة أو دولة…' : 'Search city, country or place…'} autoComplete="off" />
        <button className="button button-secondary button-small" type="submit" disabled={searching}>{searching ? (isArabic ? 'جارٍ البحث…' : 'Searching…') : (isArabic ? 'بحث' : 'Search')}</button>
      </form>
      {results.length > 0 && <ul className="place-search-results" aria-label={isArabic ? 'نتائج البحث' : 'Search results'}>{results.map((result) => <li key={result.id}><button type="button" onClick={() => choosePlace(result)}><strong>{placeName(result, settings.lang)}</strong><span>{placeLabel(result, settings.lang)}</span></button></li>)}</ul>}
      {searchError && <p className="inline-message error" role="alert">{isArabic ? 'تعذر الاتصال بخدمة البحث. يمكنك المحاولة مرة أخرى أو إدخال الإحداثيات يدويًا.' : 'Place search is unavailable. Try again or enter coordinates manually.'}</p>}
      <p className="geocoding-attribution"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a> · {isArabic ? 'بحث عند الطلب فقط' : 'Search only when you request it'}</p>

      <div className="prayer-preferences-row">
        <label>{isArabic ? 'طريقة الحساب' : 'Calculation method'}
          <select value={method} onChange={(event) => changeMethod(event.target.value)}>
            {PRAYER_METHODS.map((item) => <option key={item.id} value={item.id}>{isArabic ? item.ar : item.en}</option>)}
          </select>
        </label>
        <div className="time-format-switch" role="group" aria-label={isArabic ? 'صيغة الوقت' : 'Time format'}>
          <button type="button" className={timeFormat === '24' ? 'active' : ''} aria-pressed={timeFormat === '24'} onClick={() => changeTimeFormat('24')}>24</button>
          <button type="button" className={timeFormat === '12' ? 'active' : ''} aria-pressed={timeFormat === '12'} onClick={() => changeTimeFormat('12')}>12</button>
        </div>
      </div>

      <div className="prayer-list-header">
        <div><h3>{isArabic ? 'مواقيت اليوم' : "Today's timings"}</h3><p>{timings ? (isArabic ? `المنطقة الزمنية: ${timeZone || '—'}` : `Time zone: ${timeZone || '—'}`) : (isArabic ? 'ستظهر المواقيت بعد تحديد الموقع' : 'Times appear after you choose a location')}</p></div>
        {location && <button type="button" className="icon-button" onClick={retry} disabled={loading} aria-label={isArabic ? 'تحديث المواقيت' : 'Refresh prayer times'} title={isArabic ? 'تحديث' : 'Refresh'}><RefreshCw size={17} className={loading ? 'spin' : ''} /></button>}
      </div>

      {errorCode && <div className="prayer-error inline-message error" role="alert"><span>{prayerErrorText(errorCode, isArabic)}</span>{location && <button type="button" className="text-button" onClick={retry}>{isArabic ? 'إعادة المحاولة' : 'Try again'}</button>}</div>}
      {loading && !timings && <p className="prayer-loading inline-message" role="status">{isArabic ? 'جارٍ جلب مواقيت الصلاة…' : 'Loading prayer times…'}</p>}

      <ul className="prayer-times-list">
        {rows.map((row) => {
          const rowNext = Boolean(next && next.key === row.key && next.time === row.time);
          return <li key={row.key} className={`prayer-row ${rowNext ? 'next-prayer' : ''}`}>
            <div className="prayer-row-name"><span className="prayer-dot" aria-hidden="true" /><div><strong>{isArabic ? row.ar : row.en}</strong>{rowNext && <span className="next-label">{isArabic ? `الصلاة القادمة${next.tomorrow ? ' · غدًا' : ''}` : `Next prayer${next.tomorrow ? ' · tomorrow' : ''}`}</span>}</div></div>
            <time className="prayer-time" dir="ltr">{row.time ? formatPrayerTime(row.time, timeFormat, settings.lang) : '—'}</time>
            <div className="prayer-row-countdown">
              {rowNext && remaining !== null && <span>{isArabic ? 'بعد' : 'In'} <strong>{formatCountdown(remaining, settings.lang)}</strong></span>}
              {PRAYER_KEYS.includes(row.key) && <button type="button" className={`prayer-bell ${prayerNotifications[row.key] === false ? 'muted' : ''}`} aria-pressed={prayerNotifications[row.key] !== false} aria-label={`${isArabic ? 'تنبيه' : 'Notify'} ${isArabic ? row.ar : row.en}`} title={isArabic ? 'تنبيه هذه الصلاة' : 'Notify for this prayer'} onClick={() => togglePrayerNotification(row.key)}>{prayerNotifications[row.key] === false ? <BellOff size={16} /> : <Bell size={16} />}</button>}
            </div>
          </li>;
        })}
      </ul>

      <div className="next-prayer-banner">
        <div><span className="eyebrow">{isArabic ? 'الصلاة القادمة' : 'Next prayer'}</span><strong>{next ? `${isArabic ? nextRow?.ar : nextRow?.en || next.key}${next.tomorrow ? (isArabic ? ' · غدًا' : ' · tomorrow') : ''}` : (isArabic ? 'حدّد موقعك' : 'Choose your location')}</strong></div>
        {remaining !== null ? <strong className="countdown" dir="ltr">{formatCountdown(remaining, settings.lang)}</strong> : <button type="button" className="button button-secondary button-small" onClick={() => navigate('prayer')}>{isArabic ? 'إعداد الموقع' : 'Set location'}</button>}
      </div>

      <div className="prayer-notification-row">
        <div><strong>{isArabic ? 'تنبيهات المتصفح' : 'Browser notifications'}</strong><small>{isArabic ? 'يمكنك تفعيل كل صلاة على حدة؛ تعمل أثناء بقاء التطبيق مفتوحًا.' : 'Choose each prayer independently; shown while the app stays open.'}</small></div>
        <button className={`switch ${notificationsEnabled ? 'on' : ''}`} type="button" role="switch" aria-checked={notificationsEnabled} aria-label={isArabic ? 'تفعيل تنبيهات الصلاة' : 'Enable prayer notifications'} onClick={toggleNotifications} disabled={permission === 'unsupported'}><span /></button>
      </div>
      <p className="prayer-source-note">{isArabic ? 'المواقيت عبر Aladhan · بحث الأماكن: OpenStreetMap / Photon' : 'Times via Aladhan · place search: OpenStreetMap / Photon'}</p>
    </section>
  );
}
