import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from './store';
import {
  PRAYER_KEYS, PRAYER_METHODS, formatPrayerTime, getPrayerSchedule,
  prayerCountdownSeconds, prayerDatePath, validCoordinates,
} from './prayer';
import { readStorage, writeStorage } from './utils';
import { reversePlace } from './geocoding';

export const LOCATION_KEY = 'khair-prayer-location-v1';
export const METHOD_KEY = 'khair-prayer-method-v1';
export const CACHE_KEY = 'khair-prayer-cache-v1';
export const NOTIFY_KEY = 'khair-prayer-notifications-v1';
export const PLACE_KEY = 'khair-prayer-place-v1';
export const LOCATION_KIND_KEY = 'khair-prayer-location-kind-v1';
export const TIME_FORMAT_KEY = 'khair-prayer-time-format-v1';
export const PRAYER_NOTIFY_KEY = 'khair-prayer-notification-prayers-v1';

const PrayerContext = createContext(null);

function removeStorage(key) {
  try { localStorage.removeItem(key); } catch { /* Storage may be unavailable. */ }
}

function savedLocation() {
  const value = readStorage(LOCATION_KEY, null);
  if (!validCoordinates(value)) return null;
  return { latitude: Number(value.latitude), longitude: Number(value.longitude) };
}

function savedPlace(location) {
  const value = readStorage(PLACE_KEY, null);
  if (!value || !location || Number(value.latitude) !== Number(location.latitude) || Number(value.longitude) !== Number(location.longitude)) return null;
  return value;
}

function savedMethod() {
  const value = Number(readStorage(METHOD_KEY, 3));
  return PRAYER_METHODS.some((item) => item.id === value) ? value : 3;
}

function savedTimeFormat() {
  const value = String(readStorage(TIME_FORMAT_KEY, '24'));
  return value === '12' || value === '24' ? value : '24';
}

function savedPrayerNotifications() {
  const value = readStorage(PRAYER_NOTIFY_KEY, null);
  const next = Object.fromEntries(PRAYER_KEYS.map((key) => [key, true]));
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    PRAYER_KEYS.forEach((key) => { if (typeof value[key] === 'boolean') next[key] = value[key]; });
  }
  return next;
}

export function notificationSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function prayerLocationErrorText(code, isArabic) {
  if (code === 'denied') return isArabic ? 'تم رفض إذن الموقع. يمكنك إدخال الإحداثيات أو البحث عن مدينة.' : 'Location permission was denied. You can enter coordinates or search for a city.';
  if (code === 'timeout') return isArabic ? 'انتهت مهلة تحديد الموقع. حاول مرة أخرى أو ابحث عن موقعك.' : 'Location detection timed out. Try again or search for your location.';
  if (code === 'unsupported') return isArabic ? 'متصفحك لا يدعم تحديد الموقع. يمكنك البحث عن مدينة أو إدخال الإحداثيات.' : 'Your browser does not support geolocation. You can search for a city or enter coordinates.';
  if (code === 'unavailable') return isArabic ? 'تعذر تحديد موقعك من الجهاز. حاول مرة أخرى أو ابحث عن موقعك.' : 'Your device could not determine your location. Try again or search for your location.';
  if (code === 'invalid') return isArabic ? 'الإحداثيات غير صحيحة.' : 'The coordinates are invalid.';
  return isArabic ? 'تعذر تحديد الموقع. يمكنك البحث عنه أو إدخاله يدويًا.' : 'Location could not be detected. You can search for it or enter it manually.';
}

export function prayerErrorText(code, isArabic) {
  if (code === 'invalid') return isArabic ? 'تعذر جلب مواقيت الصلاة. تحقّق من الإحداثيات.' : 'Could not load prayer times. Check the coordinates.';
  return isArabic ? 'تعذر جلب مواقيت الصلاة. تحقّق من الاتصال وحاول مرة أخرى.' : 'Could not load prayer times. Check your connection and try again.';
}

export function PrayerProvider({ children }) {
  const { settings, notify } = useApp();
  const isArabic = settings.lang === 'ar';
  const [location, setLocation] = useState(savedLocation);
  const [place, setPlace] = useState(() => savedPlace(savedLocation()));
  // A reload never triggers a reverse lookup. GPS reverse geocoding is only
  // performed after a new, deliberate GPS result in this session.
  const [locationKind, setLocationKind] = useState('saved');
  const [method, setMethodState] = useState(savedMethod);
  const [timeFormat, setTimeFormatState] = useState(savedTimeFormat);
  const [cache, setCache] = useState(() => readStorage(CACHE_KEY, null));
  const [notificationsEnabled, setNotificationsEnabled] = useState(() => readStorage(NOTIFY_KEY, false) === true);
  const [prayerNotifications, setPrayerNotifications] = useState(savedPrayerNotifications);
  const [permission, setPermission] = useState(() => notificationSupported() ? window.Notification.permission : 'unsupported');
  const [locationError, setLocationError] = useState(null);
  const [locating, setLocating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorCode, setErrorCode] = useState(null);
  const [now, setNow] = useState(() => new Date());
  const requestId = useRef(0);
  const lastRequestKey = useRef('');
  const previousDatePath = useRef(prayerDatePath());
  const autoRequested = useRef(false);
  const locationRef = useRef(location);
  const notified = useRef(new Set());

  useEffect(() => { locationRef.current = location; }, [location]);

  const applyLocation = useCallback((value, metadata = null, kind = 'manual') => {
    const next = { latitude: Number(value?.latitude), longitude: Number(value?.longitude) };
    if (!validCoordinates(next)) {
      setLocationError('invalid');
      return false;
    }
    setLocation(next);
    setLocationKind(kind);
    setLocationError(null);
    setErrorCode(null);
    lastRequestKey.current = '';
    writeStorage(LOCATION_KEY, next);
    writeStorage(LOCATION_KIND_KEY, kind);
    if (metadata) {
      const saved = { ...metadata, ...next };
      setPlace(saved);
      writeStorage(PLACE_KEY, saved);
    } else {
      setPlace(null);
      removeStorage(PLACE_KEY);
    }
    return true;
  }, []);

  const updatePlace = useCallback((value) => {
    if (!value || !location) return;
    const saved = { ...value, latitude: Number(location.latitude), longitude: Number(location.longitude) };
    setPlace(saved);
    writeStorage(PLACE_KEY, saved);
    setLocationKind('reverse');
    writeStorage(LOCATION_KIND_KEY, 'reverse');
  }, [location]);

  const detectLocation = useCallback((automatic = false) => {
    if (!navigator.geolocation) {
      setLocationError('unsupported');
      return;
    }
    if (automatic && locationRef.current) return;
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition((position) => {
      // Do not let an automatic startup request overwrite a manual choice.
      if (automatic && locationRef.current) {
        setLocating(false);
        return;
      }
      applyLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude }, null, 'gps');
      setLocating(false);
    }, (reason) => {
      setLocationError(reason.code === 1 ? 'denied' : reason.code === 3 ? 'timeout' : reason.code === 2 ? 'unavailable' : 'error');
      setLocating(false);
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 });
  }, [applyLocation]);

  useEffect(() => {
    if (autoRequested.current) return;
    autoRequested.current = true;
    if (!location) detectLocation(true);
  }, [detectLocation, location]);

  const fetchTimings = useCallback(async (coordinates, calculationMethod, force = false) => {
    if (!validCoordinates(coordinates)) return;
    const datePath = prayerDatePath();
    const key = `${datePath}:${coordinates.latitude}:${coordinates.longitude}:${calculationMethod}`;
    if (!force && lastRequestKey.current === key) return;
    lastRequestKey.current = key;
    const currentRequest = ++requestId.current;
    const query = new URLSearchParams({
      latitude: String(coordinates.latitude),
      longitude: String(coordinates.longitude),
      method: String(calculationMethod),
    });
    setLoading(true);
    setErrorCode(null);
    try {
      const response = await fetch(`https://api.aladhan.com/v1/timings/${datePath}?${query.toString()}`);
      const payload = await response.json();
      if (!response.ok || payload.code !== 200 || !payload.data?.timings) throw new Error(`Prayer times HTTP ${response.status}`);
      if (currentRequest !== requestId.current) return;
      const nextCache = {
        timings: payload.data.timings,
        timeZone: payload.data?.meta?.timezone || payload.meta?.timezone || '',
        location: { latitude: Number(coordinates.latitude), longitude: Number(coordinates.longitude) },
        method: calculationMethod,
        date: datePath,
        updatedAt: Date.now(),
      };
      setCache(nextCache);
      writeStorage(CACHE_KEY, nextCache);
    } catch {
      if (currentRequest === requestId.current) setErrorCode('network');
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (location) fetchTimings(location, method);
  }, [location, method, fetchTimings]);

  const datePath = prayerDatePath(now);
  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(interval);
  }, []);
  useEffect(() => {
    if (previousDatePath.current !== datePath) {
      previousDatePath.current = datePath;
      if (location) fetchTimings(location, method, true);
    }
  }, [datePath, location, method, fetchTimings]);

  useEffect(() => {
    if (locationKind !== 'gps' || !location) return undefined;
    let cancelled = false;
    reversePlace(location, settings.lang).then((result) => {
      if (!cancelled && result) updatePlace(result);
    });
    return () => { cancelled = true; };
  }, [locationKind, location?.latitude, location?.longitude, settings.lang, updatePlace]);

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
  }, []); // Synchronize a saved preference with the browser's current permission.

  const requestNotifications = useCallback(async () => {
    if (!notificationSupported()) {
      setPermission('unsupported');
      notify(isArabic ? 'متصفحك لا يدعم تنبيهات المتصفح.' : 'Your browser does not support notifications.', 'error');
      return false;
    }
    try {
      const result = window.Notification.permission === 'granted' ? 'granted' : await window.Notification.requestPermission();
      const enabled = result === 'granted';
      setPermission(result);
      setNotificationsEnabled(enabled);
      writeStorage(NOTIFY_KEY, enabled);
      notify(enabled
        ? (isArabic ? 'تم تفعيل تنبيهات مواقيت الصلاة.' : 'Prayer time notifications enabled.')
        : (isArabic ? 'لم يتم منح إذن التنبيهات.' : 'Notification permission was not granted.'), enabled ? 'success' : 'error');
      return enabled;
    } catch {
      notify(isArabic ? 'تعذر طلب إذن التنبيهات.' : 'Could not request notification permission.', 'error');
      return false;
    }
  }, [isArabic, notify]);

  const toggleNotifications = useCallback(() => {
    if (notificationsEnabled) {
      setNotificationsEnabled(false);
      writeStorage(NOTIFY_KEY, false);
      return;
    }
    requestNotifications();
  }, [notificationsEnabled, requestNotifications]);

  const changeMethod = useCallback((value) => {
    const next = Number(value);
    if (!PRAYER_METHODS.some((item) => item.id === next)) return;
    lastRequestKey.current = '';
    setMethodState(next);
    writeStorage(METHOD_KEY, next);
  }, []);

  const changeTimeFormat = useCallback((value) => {
    const next = value === '12' ? '12' : '24';
    setTimeFormatState(next);
    writeStorage(TIME_FORMAT_KEY, next);
  }, []);

  const togglePrayerNotification = useCallback(async (key) => {
    if (!PRAYER_KEYS.includes(key)) return;
    const currentlyEnabled = prayerNotifications[key] !== false;
    if (currentlyEnabled) {
      setPrayerNotifications((current) => {
        const next = { ...current, [key]: false };
        writeStorage(PRAYER_NOTIFY_KEY, next);
        return next;
      });
      return;
    }
    if (!notificationsEnabled || permission !== 'granted') {
      const enabled = await requestNotifications();
      if (!enabled) return;
    }
    setPrayerNotifications((current) => {
      const next = { ...current, [key]: true };
      writeStorage(PRAYER_NOTIFY_KEY, next);
      return next;
    });
  }, [prayerNotifications, notificationsEnabled, permission, requestNotifications]);

  const cacheMatches = Boolean(
    cache?.timings && typeof cache.timings === 'object'
    && cache.date === datePath && cache.method === method
    && location && validCoordinates(cache.location)
    && Number(cache.location.latitude) === Number(location.latitude)
    && Number(cache.location.longitude) === Number(location.longitude)
  );
  const timings = cacheMatches ? cache.timings : null;
  const timeZone = cacheMatches ? cache.timeZone || '' : '';
  const cacheScheduleKey = cacheMatches ? `${datePath}:${method}:${location.latitude}:${location.longitude}:${cache.updatedAt}:${timeZone}` : '';

  useEffect(() => {
    if (!notificationsEnabled || permission !== 'granted' || !cacheMatches || !notificationSupported()) return undefined;
    const currentCache = cache;
    const zone = currentCache.timeZone || '';
    const timers = [];
    getPrayerSchedule(currentCache.timings, new Date(), zone)
      .filter((item) => PRAYER_KEYS.includes(item.key) && prayerNotifications[item.key] !== false)
      .forEach((item) => {
        const delay = prayerCountdownSeconds(item, new Date(), zone) * 1000;
        if (delay <= 0 || delay > 2147483647) return;
        const timer = window.setTimeout(() => {
          const notificationKey = `${currentCache.date}:${item.key}:${item.tomorrow ? 'tomorrow' : 'today'}`;
          if (notified.current.has(notificationKey)) return;
          notified.current.add(notificationKey);
          try {
            const row = { Fajr: ['الفجر', 'Fajr'], Dhuhr: ['الظهر', 'Dhuhr'], Asr: ['العصر', 'Asr'], Maghrib: ['المغرب', 'Maghrib'], Isha: ['العشاء', 'Isha'] }[item.key];
            new window.Notification(isArabic ? `حان وقت صلاة ${row?.[0] || item.key}` : `Time for ${row?.[1] || item.key} prayer`, {
              body: isArabic
                ? `موعد صلاة ${row?.[0] || item.key} ${formatPrayerTime(item.time, timeFormat, settings.lang)}${item.tomorrow ? ' غدًا' : ''}.`
                : `${row?.[1] || item.key} prayer at ${formatPrayerTime(item.time, timeFormat, settings.lang)}${item.tomorrow ? ' tomorrow' : ''}.`,
              icon: new URL('icon.svg', document.baseURI).href,
              tag: `khair-prayer-${item.key}-${item.tomorrow ? 'tomorrow' : 'today'}`,
            });
          } catch {
            notify(isArabic ? 'تعذر عرض التنبيه.' : 'Could not display the notification.', 'error');
          }
        }, delay);
        timers.push(timer);
      });
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [notificationsEnabled, permission, cacheMatches, cacheScheduleKey, prayerNotifications, settings.lang, timeFormat, isArabic, notify]);

  const value = useMemo(() => ({
    location, place, locationKind, applyLocation, updatePlace, detectLocation, locating, locationError,
    method, changeMethod, timeFormat, changeTimeFormat, cache, timings, timeZone, loading, errorCode,
    fetchTimings, now, datePath, notificationsEnabled, toggleNotifications, permission, requestNotifications,
    prayerNotifications, togglePrayerNotification,
  }), [location, place, locationKind, applyLocation, updatePlace, detectLocation, locating, locationError,
    method, changeMethod, timeFormat, changeTimeFormat, cache, timings, timeZone, loading, errorCode,
    fetchTimings, now, datePath, notificationsEnabled, toggleNotifications, permission, requestNotifications,
    prayerNotifications, togglePrayerNotification]);

  return <PrayerContext.Provider value={value}>{children}</PrayerContext.Provider>;
}

export function usePrayer() {
  const context = useContext(PrayerContext);
  if (!context) throw new Error('usePrayer must be used inside PrayerProvider');
  return context;
}
