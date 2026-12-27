import { test, expect } from '@playwright/test';
import assert from 'node:assert/strict';

const timings = {
  Fajr: '05:00', Sunrise: '06:30', Dhuhr: '12:00',
  Asr: '15:30', Maghrib: '17:30', Isha: '19:00',
};

function prayerPayload(zone = 'UTC') {
  return { code: 200, data: { timings, meta: { timezone: zone } } };
}

async function seed(page, { lang = 'en', location = true } = {}) {
  await page.addInitScript(({ language, hasLocation }) => {
    localStorage.setItem('jami-settings-v1', JSON.stringify({ theme: 'light', lang: language, fontSize: 30 }));
    if (hasLocation) {
      localStorage.setItem('khair-prayer-location-v1', JSON.stringify({ latitude: 25.2048, longitude: 55.2708 }));
      localStorage.setItem('khair-prayer-method-v1', JSON.stringify(3));
    }
  }, { language: lang, hasLocation: location });
}

async function mockTimes(page) {
  await page.route('https://api.aladhan.com/v1/timings/**', (route) => route.fulfill({
    contentType: 'application/json', body: JSON.stringify(prayerPayload()),
  }));
}

async function denyGeolocation(page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition(success, error) { error({ code: 1 }); } },
    });
  });
}

async function mockNotification(page) {
  await page.addInitScript(() => {
    window.__testNotifications = [];
    class MockNotification {
      static permission = 'default';
      constructor(title, options) { window.__testNotifications.push({ title, options }); }
      static async requestPermission() { this.permission = 'granted'; return 'granted'; }
    }
    Object.defineProperty(window, 'Notification', { configurable: true, value: MockNotification });
  });
}

test('homepage shows all six prayer rows, next-prayer countdown and 12/24-hour formats', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-26T10:00:00Z') });
  await seed(page);
  await mockTimes(page);
  await page.goto('/#/home');
  const panel = page.locator('.homepage-prayer');
  await expect(panel.locator('.prayer-row')).toHaveCount(6);
  await expect(panel.locator('.prayer-row').nth(0)).toContainText('Fajr');
  await expect(panel.locator('.prayer-row').nth(1)).toContainText('Sunrise');
  await expect(panel.locator('.prayer-row.next-prayer')).toContainText('Dhuhr');
  await expect(panel.locator('.next-prayer-banner .countdown')).toBeVisible();
  await panel.locator('.time-format-switch button').nth(1).click();
  await expect(panel.locator('.prayer-row').nth(2).locator('.prayer-time')).toHaveText('12:00 PM');
  await panel.locator('.time-format-switch button').nth(0).click();
  await expect(panel.locator('.prayer-row').nth(2).locator('.prayer-time')).toHaveText('12:00');
  await page.locator('.language-button').click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(panel.locator('#homepage-prayer-title')).toHaveText('مواقيت الصلاة');
  await expect(panel.locator('.prayer-row').nth(1)).toContainText('الشروق');
});

test('place search is submit-only, uses Photon deliberately and saves the selected place', async ({ page }) => {
  await seed(page, { location: false });
  await denyGeolocation(page);
  await mockTimes(page);
  const photonRequests = [];
  await page.route('https://photon.komoot.io/api/**', (route) => {
    photonRequests.push(route.request().url());
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ features: [{
      type: 'Feature', geometry: { type: 'Point', coordinates: [-21.9426, 64.1466] },
      properties: { osm_type: 'node', osm_id: 1, name: 'Reykjavik', city: 'Reykjavik', state: 'Capital Region', country: 'Iceland', countrycode: 'is' },
    }] }) });
  });
  const timingResponse = page.waitForResponse((response) => new URL(response.url()).searchParams.get('latitude') === '64.1466');
  await page.goto('/#/home');
  await expect(page.locator('.homepage-prayer')).toBeVisible();
  await page.locator('#homepage-place-search').fill('Reykjavik');
  expect(photonRequests).toHaveLength(0);
  await page.locator('.place-search-form button[type="submit"]').click();
  await expect(page.locator('.place-search-results')).toContainText('Reykjavik');
  expect(photonRequests).toHaveLength(1);
  await page.locator('.place-search-results button').first().click();
  await timingResponse;
  await expect(page.locator('.prayer-location-name')).toContainText('Reykjavik');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('khair-prayer-location-v1')))).toEqual({ latitude: 64.1466, longitude: -21.9426 });
});

test('manual homepage location works and prayer notification preferences are independent', async ({ page }) => {
  await seed(page, { location: false });
  await denyGeolocation(page);
  await mockTimes(page);
  await mockNotification(page);
  await page.goto('/#/home');
  const panel = page.locator('.homepage-prayer');
  await panel.getByRole('button', { name: 'Enter manually' }).click();
  await panel.getByLabel('Latitude').fill('40.7128');
  await panel.getByLabel('Longitude').fill('-74.0060');
  await panel.getByRole('button', { name: 'Save location' }).click();
  await expect(panel.locator('.prayer-row').first()).toContainText('05:00');
  await panel.getByRole('switch', { name: 'Enable prayer notifications' }).click();
  await expect(panel.getByRole('switch', { name: 'Enable prayer notifications' })).toHaveAttribute('aria-checked', 'true');
  await panel.getByRole('button', { name: 'Notify Dhuhr' }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('khair-prayer-notification-prayers-v1'))?.Dhuhr)).toBe(false);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('khair-prayer-notifications-v1')))).toBe(true);
  await expect(panel.getByRole('switch', { name: 'Enable prayer notifications' })).toHaveAttribute('aria-checked', 'true');
});

test('multiplied adhkar has seven verified categories and a separate additional-formula card', async ({ page }) => {
  await seed(page, { lang: 'ar', location: false });
  await page.goto('/#/adhkar/multiplied');
  await expect(page.locator('.multiplied-category')).toHaveCount(8);
  const titles = { tasbih: 'التسبيح', tawhid: 'التوحيد', tahmid: 'التحميد', takbir: 'التكبير', istighfar: 'الاستغفار', hawqala: 'الحوقلة', salat: 'الصلاة على النبي ﷺ' };
  for (const [id, title] of Object.entries(titles)) {
    await expect(page.locator(`#multiplied-${id}`)).toHaveText(title);
  }
  await expect(page.locator('.additional-formula-card')).toContainText('صيغة إضافية');
  await expect(page.locator('.additional-formula-card .multiplied-source-links a').first()).toHaveAttribute('href', 'https://sunnah.com/tirmidhi:3568');
  await expect(page.locator('.additional-formula-card .multiplied-counter')).toHaveCount(0);
  const firstEntry = page.locator('.multiplied-entry').filter({ hasText: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ' }).first();
  await firstEntry.locator('.counter-main').click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('jami-counters-v1'))?.['tasbih-100'])).toBe(1);
  await page.locator('.language-button').click();
  await expect(page.locator('#multiplied-tasbih')).toHaveText('Tasbih');
  await expect(page.locator('.additional-formula-card')).toContainText('Additional formula');
});

test('multiplied adhkar search and source links remain usable', async ({ page }) => {
  await seed(page, { lang: 'en', location: false });
  await page.goto('/#/adhkar/multiplied');
  await page.locator('#multiplied-search').fill('Hawqala');
  await expect(page.locator('.multiplied-category')).toHaveCount(1);
  await expect(page.locator('#multiplied-hawqala')).toHaveText('Hawqala');
  await expect(page.locator('.multiplied-source-links a').first()).toHaveAttribute('href', 'https://sunnah.com/bukhari:6409');
});

test.describe('enhancement responsive layouts', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('Arabic homepage and multiplied adhkar fit a phone without horizontal overflow', async ({ page }) => {
    await seed(page, { lang: 'ar' });
    await mockTimes(page);
    await page.goto('/#/home');
    await expect(page.locator('.homepage-prayer .prayer-row')).toHaveCount(6);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    await page.goto('/#/adhkar/multiplied');
    await expect(page.locator('.multiplied-category')).toHaveCount(8);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
});

test('multiplied adhkar entries can be saved and found through global integration', async ({ page }) => {
  await seed(page, { lang: 'en', location: false });
  await page.goto('/#/adhkar/multiplied');
  const entry = page.locator('section[aria-labelledby="multiplied-tasbih"] .multiplied-entry').first();
  await entry.getByRole('button', { name: 'Save dhikr' }).click();
  await page.goto('/#/bookmarks');
  await expect(page.locator('.saved-card').filter({ hasText: 'Tasbih' })).toBeVisible();
  await page.locator('.saved-card-copy').click();
  await expect(page).toHaveURL(/#\/adhkar\/multiplied$/);
  await page.goto('/#/search/سبحان الله وبحمده');
  await expect(page.locator('.global-results-list')).toContainText('Tasbih');
  await expect(page.locator('.global-results-list')).toContainText('Sahih al-Bukhari 6405');
});

test('multiplied adhkar data keeps unevidenced counts out of counters', async () => {
  const data = JSON.parse(await (await import('node:fs/promises')).readFile(new URL('../src/data/multiplied-adhkar.json', import.meta.url), 'utf8'));
  assert.deepEqual(data.categories.map((category) => category.id), ['tasbih', 'tawhid', 'tahmid', 'takbir', 'istighfar', 'hawqala', 'salat']);
  const entries = data.categories.flatMap((category) => category.entries);
  assert.equal(entries.length, 12);
  for (const entry of entries) {
    assert.match(entry.url, /^https:\/\/sunnah\.com\//, entry.id);
    assert.equal(typeof entry.text, 'string');
    assert.equal(typeof entry.translation, 'string');
    assert.equal(typeof entry.sourceAr, 'string');
    assert.equal(typeof entry.sourceEn, 'string');
    if (entry.repeat === null) assert.equal(entry.countAr.includes('لا عدد'), true, entry.id);
  }
  assert.equal(entries.find((entry) => entry.id === 'istighfar-100').sourceAr.includes('صحيح عند الألباني'), true);
  assert.equal(data.additional.url, 'https://sunnah.com/tirmidhi:3568');
});
