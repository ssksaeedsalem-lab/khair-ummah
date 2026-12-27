import { test, expect } from '@playwright/test';
import assert from 'node:assert/strict';
import {
  calculateReadingStreak, cleanPrayerTime, getNextPrayer, getPrayerSchedule,
  localDateKey, timeToMinutes,
} from '../src/lib/prayer.js';

const timings = {
  Fajr: '05:00', Sunrise: '06:30', Dhuhr: '12:00 (EET)',
  Asr: '15:30', Maghrib: '17:30', Isha: '19:00',
};

function prayerPayload(zone = 'UTC', values = timings) {
  return { code: 200, data: { timings: values, meta: { timezone: zone } } };
}

function useEnglish() {
  return { theme: 'light', lang: 'en', fontSize: 30 };
}

async function seedEnglish(page) {
  await page.addInitScript((settings) => {
    localStorage.setItem('jami-settings-v1', JSON.stringify(settings));
  }, useEnglish());
}

async function seedLocation(page, method = 3) {
  await seedEnglish(page);
  await page.addInitScript((calculationMethod) => {
    localStorage.setItem('khair-prayer-location-v1', JSON.stringify({ latitude: 25.2048, longitude: 55.2708 }));
    localStorage.setItem('khair-prayer-method-v1', JSON.stringify(calculationMethod));
  }, method);
}

async function mockGeolocation(page, mode) {
  await page.addInitScript((outcome) => {
    const geolocation = outcome === 'unsupported' ? undefined : {
      getCurrentPosition(success, error) {
        if (outcome === 'success') {
          success({ coords: { latitude: 25.2048, longitude: 55.2708 } });
          return;
        }
        const codes = { denied: 1, unavailable: 2, timeout: 3, error: 0 };
        error({ code: codes[outcome] });
      },
    };
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: geolocation });
  }, mode);
}

async function mockNotification(page, result = 'granted') {
  await page.addInitScript((permissionResult) => {
    window.__testNotifications = [];
    class MockNotification {
      static permission = 'default';
      constructor(title, options) {
        window.__testNotifications.push({ title, options });
      }
      static async requestPermission() {
        this.permission = permissionResult;
        return permissionResult;
      }
    }
    Object.defineProperty(window, 'Notification', { configurable: true, value: MockNotification });
  }, result);
}

test('reading streaks count local days once and retain the longest run', () => {
  const today = new Date(2026, 11, 26, 12);
  assert.equal(localDateKey(today), '2026-12-26');
  assert.deepEqual(calculateReadingStreak([
    '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-26', 'invalid', '2026-02-30',
  ], today), { current: 3, longest: 3 });
  assert.deepEqual(calculateReadingStreak(['2026-12-24', '2026-12-25', '2026-12-26'], new Date(2026, 11, 27)), { current: 3, longest: 3 });
  assert.deepEqual(calculateReadingStreak(['2026-12-24', '2026-12-25', '2026-12-26'], new Date(2026, 11, 28)), { current: 0, longest: 3 });
  assert.deepEqual(calculateReadingStreak(['2026-12-20', '2026-12-21', '2026-12-25', '2026-12-26'], today), { current: 2, longest: 2 });
});

test('prayer schedule parsing finds upcoming prayers and tomorrow Fajr', () => {
  assert.equal(timeToMinutes('05:40 (EET)'), 340);
  assert.equal(timeToMinutes('24:00'), null);
  assert.equal(cleanPrayerTime('12:00 (EET)'), '12:00');
  const now = new Date('2026-12-26T10:00:00Z');
  const schedule = getPrayerSchedule(timings, now, 'Africa/Cairo');
  assert.deepEqual(schedule.map((item) => [item.key, item.tomorrow]), [
    ['Asr', false], ['Maghrib', false], ['Isha', false], ['Fajr', true],
  ]);
  assert.equal(getNextPrayer(timings, now, 'Africa/Cairo').delayMinutes, 210);
  const afterIsha = getNextPrayer(timings, new Date('2026-12-26T18:00:00Z'), 'Africa/Cairo');
  assert.equal(afterIsha.key, 'Fajr');
  assert.equal(afterIsha.tomorrow, true);
  assert.equal(afterIsha.delayMinutes, 540);
});

test('geolocation loads Aladhan timings, saves method, and retains matching cache on refresh failure', async ({ page }) => {
  await seedEnglish(page);
  await mockGeolocation(page, 'success');
  const requests = [];
  let failRequests = false;
  await page.route('https://api.aladhan.com/v1/timings/**', async (route) => {
    requests.push(route.request().url());
    if (failRequests) return route.abort('failed');
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify(prayerPayload('Asia/Dubai')) });
  });
  await page.goto('/#/prayer');
  await expect(page.locator('.prayer-time-row').first()).toContainText('05:00');
  await expect(page.locator('.prayer-coordinates')).toContainText('25.205, 55.271');
  const firstUrl = new URL(requests[0]);
  assert.equal(firstUrl.searchParams.get('latitude'), '25.2048');
  assert.equal(firstUrl.searchParams.get('longitude'), '55.2708');
  assert.equal(firstUrl.searchParams.get('method'), '3');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('khair-prayer-location-v1')))).toEqual({ latitude: 25.2048, longitude: 55.2708 });

  const methodResponse = page.waitForResponse((response) => new URL(response.url()).searchParams.get('method') === '4');
  await page.locator('.prayer-method-card select').selectOption('4');
  await methodResponse;
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('khair-prayer-method-v1')))).toBe(4);
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('khair-prayer-cache-v1'))?.method)).toBe(4);

  failRequests = true;
  await page.reload();
  await expect(page.locator('.prayer-time-row').first()).toContainText('05:00');
  await expect(page.locator('.prayer-error')).toContainText('Could not load prayer times');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('khair-prayer-cache-v1'))?.method)).toBe(4);
});

test('denied geolocation can be replaced with saved manual coordinates', async ({ page }) => {
  await seedEnglish(page);
  await mockGeolocation(page, 'denied');
  const response = page.waitForResponse((item) => item.url().includes('latitude=40.7128'));
  await page.route('https://api.aladhan.com/v1/timings/**', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(prayerPayload('America/New_York')) }));
  await page.goto('/#/prayer');
  await expect(page.locator('.prayer-location-error')).toContainText('Location permission was denied');
  await page.locator('.prayer-manual summary').click();
  await page.getByLabel('Latitude').fill('40.7128');
  await page.getByLabel('Longitude').fill('-74.0060');
  await page.getByRole('button', { name: 'Save and use location' }).click();
  await response;
  await expect(page.locator('.prayer-coordinates')).toContainText('40.713, -74.006');
  await expect(page.locator('.prayer-time-row').first()).toContainText('05:00');
});

for (const [mode, message] of [
  ['unsupported', 'Your browser does not support geolocation'],
  ['unavailable', 'Your device could not determine your location'],
  ['timeout', 'Location detection timed out'],
]) {
  test(`geolocation ${mode} failure keeps manual entry available`, async ({ page }) => {
    await seedEnglish(page);
    await mockGeolocation(page, mode);
    await page.goto('/#/prayer');
    await expect(page.locator('.prayer-location-error')).toContainText(message);
    await expect(page.locator('.prayer-manual summary')).toBeVisible();
    await expect(page.locator('.prayer-time-row').first()).toContainText('—');
  });
}

test('API failure is actionable and retry renders fresh timings', async ({ page }) => {
  await seedLocation(page);
  let fail = true;
  await page.route('https://api.aladhan.com/v1/timings/**', (route) => fail
    ? route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ code: 503 }) })
    : route.fulfill({ contentType: 'application/json', body: JSON.stringify(prayerPayload('Asia/Dubai')) }));
  await page.goto('/#/prayer');
  await expect(page.locator('.prayer-error')).toContainText('Could not load prayer times');
  await expect(page.locator('.prayer-time-row').first()).toContainText('—');
  fail = false;
  const retry = page.waitForResponse((response) => response.url().includes('api.aladhan.com') && response.status() === 200);
  await page.locator('.prayer-error').getByRole('button', { name: 'Try again' }).click();
  await retry;
  await expect(page.locator('.prayer-error')).toHaveCount(0);
  await expect(page.locator('.prayer-time-row').first()).toContainText('05:00');
});

test('notification permission can be granted and a prayer notification fires', async ({ page }) => {
  await seedLocation(page);
  await mockNotification(page, 'granted');
  await page.clock.install({ time: new Date('2026-12-26T10:00:00Z') });
  await page.route('https://api.aladhan.com/v1/timings/**', (route) => route.fulfill({
    contentType: 'application/json', body: JSON.stringify(prayerPayload('UTC', { ...timings, Dhuhr: '10:01' })),
  }));
  await page.goto('/#/prayer');
  await expect(page.locator('.prayer-time-row').first()).toContainText('05:00');
  await page.getByRole('button', { name: 'Enable prayer notifications' }).click();
  await expect(page.getByRole('button', { name: 'Turn off notifications' })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('khair-prayer-notifications-v1')))).toBe(true);
  await page.clock.runFor(61_000);
  const notifications = await page.evaluate(() => window.__testNotifications);
  assert.equal(notifications.length, 1);
  assert.equal(notifications[0].title, 'Time for Dhuhr prayer');
  assert.match(notifications[0].options.body, /Dhuhr prayer at 10:01/);
});

test('denied and unsupported notification permission do not enable reminders', async ({ page }) => {
  await seedLocation(page);
  await mockNotification(page, 'denied');
  await page.route('https://api.aladhan.com/v1/timings/**', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(prayerPayload()) }));
  await page.goto('/#/prayer');
  await page.getByRole('button', { name: 'Enable prayer notifications' }).click();
  await expect(page.locator('.toast')).toContainText('Notification permission was not granted');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('khair-prayer-notifications-v1')))).toBe(false);

  await page.addInitScript(() => {
    delete window.Notification;
  });
  await page.reload();
  await expect(page.getByRole('button', { name: 'Enable prayer notifications' })).toBeDisabled();
});

test('Qur’an reading day persists across reloads and every reader mode without duplicates', async ({ page }) => {
  await page.goto('/#/home');
  await page.evaluate(() => {
    const key = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const now = new Date();
    const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
    const twoDaysAgo = new Date(now); twoDaysAgo.setDate(now.getDate() - 2);
    localStorage.setItem('jami-settings-v1', JSON.stringify({ theme: 'light', lang: 'en', fontSize: 30 }));
    localStorage.setItem('jami-quran-reading-v1', JSON.stringify({ days: [key(twoDaysAgo), key(yesterday)] }));
  });
  await page.reload();
  await expect(page.locator('.reading-streak-card h2')).toHaveText('2 days in a row');
  await page.goto('/#/quran/1/1');
  await expect(page.locator('.verse-row')).toHaveCount(7);
  await expect(page.locator('.reading-streak-badge strong')).toHaveText('3 days in a row');
  const today = await page.evaluate(() => {
    const date = new Date();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  });
  const readDays = () => page.evaluate(() => JSON.parse(localStorage.getItem('jami-quran-reading-v1')).days);
  assert.equal((await readDays()).filter((day) => day === today).length, 1);
  assert.equal((await readDays()).length, 3);

  await page.reload();
  await expect(page.locator('.reading-streak-badge strong')).toHaveText('3 days in a row');
  await page.evaluate(() => { window.location.hash = '/quran/page/1'; });
  await expect(page.locator('.mushaf-page-label')).toContainText('Page 1');
  await page.evaluate(() => { window.location.hash = '/quran/juz/1'; });
  await expect(page.locator('.mushaf-page-label')).toContainText('Juz 1');
  assert.equal((await readDays()).length, 3);
  await page.goto('/#/home');
  await expect(page.locator('.reading-streak-card h2')).toHaveText('3 days in a row');
});

test('share route URLs preserve a GitHub Pages base path', async ({ page }) => {
  await seedEnglish(page);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (data) => { window.__shared = data; },
    });
  });
  await page.goto('/#/home');
  const url = await page.evaluate(async () => {
    window.history.replaceState({}, '', '/khair-ummah/#/quran/1/1');
    const { appRouteUrl } = await import('/src/lib/utils.js');
    return appRouteUrl('quran/2/255');
  });
  assert.equal(url, 'http://127.0.0.1:5173/khair-ummah/#/quran/2/255');

  await page.goto('/#/quran/1/1');
  await expect(page.locator('.verse-row')).toHaveCount(7);
  await page.locator('.verse-row').first().getByRole('button', { name: 'Share', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.__shared?.url)).toBe('http://127.0.0.1:5173/#/quran/1/1');

  await page.goto('/#/hadith/nawawi/1');
  await page.locator('.hadith-reader-actions').getByRole('button', { name: 'Share', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.__shared?.url)).toBe('http://127.0.0.1:5173/#/hadith/nawawi/1');
});

test('clearing app data also removes prayer preferences but preserves unrelated storage', async ({ page }) => {
  await page.goto('/#/settings');
  await page.evaluate(() => {
    localStorage.setItem('jami-settings-v1', JSON.stringify({ theme: 'light', lang: 'en', fontSize: 30 }));
    localStorage.setItem('khair-prayer-location-v1', JSON.stringify({ latitude: 25.2048, longitude: 55.2708 }));
    localStorage.setItem('khair-prayer-method-v1', '3');
    localStorage.setItem('unrelated-test-key', 'keep');
  });
  await page.reload();
  page.on('dialog', (dialog) => dialog.accept());
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
    page.getByRole('button', { name: 'Clear', exact: true }).click(),
  ]);
  const values = await page.evaluate(() => ({
    location: localStorage.getItem('khair-prayer-location-v1'),
    method: localStorage.getItem('khair-prayer-method-v1'),
    settings: localStorage.getItem('jami-settings-v1'),
    unrelated: localStorage.getItem('unrelated-test-key'),
  }));
  assert.equal(values.location, null);
  assert.equal(values.method, null);
  assert.deepEqual(JSON.parse(values.settings), { theme: 'light', lang: 'ar', fontSize: 30 });
  assert.equal(values.unrelated, 'keep');
});
