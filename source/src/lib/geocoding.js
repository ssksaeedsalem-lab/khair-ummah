import { normalizeArabicCompact, readStorage, writeStorage } from './utils';
import { validCoordinates } from './prayer';

export const PHOTON_BASE = 'https://photon.komoot.io';
export const PLACE_CACHE_KEY = 'khair-place-cache-v1';

// A small offline gazetteer. It is intentionally not presented as a complete
// worldwide directory; Photon is used only after an explicit search submit.
export const LOCAL_PLACES = [
  ['al-ain', 'العين', 'Al Ain', 'أبو ظبي', 'Abu Dhabi', 'الإمارات', 'United Arab Emirates', 24.1302, 55.8009],
  ['dubai', 'دبي', 'Dubai', 'دبي', 'Dubai', 'الإمارات', 'United Arab Emirates', 25.2048, 55.2708],
  ['abudhabi', 'أبوظبي', 'Abu Dhabi', 'أبوظبي', 'Abu Dhabi', 'الإمارات', 'United Arab Emirates', 24.4539, 54.3773],
  ['sharjah', 'الشارقة', 'Sharjah', 'الشارقة', 'Sharjah', 'الإمارات', 'United Arab Emirates', 25.3463, 55.4209],
  ['ajman', 'عجمان', 'Ajman', 'عجمان', 'Ajman', 'الإمارات', 'United Arab Emirates', 25.4052, 55.5136],
  ['makkah', 'مكة المكرمة', 'Makkah', 'مكة', 'Makkah', 'السعودية', 'Saudi Arabia', 21.3891, 39.8579],
  ['madinah', 'المدينة المنورة', 'Madinah', 'المدينة', 'Madinah', 'السعودية', 'Saudi Arabia', 24.4672, 39.6111],
  ['jeddah', 'جدة', 'Jeddah', 'مكة', 'Makkah', 'السعودية', 'Saudi Arabia', 21.4858, 39.1925],
  ['riyadh', 'الرياض', 'Riyadh', 'الرياض', 'Riyadh', 'السعودية', 'Saudi Arabia', 24.7136, 46.6753],
  ['cairo', 'القاهرة', 'Cairo', 'القاهرة', 'Cairo', 'مصر', 'Egypt', 30.0444, 31.2357],
  ['alexandria', 'الإسكندرية', 'Alexandria', 'الإسكندرية', 'Alexandria', 'مصر', 'Egypt', 31.2001, 29.9187],
  ['istanbul', 'إسطنبول', 'Istanbul', 'إسطنبول', 'Istanbul', 'تركيا', 'Türkiye', 41.0082, 28.9784],
  ['london', 'لندن', 'London', 'إنجلترا', 'England', 'المملكة المتحدة', 'United Kingdom', 51.5074, -0.1278],
  ['paris', 'باريس', 'Paris', 'إيل دو فرانس', 'Île-de-France', 'فرنسا', 'France', 48.8566, 2.3522],
  ['new-york', 'نيويورك', 'New York', 'نيويورك', 'New York', 'الولايات المتحدة', 'United States', 40.7128, -74.0060],
  ['karachi', 'كراتشي', 'Karachi', 'السند', 'Sindh', 'باكستان', 'Pakistan', 24.8607, 67.0011],
  ['lahore', 'لاهور', 'Lahore', 'البنجاب', 'Punjab', 'باكستان', 'Pakistan', 31.5204, 74.3587],
  ['kualalumpur', 'كوالالمبور', 'Kuala Lumpur', 'كوالالمبور', 'Kuala Lumpur', 'ماليزيا', 'Malaysia', 3.1390, 101.6869],
  ['jakarta', 'جاكرتا', 'Jakarta', 'جاوة', 'Java', 'إندونيسيا', 'Indonesia', -6.2088, 106.8456],
].map(([id, cityAr, cityEn, stateAr, stateEn, countryAr, countryEn, latitude, longitude]) => ({
  id: `local-${id}`,
  names: { ar: cityAr, en: cityEn },
  city: { ar: cityAr, en: cityEn },
  state: { ar: stateAr, en: stateEn },
  country: { ar: countryAr, en: countryEn },
  latitude, longitude,
  source: 'local',
}));

function localized(value, lang) {
  if (value && typeof value === 'object') return value[lang] || value.en || value.ar || '';
  return value || '';
}

export function placeName(place, lang = 'en') {
  return localized(place?.names, lang) || localized(place?.name, lang) || localized(place?.city, lang) || '';
}

export function placeLabel(place, lang = 'en') {
  if (!place) return '';
  const name = placeName(place, lang);
  const city = localized(place?.city, lang);
  const state = localized(place?.state, lang);
  const country = localized(place?.country, lang);
  const parts = [name === city ? '' : name, city, state, country].filter(Boolean);
  return [...new Set(parts)].join(lang === 'ar' ? '، ' : ', ') || name;
}

function localSearchText(place) {
  return normalizeArabicCompact([
    placeName(place, 'ar'), placeName(place, 'en'),
    localized(place.city, 'ar'), localized(place.city, 'en'),
    localized(place.state, 'ar'), localized(place.state, 'en'),
    localized(place.country, 'ar'), localized(place.country, 'en'),
  ].join(' '));
}

export function searchLocalPlaces(query) {
  const normalized = normalizeArabicCompact(query);
  if (!normalized) return [];
  return LOCAL_PLACES.filter((place) => localSearchText(place).includes(normalized));
}

function cacheRead() {
  const value = readStorage(PLACE_CACHE_KEY, {});
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function cacheKey(kind, value, lang) {
  return `${kind}:${normalizeArabicCompact(value)}:${lang === 'ar' ? 'ar' : 'en'}`;
}

function coordinateKey(coordinates) {
  return `${Number(coordinates.latitude).toFixed(5)},${Number(coordinates.longitude).toFixed(5)}`;
}

function cacheGet(key) {
  const entry = cacheRead()[key];
  if (!entry || !entry.expires || entry.expires < Date.now()) return null;
  return entry.value;
}

function cacheSet(key, value, days = 7) {
  const cache = cacheRead();
  // Keep the small local cache bounded; it is a convenience, not a database.
  const keys = Object.keys(cache).slice(-39);
  const next = {};
  keys.forEach((oldKey) => { next[oldKey] = cache[oldKey]; });
  next[key] = { value, expires: Date.now() + days * 86400000 };
  writeStorage(PLACE_CACHE_KEY, next);
}

function mapPhotonFeature(feature, lang) {
  const properties = feature?.properties || {};
  const [longitude, latitude] = feature?.geometry?.coordinates || [];
  const coordinates = { latitude: Number(latitude), longitude: Number(longitude) };
  if (!validCoordinates(coordinates)) return null;
  const name = properties.name || properties.city || properties.country;
  if (!name) return null;
  const names = lang === 'ar' ? { ar: name } : { en: name };
  return {
    id: `photon-${properties.osm_type || 'place'}-${properties.osm_id || `${latitude},${longitude}`}`,
    names,
    name,
    city: properties.city || properties.name || '',
    state: properties.state || '',
    country: properties.country || '',
    countryCode: properties.countrycode || '',
    ...coordinates,
    source: 'photon',
  };
}

// Photon's public instance asks for reasonable use. A shared queue also keeps
// search and reverse lookups from being sent in a burst by this application.
let requestQueue = Promise.resolve();
let lastRequestAt = 0;

async function requestJson(url) {
  const run = async () => {
    const wait = Math.max(0, 1100 - (Date.now() - lastRequestAt));
    if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
    lastRequestAt = Date.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error(`Geocoding HTTP ${response.status}`);
      return await response.json();
    } finally {
      clearTimeout(timeout);
    }
  };
  const result = requestQueue.then(run, run);
  requestQueue = result.catch(() => {});
  return result;
}

function mergePlaces(...groups) {
  const seen = new Set();
  return groups.flat().filter((place) => {
    if (!place || !validCoordinates(place)) return false;
    const key = `${placeName(place, 'en')}|${Number(place.latitude).toFixed(3)}|${Number(place.longitude).toFixed(3)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export async function searchPlaces(query, lang = 'en') {
  const local = searchLocalPlaces(query);
  if (!String(query || '').trim()) return { places: [], error: null, fromCache: false };
  const normalizedQuery = normalizeArabicCompact(query);
  const exactLocal = local.filter((place) => [
    placeName(place, 'ar'), placeName(place, 'en'),
    localized(place.country, 'ar'), localized(place.country, 'en'),
  ].some((value) => normalizeArabicCompact(value) === normalizedQuery));
  // Exact gazetteer matches are offline-first and need no third-party request.
  if (exactLocal.length) return { places: exactLocal, error: null, fromCache: false };
  const key = cacheKey('search', query, lang);
  const cached = cacheGet(key);
  if (cached) return { places: cached, error: null, fromCache: true };
  try {
    const params = new URLSearchParams({ q: String(query).trim(), limit: '6', lang: lang === 'ar' ? 'ar' : 'en' });
    const payload = await requestJson(`${PHOTON_BASE}/api/?${params.toString()}`);
    const remote = (Array.isArray(payload?.features) ? payload.features : []).map((feature) => mapPhotonFeature(feature, lang)).filter(Boolean);
    const places = mergePlaces(local, remote);
    cacheSet(key, places);
    return { places, error: null, fromCache: false };
  } catch {
    // Local results remain useful offline and do not pretend to be remote results.
    return { places: local, error: 'unavailable', fromCache: false };
  }
}

export async function reversePlace(coordinates, lang = 'en') {
  if (!validCoordinates(coordinates)) return null;
  const key = `reverse:${coordinateKey(coordinates)}:${lang === 'ar' ? 'ar' : 'en'}`;
  const cached = cacheGet(key);
  if (cached) return cached;
  try {
    const params = new URLSearchParams({
      lat: String(coordinates.latitude), lon: String(coordinates.longitude),
      lang: lang === 'ar' ? 'ar' : 'en',
    });
    const payload = await requestJson(`${PHOTON_BASE}/reverse?${params.toString()}`);
    const place = mapPhotonFeature(payload?.features?.[0], lang);
    if (place) cacheSet(key, place, 30);
    return place;
  } catch {
    return null;
  }
}
