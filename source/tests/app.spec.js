import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { reciters, sourceRegistry } from '../src/data/library.js';
import { ayahDisplayParts } from '../src/lib/utils.js';

const quran = JSON.parse(readFileSync(new URL('../src/data/quran-full.json', import.meta.url), 'utf8'));
const quranMeta = JSON.parse(readFileSync(new URL('../src/data/quran-meta.json', import.meta.url), 'utf8'));

function mockJson(route, body) {
  return route.fulfill({ contentType: 'application/json', body: JSON.stringify(body) });
}

function silentWav() {
  const sampleRate = 8000;
  const samples = sampleRate * 8;
  const buffer = Buffer.alloc(44 + samples * 2);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + samples * 2, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(samples * 2, 40);
  return buffer;
}

async function mockMedia(page) {
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = function play() {
      this.dispatchEvent(new Event('play'));
      this.dispatchEvent(new Event('playing'));
      return Promise.resolve();
    };
    HTMLMediaElement.prototype.pause = function pause() { this.dispatchEvent(new Event('pause')); };
    HTMLMediaElement.prototype.load = function load() {};
  });
}

test('reciter catalogue uses the verified permanent MP3Quran codes', () => {
  assert.deepEqual(reciters.map((reciter) => [reciter.id, reciter.mp3quran]), [
    ['ar.alafasy', 'mishary-alafasy/r1'],
    ['ar.minshawi', 'muhammad-minshawi/r1'],
    ['ar.husary', 'mahmoud-husary/r1'],
    ['ar.ali-jaber', 'ali-jaber/r1'],
    ['ar.abdulbasitmurattal', 'abdulbasit-abdulsamad/r3'],
    ['ar.abdurrahmaansudais', 'abdulrahman-sudais/r1'],
  ]);
  const basit = reciters.find((reciter) => reciter.id === 'ar.abdulbasitmurattal');
  assert.equal(basit.catalogueId, 51);
  assert.match(basit.styleAr, /حفص/);
});

test('source registry includes bilingual use and rights disclosures', () => {
  assert.equal(sourceRegistry.length, 14);
  for (const source of sourceRegistry) {
    assert.ok(source.useEn, `${source.id} is missing English use disclosure`);
    assert.ok(source.licenseEn, `${source.id} is missing English rights disclosure`);
  }
  const mp3quran = sourceRegistry.find((source) => source.id === 'mp3quran');
  assert.match(mp3quran.useEn, /do not rehost/);
  assert.match(mp3quran.licenseEn, /recording rights remain/);
});

test('English source disclosures render without Arabic fallback', async ({ page }) => {
  await page.goto('/#/settings');
  await page.locator('.language-options').getByRole('button', { name: /English/ }).click();
  await page.goto('/#/sources');
  await expect(page.locator('.source-registry-card')).toHaveCount(14);
  await expect(page.locator('.source-registry-card').first()).toContainText('Bundled Uthmani text');
  const arabicFallbacks = await page.locator('.source-registry-card').evaluateAll((cards) => cards
    .map((card) => card.textContent)
    .filter((text) => /[\u0600-\u06FF]/.test(text)));
  expect(arabicFallbacks).toEqual([]);
});

test('Qur’an data is complete and internally consistent', async () => {
  assert.equal(quran.surahs.length, 114);
  const ayahs = quran.surahs.flatMap((surah) => surah.ayahs);
  assert.equal(ayahs.length, 6236);
  assert.deepEqual(ayahs.map((ayah) => ayah.number), Array.from({ length: 6236 }, (_, index) => index + 1));
  quran.surahs.forEach((surah, index) => {
    assert.equal(surah.number, index + 1);
    assert.equal(surah.ayahs.length, quranMeta.surahs[index].numberOfAyahs);
    surah.ayahs.forEach((ayah, ayahIndex) => {
      assert.equal(ayah.numberInSurah, ayahIndex + 1);
      assert.ok(ayah.text.trim().length > 0);
      assert.ok(!/(?:placeholder|lorem ipsum|undefined|null|TODO)/i.test(ayah.text), `Placeholder text at ${surah.number}:${ayah.numberInSurah}`);
      assert.ok(ayah.page >= 1 && ayah.page <= 604);
      assert.ok(ayah.juz >= 1 && ayah.juz <= 30);
    });
  });
  assert.ok(quranMeta.source.notice.includes('Tanzil'));
  let splitBasmalahs = 0;
  for (const surah of quran.surahs) {
    surah.ayahs.forEach((ayah, index) => {
      const parts = ayahDisplayParts(surah.number, ayah.numberInSurah, ayah.text);
      if (parts) {
        splitBasmalahs += 1;
        assert.equal(parts.prefix + parts.rest, ayah.text, 'Display split must retain every source character');
      }
      if (surah.number !== 1 && surah.number !== 9 && index === 0) {
        assert.ok(parts, `Missing Tanzil Basmalah split at ${surah.number}:1`);
      }
    });
  }
  assert.equal(splitBasmalahs, 112);
});

test('all primary routes render without JavaScript errors or horizontal overflow', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('https://**/*', (route) => route.abort());
  const routes = ['home', 'quran', 'quran/2/255', 'quran/page/1', 'quran/juz/1', 'tafsir/1/1', 'hadith', 'hadith/bukhari/1', 'hadith/riyad/1', 'adhkar/morning', 'adhkar/general', 'library', 'scholars', 'bookmarks', 'sources', 'settings', 'search'];
  for (const route of routes) {
    await page.goto(`/#/${route}`);
    await page.waitForTimeout(250);
    await expect(page.locator('main h1')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  }
  expect(errors).toEqual([]);
});

test('Qur’an reading, bookmarks, font size and Arabic search work', async ({ page }) => {
  await page.goto('/#/quran/1/1');
  await expect(page.locator('.verse-row')).toHaveCount(7);
  await page.locator('.verse-row').first().getByRole('button', { name: 'حفظ', exact: true }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('jami-bookmarks-v1')).quran)).toEqual(['1:1']);
  await page.getByRole('button', { name: 'أ كبر', exact: true }).click();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--quran-size').trim())).toBe('32px');
  await page.locator('.reader-search input').fill('الرحمة');
  await expect(page.locator('.search-ayah-result').first()).toBeVisible();
});

test('page and juz readers preserve ayah actions and boundary navigation', async ({ page }) => {
  const page66Count = quran.surahs.flatMap((surah) => surah.ayahs).filter((ayah) => ayah.page === 66).length;
  const juz30Count = quran.surahs.flatMap((surah) => surah.ayahs).filter((ayah) => ayah.juz === 30).length;
  await page.goto('/#/quran/page/66');
  await expect(page.locator('.mushaf-page-label')).toContainText('66');
  await expect(page.locator('.mushaf-verse-unit')).toHaveCount(page66Count);
  const firstAyah = page.locator('.mushaf-verse-unit').first();
  await firstAyah.hover();
  await expect(firstAyah.locator('.verse-actions')).toHaveCSS('opacity', '1');
  await firstAyah.getByRole('button', { name: 'حفظ', exact: true }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('jami-bookmarks-v1')).quran.length)).toBe(1);
  await page.locator('.page-navigation button').nth(1).click();
  await expect(page.locator('.mushaf-page-label')).toContainText('67');
  await page.goto('/#/quran/page/604');
  await expect(page.locator('.page-navigation button').nth(1)).toBeDisabled();
  await page.goto('/#/quran/juz/30');
  await expect(page.locator('.mushaf-page-label')).toContainText('30');
  await expect(page.locator('.mushaf-verse-unit')).toHaveCount(juz30Count);
  await expect(page.locator('.page-navigation button').nth(1)).toBeDisabled();
});

test('full-surah audio keeps its original context and ayah highlighting across navigation', async ({ page }) => {
  await mockMedia(page);
  await page.route('https://cdn.islamic.network/**', (route) => route.fulfill({ status: 200, contentType: 'audio/mpeg', body: '' }));
  await page.route('https://api.mp3quran.net/v4/recitations/mahmoud-husary/r1/surahs/1/ayah-timings*', (route) => mockJson(route, { data: { ayahs: [[1, 0, 1000], [2, 1000, 2000], [3, 2000, 3000], [4, 3000, 4000], [5, 4000, 5000], [6, 5000, 6000], [7, 6000, 7000]] } }));
  await page.route('https://api.mp3quran.net/v4/recitations/mahmoud-husary/r1/surahs/1', (route) => mockJson(route, { data: { files: { original: { url: 'https://audio.test/001.mp3' } } } }));
  await page.route('https://audio.test/**', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'Accept-Ranges': 'bytes' }, body: silentWav() }));
  await page.goto('/#/quran/1/1');
  await expect(page.locator('.verse-row')).toHaveCount(7);
  await page.locator('.reciter-select select').selectOption('ar.husary');
  await page.locator('.verse-row').first().getByRole('button', { name: 'استماع', exact: true }).click();
  await page.locator('.mp3quran-button').click();
  await page.waitForFunction(() => document.querySelector('audio')?.src.includes('audio.test'));
  await expect(page.locator('.audio-player')).toBeVisible();
  await expect(page.locator('.audio-track-info')).toContainText('تلاوة كاملة');
  await page.evaluate(() => { window.location.hash = '/quran/2/1'; });
  await expect(page.locator('.surah-header-number')).toHaveText('2');
  await page.evaluate(() => {
    const audio = document.querySelector('audio');
    Object.defineProperty(audio, 'currentTime', { value: 1.5, writable: true, configurable: true });
    audio.dispatchEvent(new Event('timeupdate'));
  });
  await expect(page.locator('.verse-row-current')).toHaveCount(0);
  await page.evaluate(() => { window.location.hash = '/quran/1/2'; });
  await expect(page.locator('.verse-row-current')).toHaveCount(1);
});

test('tafsir changes surahs atomically and requested external books deep-link', async ({ page }) => {
  const tafsirBody = (surah, text) => ({ code: 200, data: { ayahs: Array.from({ length: surah === 1 ? 7 : 286 }, (_, index) => ({ numberInSurah: index + 1, text: index === 0 ? text : `${text} ${index + 1}` })) } });
  await page.route('https://api.alquran.cloud/v1/surah/1/ar.muyassar', (route) => mockJson(route, tafsirBody(1, 'تفسير-السورة-الأولى')));
  await page.route('https://api.alquran.cloud/v1/surah/2/ar.muyassar', (route) => mockJson(route, tafsirBody(2, 'تفسير-السورة-الثانية')));
  await page.goto('/#/tafsir/1/1');
  await expect(page.locator('.tafsir-text')).toContainText('تفسير-السورة-الأولى');
  await page.locator('.tafsir-navigation select').first().selectOption('2');
  await expect(page.locator('.tafsir-text')).toContainText('تفسير-السورة-الثانية');
  await expect(page.locator('.tafsir-text')).not.toContainText('تفسير-السورة-الأولى');
  await page.getByRole('tab', { name: /تفسير ابن كثير/ }).click();
  await expect(page.locator('.external-tafsir-note a')).toHaveAttribute('href', /\/2\/1\/tafsirs\/14$/);
});

test('full hadith loading is validated and the list is paginated', async ({ page }) => {
  await page.route('https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-bukhari.min.json', (route) => mockJson(route, { hadiths: Array.from({ length: 65 }, (_, index) => ({ hadithnumber: index + 1, text: `حديث تجريبي ${index + 1}`, grades: [], reference: { book: 1, hadith: index + 1 } })) }));
  await page.goto('/#/hadith/bukhari/1');
  await page.getByRole('button', { name: /تحميل المجموعة كاملة/ }).click();
  await expect(page.locator('.hadith-list-item')).toHaveCount(60);
  await page.getByRole('button', { name: /عرض المزيد/ }).click();
  await expect(page.locator('.hadith-list-item')).toHaveCount(65);
});

test('adhkar counters and official chapter records work', async ({ page }) => {
  await page.goto('/#/adhkar/morning');
  const counter = page.locator('.counter-main').first();
  const before = await counter.innerText();
  await counter.click();
  expect(await counter.innerText()).not.toBe(before);
  await page.route('https://www.hisnmuslim.com/api/ar/28.json', (route) => mockJson(route, { 'أذكار النوم': [{ ID: 99, ARABIC_TEXT: 'ذكر تجريبي', REPEAT: 3, AUDIO: 'http://www.hisnmuslim.com/audio/ar/99.mp3' }] }));
  await page.goto('/#/adhkar/official/28');
  await expect(page.locator('.dhikr-text')).toHaveCount(1);
  await expect(page.locator('.dhikr-text')).toContainText('ذكر تجريبي');
});

test('global search and modal keyboard focus trap work', async ({ page }) => {
  await page.goto('/#/search');
  await page.locator('.global-search-form input').fill('الرحمة');
  await expect(page.locator('.global-result-card').first()).toBeVisible();
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press('/');
  await expect(page.locator('[role=dialog]')).toBeVisible();
  expect(await page.locator('[role=dialog] input').evaluate((element) => element === document.activeElement)).toBe(true);
  for (let index = 0; index < 8; index += 1) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => Boolean(document.activeElement.closest('[role=dialog]')))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(page.locator('[role=dialog]')).toHaveCount(0);
});

test('theme and interface language preferences persist', async ({ page }) => {
  await page.goto('/#/settings');
  await page.locator('.theme-options').getByRole('button', { name: 'داكن', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.locator('.language-options').getByRole('button', { name: /English/ }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('jami-settings-v1')).lang)).toBe('en');
});

test('PDF reader loads each local edition and resets page state when switching books', async ({ page }) => {
  // These are four real scanned PDFs, including a 13 MB edition. Allow enough
  // time for PDF.js workers to load and render all four in constrained CI.
  test.setTimeout(300_000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const openBook = async (id, title, pages) => {
    await page.goto(`/#/library/${id}/read`, { waitUntil: 'domcontentloaded' });
    await expect.poll(() => page.evaluate(({ title: expectedTitle, pages: expectedPages }) => {
      const canvas = document.querySelector('canvas');
      const input = document.querySelector('.pdf-page-input input');
      return document.querySelector('h1')?.textContent === expectedTitle
        && canvas?.width > 1
        && !canvas.classList.contains('pdf-canvas-hidden')
        && !document.querySelector('.pdf-rendering-note')
        && !document.querySelector('.pdf-state')
        && input?.value === '1'
        && document.querySelector('.pdf-page-input')?.textContent.includes(`/ ${expectedPages}`);
    }, { title, pages }), { timeout: 90_000 }).toBe(true);
  };
  await openBook('risalat-al-tawhid', 'رسالة التوحيد', 144);
  await openBook('hadhihi-risalat-al-tawhid', 'هذه رسالة في التوحيد والتثليث', 66);
  await openBook('thabat-al-iman', 'ثبات الإيمان ونصرة القرآن', 282);
  await openBook('risalat-al-tawhid', 'رسالة التوحيد', 144);
  expect(errors).toEqual([]);
});

test('the four requested reciters switch the active ayah recording', async ({ page }) => {
  await mockMedia(page);
  await page.route('https://api.mp3quran.net/**', (route) => route.fulfill({ status: 200, contentType: 'audio/mpeg', body: '' }));
  await page.goto('/#/quran/1/1');
  await expect(page.locator('.verse-row')).toHaveCount(7);
  const cases = [
    ['ar.alafasy', 'mishary-alafasy/r1'],
    ['ar.minshawi', 'muhammad-minshawi/r1'],
    ['ar.husary', 'mahmoud-husary/r1'],
    ['ar.ali-jaber', 'ali-jaber/r1'],
  ];
  for (const [reciter, path] of cases) {
    await page.locator('.reciter-select select').selectOption(reciter);
    await page.locator('.verse-row').first().getByRole('button', { name: 'استماع', exact: true }).click();
    await page.waitForFunction((expected) => document.querySelector('audio')?.src.includes(expected), path, { timeout: 10_000 });
  }
});

test.describe('touch reading modes', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('page and juz ayah actions are visible without hover', async ({ page }) => {
    await page.goto('/#/quran/page/1');
    const actions = page.locator('.mushaf-verse-unit .verse-actions').first();
    await expect(actions).toHaveCSS('display', 'inline-flex');
    await expect(actions).toHaveCSS('opacity', '1');
    await expect(page.locator('main')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    await page.goto('/#/quran/juz/1');
    await expect(page.locator('.mushaf-verse-unit .verse-actions').first()).toHaveCSS('opacity', '1');
  });
});
