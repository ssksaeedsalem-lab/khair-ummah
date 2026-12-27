import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle, Bell, BellRing, CalendarDays, Check, Clock3, ExternalLink,
  LoaderCircle, LocateFixed, MapPin, Navigation, RefreshCw,
} from 'lucide-react';
import { useApp } from '../lib/store';
import { cleanPrayerTime, getNextPrayer, getPrayerSchedule, pad2 } from '../lib/prayer';
import { formatDate, readStorage, writeStorage } from '../lib/utils';
import { Badge, PageHeader } from '../components/Ui';

const LOCATION_KEY = 'khair-prayer-location-v1';
const METHOD_KEY = 'khair-prayer-method-v1';
const CACHE_KEY = 'khair-prayer-cache-v1';
const NOTIFY_KEY = 'khair-prayer-notifications-v1';

const PRAYER_ROWS = [
  { key: 'Fajr', ar: 'الفجر', en: 'Fajr' },
  { key: 'Sunrise', ar: 'الشروق', en: 'Sunrise' },
  { key: 'Dhuhr', ar: 'الظهر', en: 'Dhuhr' },
  { key: 'Asr', ar: 'العصر', en: 'Asr' },
  { key: 'Maghrib', ar: 'المغرب', en: 'Maghrib' },
  { key: 'Isha', ar: 'العشاء', en: 'Isha' },
];

const METHODS = [
  { id: 3, ar: 'رابطة العالم الإسلامي', en: 'Muslim World League' },
  { id: 4, ar: 'أم القرى', en: 'Umm al-Qura' },
  { id: 2, ar: 'الجمعية الإسلامية لأمريكا الشمالية', en: 'ISNA' },
  { id: 1, ar: 'جامعة العلوم الإسلامية بكراتشي', en: 'Karachi University' },
  { id: 5, ar: 'الهيئة المصرية للمساحة', en: 'Egyptian Survey Authority' },
];

function validCoordinates(value) {
  if (!value) return false;
  const latitude = Number(value.latitude);
  const longitude = Number(value.longitude);
  return Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
}

function locationErrorText(code, isArabic) {
  if (code === 'denied') return isArabic ? 'تم رفض إذن الموقع. يمكنك إدخال الإحداثيات يدويًا.' : 'Location permission was denied. You can enter coordinates manually.';
  if (code === 'timeout') return isArabic ? 'انتهت مهلة تحديد الموقع. حاول مرة أخرى أو أدخل موقعك يدويًا.' : 'Location detection timed out. Try again or enter your location manually.';
  if (code === 'unsupported') return isArabic ? 'متصفحك لا يدعم تحديد الموقع. يمكنك إدخال موقعك يدويًا.' : 'Your browser does not support geolocation. You can enter your location manually.';
  if (code === 'unavailable') return isArabic ? 'تعذر تحديد موقعك من الجهاز. حاول مرة أخرى أو أدخله يدويًا.' : 'Your device could not determine your location. Try again or enter it manually.';
  if (code === 'invalid') return isArabic ? 'الإحداثيات غير صحيحة.' : 'The coordinates are invalid.';
  return isArabic ? 'تعذر تحديد الموقع. يمكنك إدخاله يدويًا.' : 'Location could not be detected. You can enter it manually.';
}

function countdownText(minutes, isArabic) {
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  if (isArabic) return `${hours ? `${hours} ساعة ` : ''}${remaining} دقيقة`;
  return `${hours ? `${hours}h ` : ''}${remaining}m`;
}

function notificationSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export default function PrayerTimesPage() {
  const { settings, notify } = useApp();
  const isArabic = settings.lang === 'ar';
  const [location, setLocation] = useState(() => {
    const saved = readStorage(LOCATION_KEY, null);
    return validCoordinates(saved) ? saved : null;
  });
  const [method, setMethod] = useState(() => {
    const saved = Number(readStorage(METHOD_KEY, 3));
    return METHODS.some((item) => item.id === saved) ? saved : 3;
  });
  const [cache, setCache] = useState(() => readStorage(CACHE_KEY, null));
  const todayPath = `${pad2(new Date().getDate())}-${pad2(new Date().getMonth() + 1)}-${new Date().getFullYear()}`;
  const cacheMatches = Boolean(
    cache?.timings && typeof cache.timings === 'object'
    && cache.date === todayPath && cache.method === method
    && location && validCoordinates(cache.location)
    && Number(cache.location.latitude) === Number(location.latitude)
    && Number(cache.location.longitude) === Number(location.longitude)
  );
  const timings = cacheMatches ? cache.timings : null;
  const timeZone = cacheMatches ? cache.timeZone || '' : '';
  const [locationError, setLocationError] = useState(null);
  const [locating, setLocating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [manualLat, setManualLat] = useState(() => location ? String(location.latitude) : '');
  const [manualLng, setManualLng] = useState(() => location ? String(location.longitude) : '');
  const [notificationsEnabled, setNotificationsEnabled] = useState(() => readStorage(NOTIFY_KEY, false) === true);
  const [permission, setPermission] = useState(() => notificationSupported() ? window.Notification.permission : 'unsupported');
  const [now, setNow] = useState(() => new Date());
  const requestStarted = useRef(false);
  const requestId = useRef(0);

  const applyLocation = useCallback((value) => {
    const next = { latitude: Number(value.latitude), longitude: Number(value.longitude) };
    if (!validCoordinates(next)) {
      setLocationError('invalid');
      return false;
    }
    setLocation(next);
    setManualLat(String(next.latitude));
    setManualLng(String(next.longitude));
    setLocationError(null);
    writeStorage(LOCATION_KEY, next);
    return true;
  }, []);

  const detectLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationError('unsupported');
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition((position) => {
      applyLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude });
      setLocating(false);
    }, (reason) => {
      setLocationError(reason.code === 1 ? 'denied' : reason.code === 3 ? 'timeout' : reason.code === 2 ? 'unavailable' : 'error');
      setLocating(false);
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 });
  }, [applyLocation]);

  useEffect(() => {
    if (requestStarted.current) return;
    requestStarted.current = true;
    if (!location) detectLocation();
  }, [detectLocation, location]);

  const fetchTimings = useCallback(async (coordinates, calculationMethod) => {
    if (!validCoordinates(coordinates)) return;
    const currentRequest = ++requestId.current;
    const date = new Date();
    const datePath = `${pad2(date.getDate())}-${pad2(date.getMonth() + 1)}-${date.getFullYear()}`;
    const query = new URLSearchParams({
      latitude: String(coordinates.latitude),
      longitude: String(coordinates.longitude),
      method: String(calculationMethod),
    });
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`https://api.aladhan.com/v1/timings/${datePath}?${query.toString()}`);
      const payload = await response.json();
      if (!response.ok || payload.code !== 200 || !payload.data?.timings) throw new Error(`Prayer times HTTP ${response.status}`);
      if (currentRequest !== requestId.current) return;
      const nextTimeZone = payload.data?.meta?.timezone || payload.meta?.timezone || '';
      const nextCache = {
        timings: payload.data.timings,
        timeZone: nextTimeZone,
        location: { latitude: Number(coordinates.latitude), longitude: Number(coordinates.longitude) },
        method: calculationMethod,
        date: datePath,
        updatedAt: Date.now(),
      };
      setCache(nextCache);
      writeStorage(CACHE_KEY, nextCache);
    } catch (reason) {
      if (currentRequest === requestId.current) setError(isArabic ? 'تعذر جلب مواقيت الصلاة. تحقّق من الاتصال وحاول مرة أخرى.' : 'Could not load prayer times. Check your connection and try again.');
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }, [isArabic]);

  useEffect(() => {
    if (location) fetchTimings(location, method);
  }, [location, method, fetchTimings]);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!notificationSupported()) {
      setPermission('unsupported');
      if (notificationsEnabled) {
        setNotificationsEnabled(false);
        writeStorage(NOTIFY_KEY, false);
      }
      return;
    }
    const currentPermission = window.Notification.permission;
    setPermission(currentPermission);
    if (currentPermission !== 'granted' && notificationsEnabled) {
      setNotificationsEnabled(false);
      writeStorage(NOTIFY_KEY, false);
    }
  }, []); // Synchronize a previously saved preference with the browser's current permission.

  const requestNotifications = async () => {
    if (!notificationSupported()) {
      setPermission('unsupported');
      notify(isArabic ? 'متصفحك لا يدعم تنبيهات المتصفح.' : 'Your browser does not support notifications.', 'error');
      return;
    }
    try {
      const result = window.Notification.permission === 'granted' ? 'granted' : await window.Notification.requestPermission();
      setPermission(result);
      const enabled = result === 'granted';
      setNotificationsEnabled(enabled);
      writeStorage(NOTIFY_KEY, enabled);
      notify(enabled
        ? (isArabic ? 'تم تفعيل تنبيهات مواقيت الصلاة.' : 'Prayer time notifications enabled.')
        : (isArabic ? 'لم يتم منح إذن التنبيهات.' : 'Notification permission was not granted.'), enabled ? 'success' : 'error');
    } catch {
      notify(isArabic ? 'تعذر طلب إذن التنبيهات.' : 'Could not request notification permission.', 'error');
    }
  };

  const toggleNotifications = () => {
    if (notificationsEnabled) {
      setNotificationsEnabled(false);
      writeStorage(NOTIFY_KEY, false);
      return;
    }
    requestNotifications();
  };

  useEffect(() => {
    if (!notificationsEnabled || permission !== 'granted' || !timings || !notificationSupported()) return undefined;
    const timers = getPrayerSchedule(timings, new Date(), timeZone).map((item) => {
      const delay = item.delayMinutes * 60000;
      if (delay <= 0 || delay > 2147483647) return null;
      return window.setTimeout(() => {
        try {
          const row = PRAYER_ROWS.find((entry) => entry.key === item.key);
          new window.Notification(isArabic ? `حان وقت صلاة ${row?.ar || item.key}` : `Time for ${row?.en || item.key} prayer`, {
            body: isArabic ? `موعد صلاة ${row?.ar || item.key} ${item.time}${item.tomorrow ? ' غدًا' : ''}.` : `${row?.en || item.key} prayer at ${item.time}${item.tomorrow ? ' tomorrow' : ''}.`,
            icon: new URL('icon.svg', document.baseURI).href,
            tag: `khair-prayer-${item.key}-${item.tomorrow ? 'tomorrow' : 'today'}`,
          });
        } catch {
          notify(isArabic ? 'تعذر عرض التنبيه.' : 'Could not display the notification.', 'error');
        }
      }, delay);
    }).filter(Boolean);
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [notificationsEnabled, permission, timings, timeZone, settings.lang, notify, isArabic]);

  const nextPrayer = getNextPrayer(timings, now, timeZone);
  const nextRow = PRAYER_ROWS.find((row) => row.key === nextPrayer?.key);

  const submitManualLocation = (event) => {
    event.preventDefault();
    applyLocation({ latitude: manualLat, longitude: manualLng });
  };

  return <div className="prayer-page page-enter">
    <PageHeader eyebrow={isArabic ? 'وقتك للصلاة · حسب موقعك' : 'YOUR PRAYER TIME · BY LOCATION'} title={isArabic ? 'مواقيت الصلاة' : 'Prayer times'} description={isArabic ? 'حدّد موقعك تلقائيًا واعرف موعد الصلاة القادمة مع تنبيهات المتصفح.' : 'Detect your location automatically and get the next prayer with browser notifications.'} actions={<Badge tone="sage"><MapPin size={14} />{location ? (isArabic ? 'الموقع محفوظ' : 'Location saved') : (isArabic ? 'الموقع غير محدد' : 'Location not set')}</Badge>} />

    <section className="prayer-next-card content-card">
      <div className="prayer-next-icon"><Clock3 size={25} /></div>
      <div><span className="eyebrow">{isArabic ? 'الصلاة القادمة' : 'NEXT PRAYER'}</span><h2>{nextPrayer ? `${isArabic ? nextRow?.ar : nextRow?.en}${nextPrayer.tomorrow ? (isArabic ? ' · غدًا' : ' · tomorrow') : ''}` : (isArabic ? 'جارٍ حساب المواقيت' : 'Calculating prayer times')}</h2><p>{nextPrayer ? `${nextPrayer.time} · ${countdownText(nextPrayer.delayMinutes, isArabic)}` : (isArabic ? 'سيظهر الموعد بعد تحديد الموقع.' : 'The time will appear after your location is set.')}</p></div>
      {nextPrayer && <Badge tone="gold">{nextPrayer.time}</Badge>}
    </section>

    <div className="prayer-layout">
      <section className="prayer-times-card content-card">
        <div className="section-title-row"><div><h2><CalendarDays size={19} />{formatDate(now, settings.lang)}</h2><p>{timeZone ? (isArabic ? `المنطقة الزمنية: ${timeZone}` : `Time zone: ${timeZone}`) : (isArabic ? 'المواقيت حسب موقعك' : 'Times based on your location')}</p></div><button type="button" className="icon-button" onClick={() => location && fetchTimings(location, method)} disabled={!location || loading} aria-label={isArabic ? 'تحديث المواقيت' : 'Refresh prayer times'}><RefreshCw size={18} className={loading ? 'spin' : ''} /></button></div>
        {error && <div className="prayer-error" role="alert"><AlertCircle size={17} /><span>{error}</span>{location && <button type="button" onClick={() => fetchTimings(location, method)}>{isArabic ? 'إعادة المحاولة' : 'Try again'}</button>}</div>}
        {loading && <div className="prayer-loading" role="status"><LoaderCircle size={18} className="spin" />{isArabic ? 'جارٍ جلب المواقيت…' : 'Loading prayer times…'}</div>}
        <div className="prayer-grid">{PRAYER_ROWS.map((row) => <div className="prayer-time-row" key={row.key}><span>{isArabic ? row.ar : row.en}</span><strong dir="ltr">{cleanPrayerTime(timings?.[row.key]) || '—'}</strong></div>)}</div>
        {!timings && !loading && <p className="prayer-empty-note">{isArabic ? 'حدد موقعك أو أدخله يدويًا لعرض المواقيت.' : 'Set your location or enter it manually to see prayer times.'}</p>}
      </section>

      <aside className="prayer-side-column">
        <section className="prayer-location-card content-card">
          <div className="prayer-card-heading"><MapPin size={20} /><div><h2>{isArabic ? 'موقعك' : 'Your location'}</h2><p>{isArabic ? 'يُستخدم لحساب المواقيت فقط.' : 'Used only to calculate prayer times.'}</p></div></div>
          <button type="button" className="button button-primary full-width" onClick={detectLocation} disabled={locating}>{locating ? <LoaderCircle size={17} className="spin" /> : <LocateFixed size={17} />}{locating ? (isArabic ? 'جارٍ تحديد موقعك…' : 'Detecting your location…') : (isArabic ? 'تحديد موقعي تلقائيًا' : 'Detect my location automatically')}</button>
          {location && <div className="prayer-coordinates" dir="ltr"><Navigation size={14} />{Number(location.latitude).toFixed(3)}, {Number(location.longitude).toFixed(3)}</div>}
          {locationError && <div className="prayer-location-error" role="alert"><AlertCircle size={15} />{locationErrorText(locationError, isArabic)}</div>}
          <details className="prayer-manual"><summary>{isArabic ? 'إدخال الموقع يدويًا' : 'Enter location manually'}</summary><form onSubmit={submitManualLocation}><label><span>{isArabic ? 'خط العرض' : 'Latitude'}</span><input type="number" step="any" min="-90" max="90" value={manualLat} onChange={(event) => setManualLat(event.target.value)} required /></label><label><span>{isArabic ? 'خط الطول' : 'Longitude'}</span><input type="number" step="any" min="-180" max="180" value={manualLng} onChange={(event) => setManualLng(event.target.value)} required /></label><button type="submit" className="button button-secondary full-width"><Check size={16} />{isArabic ? 'حفظ واستخدام الموقع' : 'Save and use location'}</button></form></details>
        </section>

        <section className="prayer-notification-card content-card">
          <div className="prayer-card-heading">{notificationsEnabled ? <BellRing size={20} /> : <Bell size={20} />}<div><h2>{isArabic ? 'تنبيهات الصلاة' : 'Prayer notifications'}</h2><p>{isArabic ? 'تعمل أثناء بقاء الصفحة مفتوحة.' : 'Works while this page stays open.'}</p></div></div>
          <button type="button" className="button button-secondary full-width" onClick={toggleNotifications} disabled={permission === 'unsupported'}>{notificationsEnabled ? <BellRing size={17} /> : <Bell size={17} />}{notificationsEnabled ? (isArabic ? 'إيقاف التنبيهات' : 'Turn off notifications') : (isArabic ? 'تفعيل تنبيهات المواقيت' : 'Enable prayer notifications')}</button>
          {permission === 'denied' && <p className="prayer-permission-note">{isArabic ? 'إذن التنبيهات مرفوض من إعدادات المتصفح.' : 'Notification permission is blocked in browser settings.'}</p>}
        </section>

        <section className="prayer-method-card content-card">
          <label><span>{isArabic ? 'طريقة حساب المواقيت' : 'Calculation method'}</span><select value={method} onChange={(event) => { const value = Number(event.target.value); setMethod(value); writeStorage(METHOD_KEY, value); }}>{METHODS.map((item) => <option key={item.id} value={item.id}>{isArabic ? item.ar : item.en}</option>)}</select></label><p>{isArabic ? 'قد تختلف المواقيت حسب الطريقة والمسجد المحلي.' : 'Times may vary by calculation method and local mosque.'}</p>
        </section>
      </aside>
    </div>
    <p className="prayer-source-note"><Clock3 size={15} />{isArabic ? 'الحساب عبر Aladhan API. راجع مسجدك المحلي للتأكد من الإقامة.' : 'Calculated with Aladhan API. Check your local mosque for iqamah times.'} <a href="https://aladhan.com/prayer-times-api" target="_blank" rel="noreferrer">{isArabic ? 'مصدر الخدمة' : 'Service source'}<ExternalLink size={13} /></a></p>
  </div>;
}
