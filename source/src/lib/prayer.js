export const PRAYER_KEYS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

export const PRAYER_ROWS = [
  { key: 'Fajr', ar: 'الفجر', en: 'Fajr' },
  { key: 'Sunrise', ar: 'الشروق', en: 'Sunrise' },
  { key: 'Dhuhr', ar: 'الظهر', en: 'Dhuhr' },
  { key: 'Asr', ar: 'العصر', en: 'Asr' },
  { key: 'Maghrib', ar: 'المغرب', en: 'Maghrib' },
  { key: 'Isha', ar: 'العشاء', en: 'Isha' },
];

export const PRAYER_METHODS = [
  { id: 3, ar: 'رابطة العالم الإسلامي', en: 'Muslim World League' },
  { id: 4, ar: 'أم القرى', en: 'Umm al-Qura' },
  { id: 2, ar: 'الجمعية الإسلامية لأمريكا الشمالية', en: 'ISNA' },
  { id: 1, ar: 'جامعة العلوم الإسلامية بكراتشي', en: 'Karachi University' },
  { id: 5, ar: 'الهيئة المصرية للمساحة', en: 'Egyptian Survey Authority' },
];

const DAY_MS = 86400000;

export function pad2(value) {
  return String(value).padStart(2, '0');
}

export function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function isDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function utcForDateKey(value) {
  const [year, month, day] = value.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

/**
 * A reading day is counted once per local calendar day. The current streak
 * can end yesterday until the reader opens Qur’an again today.
 */
export function calculateReadingStreak(days, today = new Date()) {
  const uniqueDays = [...new Set((Array.isArray(days) ? days : []).filter(isDateKey))].sort();
  const daySet = new Set(uniqueDays);
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!daySet.has(localDateKey(cursor))) cursor.setDate(cursor.getDate() - 1);

  let current = 0;
  while (daySet.has(localDateKey(cursor))) {
    current += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  let longest = 0;
  let run = 0;
  let previous = null;
  uniqueDays.forEach((day) => {
    run = previous && utcForDateKey(day) - utcForDateKey(previous) === DAY_MS ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  });

  return { current, longest };
}

export function timeToMinutes(value) {
  const match = String(value || '').match(/(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

export function cleanPrayerTime(value) {
  return String(value || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
}

export function minutesInTimeZone(date, timeZone) {
  if (!timeZone) return date.getHours() * 60 + date.getMinutes();
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(date);
    const hour = Number(parts.find((part) => part.type === 'hour')?.value);
    const minute = Number(parts.find((part) => part.type === 'minute')?.value);
    if (Number.isFinite(hour) && Number.isFinite(minute)) return (hour % 24) * 60 + minute;
  } catch {
    // Fall back to the device timezone if the API supplied an unknown zone.
  }
  return date.getHours() * 60 + date.getMinutes();
}

/**
 * Returns upcoming prayers in the location's timezone. The final Fajr entry
 * is tomorrow when all of today's prayers have passed.
 */
export function getPrayerSchedule(timings, now = new Date(), timeZone) {
  if (!timings) return [];
  const current = minutesInTimeZone(now, timeZone);
  const today = PRAYER_KEYS.map((key) => ({
    key,
    time: cleanPrayerTime(timings[key]),
    minutes: timeToMinutes(timings[key]),
  })).filter((item) => item.minutes !== null && item.minutes > current).map((item) => ({
    ...item,
    delayMinutes: item.minutes - current,
    tomorrow: false,
  }));

  const fajrMinutes = timeToMinutes(timings.Fajr);
  const tomorrow = fajrMinutes === null ? [] : [{
    key: 'Fajr',
    time: cleanPrayerTime(timings.Fajr),
    minutes: fajrMinutes,
    delayMinutes: 1440 - current + fajrMinutes,
    tomorrow: true,
  }];

  return [...today, ...tomorrow].sort((a, b) => a.delayMinutes - b.delayMinutes);
}

export function getNextPrayer(timings, now = new Date(), timeZone) {
  return getPrayerSchedule(timings, now, timeZone)[0] || null;
}

/** All six display rows, including Sunrise. Next-prayer logic remains separate. */
export function getPrayerRows(timings) {
  if (!timings) return PRAYER_ROWS.map((row) => ({ ...row, time: '', minutes: null }));
  return PRAYER_ROWS.map((row) => ({
    ...row,
    time: cleanPrayerTime(timings[row.key]),
    minutes: timeToMinutes(timings[row.key]),
  }));
}

export function validCoordinates(value) {
  if (!value) return false;
  const latitude = Number(value.latitude);
  const longitude = Number(value.longitude);
  return Number.isFinite(latitude) && Number.isFinite(longitude)
    && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
}

export function prayerDatePath(date = new Date()) {
  return `${pad2(date.getDate())}-${pad2(date.getMonth() + 1)}-${date.getFullYear()}`;
}

/** Format the API's 24-hour value without changing the underlying timing. */
export function formatPrayerTime(value, format = '24', lang = 'ar') {
  const clean = cleanPrayerTime(value);
  const match = clean.match(/^(\d{1,2}):(\d{2})/);
  if (format !== '12' || !match) return clean;
  const hours = Number(match[1]);
  const minutes = match[2];
  if (hours > 23 || Number(minutes) > 59) return clean;
  const suffix = hours < 12 ? (lang === 'ar' ? 'ص' : 'AM') : (lang === 'ar' ? 'م' : 'PM');
  const hour = hours % 12 || 12;
  return `${hour}:${minutes} ${suffix}`;
}

export function secondsInTimeZone(date, timeZone) {
  if (!timeZone) return date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds();
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    }).formatToParts(date);
    const hour = Number(parts.find((part) => part.type === 'hour')?.value);
    const minute = Number(parts.find((part) => part.type === 'minute')?.value);
    const second = Number(parts.find((part) => part.type === 'second')?.value);
    if ([hour, minute, second].every(Number.isFinite)) return (hour % 24) * 3600 + minute * 60 + second;
  } catch {
    // Use the device zone if the API supplied an unknown zone.
  }
  return date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds();
}

/** Seconds until a schedule row, including tomorrow's Fajr. */
export function prayerCountdownSeconds(item, now = new Date(), timeZone) {
  if (!item || item.minutes === null || item.minutes === undefined) return null;
  const current = secondsInTimeZone(now, timeZone);
  const target = item.minutes * 60 + (item.tomorrow ? DAY_MS / 1000 : 0);
  return Math.max(0, target - current);
}

export function formatCountdown(totalSeconds, lang = 'ar') {
  const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  if (lang === 'ar') {
    return `${hours ? `${hours} س ` : ''}${minutes} د ${remainder} ث`;
  }
  return `${hours ? `${hours}h ` : ''}${minutes}m ${remainder}s`;
}
