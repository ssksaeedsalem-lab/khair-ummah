import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const quran = JSON.parse(readFileSync(new URL('../src/data/quran-full.json', import.meta.url), 'utf8'));
const reciterPaths = {
  'ar.alafasy': 'mishary-alafasy/r1',
  'ar.minshawi': 'muhammad-minshawi/r1',
  'ar.husary': 'mahmoud-husary/r1',
  'ar.ali-jaber': 'ali-jaber/r1',
  'ar.abdulbasitmurattal': 'abdulbasit-abdulsamad/r3',
  'ar.abdurrahmaansudais': 'abdulrahman-sudais/r1',
};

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

async function mockMedia(page, { nativeLoad = false } = {}) {
  await page.addInitScript((useNativeLoad) => {
    window.__playCalls = 0;
    HTMLMediaElement.prototype.play = function play() {
      window.__playCalls += 1;
      this.dispatchEvent(new Event('play'));
      this.dispatchEvent(new Event('playing'));
      return Promise.resolve();
    };
    if (!useNativeLoad) {
      HTMLMediaElement.prototype.pause = function pause() { this.dispatchEvent(new Event('pause')); };
      HTMLMediaElement.prototype.load = function load() {};
    }
  }, nativeLoad);
  await page.route('https://audio.test/**', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'Accept-Ranges': 'bytes' }, body: silentWav() }));
}

async function mockSurah(page, surahNumber, reciter = 'ar.alafasy', fileUrl = null) {
  const path = reciterPaths[reciter];
  const surah = quran.surahs[surahNumber - 1];
  const rows = surah.ayahs.map((ayah, index) => [ayah.numberInSurah, index * 1000, (index + 1) * 1000]);
  const file = fileUrl || `https://audio.test/${String(surahNumber).padStart(3, '0')}.wav`;
  await page.route(`https://api.mp3quran.net/v4/recitations/${path}/surahs/${surahNumber}/ayah-timings*`, (route) => mockJson(route, { data: { ayahs: rows } }));
  await page.route(`https://api.mp3quran.net/v4/recitations/${path}/surahs/${surahNumber}`, (route) => mockJson(route, { data: { files: { original: { url: file } } } }));
  await page.route(`https://api.mp3quran.net/v4/recitations/${path}/surahs/${surahNumber}/clip?ayah=*`, (route) => route.fulfill({
    status: 200,
    contentType: 'audio/wav',
    headers: { 'Accept-Ranges': 'bytes' },
    body: silentWav(),
  }));
  return file;
}

async function startAyah(page, index = 0) {
  await page.locator('.verse-row').nth(index).getByRole('button', { name: 'استماع', exact: true }).click();
  await expect(page.locator('.audio-player')).toBeVisible();
}

test('a selected ayah plays its exact clip without loading the full surah', async ({ page }) => {
  await mockMedia(page);
  await mockSurah(page, 1);
  await page.goto('/#/quran/1/5');
  await expect(page.locator('.verse-row')).toHaveCount(7);
  await startAyah(page, 4);
  await page.waitForFunction(() => {
    const audio = document.querySelector('audio');
    return audio?.src.includes('/clip?ayah=5') && audio.readyState >= 1;
  });
  const state = await page.locator('audio').evaluate((audio) => ({ src: audio.src, duration: audio.duration, playCalls: window.__playCalls }));
  expect(state.src).not.toContain('001.wav');
  expect(state.duration).toBe(8);
  expect(state.playCalls).toBe(1);
  await expect(page.locator('.audio-track-info')).toContainText('الآية 5');
  await page.locator('audio').evaluate((audio) => audio.dispatchEvent(new Event('loadedmetadata')));
  expect(await page.evaluate(() => window.__playCalls)).toBe(1);
});

test('continuous ayah playback follows the next clip across a surah boundary', async ({ page }) => {
  await mockMedia(page);
  await mockSurah(page, 1);
  await mockSurah(page, 2);
  await page.goto('/#/quran/1/7');
  await startAyah(page, 6);
  await page.waitForFunction(() => document.querySelector('audio')?.src.includes('/surahs/1/clip?ayah=7') && document.querySelector('audio').readyState >= 1);
  await page.locator('audio').evaluate((audio) => audio.dispatchEvent(new Event('ended')));
  await page.waitForFunction(() => document.querySelector('audio')?.src.includes('/surahs/2/clip?ayah=1'), null, { timeout: 15000 });
  await expect(page.locator('.audio-track-info strong')).toContainText('البَقَرَةِ');
  await expect(page.locator('.audio-track-info')).toContainText('الآية 1');
  expect(await page.locator('audio').count()).toBe(1);
});

test('continuous off stops at the current ayah boundary', async ({ page }) => {
  await mockMedia(page);
  await mockSurah(page, 1);
  await page.goto('/#/quran/1/2');
  await startAyah(page, 1);
  await page.waitForFunction(() => document.querySelector('audio')?.src.includes('/clip?ayah=2') && document.querySelector('audio').readyState >= 1);
  await page.getByRole('button', { name: 'متابعة', exact: true }).click();
  await expect(page.getByRole('button', { name: 'متابعة', exact: true })).not.toHaveClass(/active/);
  await page.locator('audio').evaluate((audio) => audio.dispatchEvent(new Event('ended')));
  await expect(page.locator('.audio-play-button')).toHaveAttribute('aria-label', 'استماع');
});

test('a failed full-surah file falls back to the exact ayah clip', async ({ page }) => {
  await mockMedia(page);
  await mockSurah(page, 1, 'ar.alafasy', 'https://audio.test/missing.wav');
  await page.route('https://audio.test/missing.wav', (route) => route.abort());
  await page.route(/https:\/\/api\.mp3quran\.net\/.*\/clip\?ayah=/, (route) => route.fulfill({ status: 200, contentType: 'audio/wav', body: silentWav() }));
  await page.goto('/#/quran/1/3');
  await startAyah(page, 2);
  const fullSurahRequest = page.waitForRequest((request) => request.url() === 'https://audio.test/missing.wav');
  await page.locator('.mp3quran-button').click();
  await fullSurahRequest;
  await page.waitForFunction(() => document.querySelector('audio')?.src.includes('/clip?ayah=1'), null, { timeout: 15000 });
  await expect(page.locator('.audio-track-info')).toContainText('الآية 1');
  expect(await page.locator('audio').count()).toBe(1);
});

test('a missing ayah clip falls back once to verified surah timing', async ({ page }) => {
  let clipRequests = 0;
  await mockMedia(page, { nativeLoad: true });
  await mockSurah(page, 1);
  await page.route(/https:\/\/api\.mp3quran\.net\/.*\/clip\?ayah=/, (route) => {
    clipRequests += 1;
    return route.fulfill({
      status: 404,
      contentType: 'application/json',
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ error: 'audio_missing' }),
    });
  });
  await page.goto('/#/quran/1/3');
  await startAyah(page, 2);
  await page.waitForFunction(() => {
    const audio = document.querySelector('audio');
    return audio?.src.includes('001.wav') && audio.readyState >= 2 && audio.currentTime >= 1.9;
  }, null, { timeout: 20000 });
  expect(clipRequests).toBe(2);
  await expect(page.locator('.audio-error')).toHaveCount(0);
  expect(await page.locator('audio').count()).toBe(1);
});

test('offline state recovers and resumes the same ayah when online', async ({ page }) => {
  await mockMedia(page);
  await mockSurah(page, 1);
  await page.goto('/#/quran/1/2');
  await startAyah(page, 1);
  await page.waitForFunction(() => document.querySelector('audio')?.src.includes('/clip?ayah=2') && document.querySelector('audio').readyState >= 1);
  await page.context().setOffline(true);
  await expect(page.locator('.audio-error')).toContainText('انقطع الاتصال');
  await page.context().setOffline(false);
  await page.waitForFunction(() => document.querySelector('audio')?.src.includes('/clip?ayah=2') && document.querySelector('audio').readyState >= 1, null, { timeout: 15000 });
  await expect(page.locator('.audio-error')).toHaveCount(0);
  expect(await page.locator('audio').count()).toBe(1);
});

test('repeat one restarts the selected ayah clip', async ({ page }) => {
  await mockMedia(page);
  await mockSurah(page, 1);
  await page.goto('/#/quran/1/2');
  await startAyah(page, 1);
  await page.waitForFunction(() => document.querySelector('audio')?.src.includes('/clip?ayah=2') && document.querySelector('audio').readyState >= 1);
  await page.locator('.audio-controls button').nth(3).click();
  await expect(page.locator('.audio-controls button').nth(3)).toHaveClass(/active/);
  const playCalls = await page.evaluate(() => window.__playCalls);
  await page.locator('audio').evaluate((audio) => audio.dispatchEvent(new Event('ended')));
  await page.waitForFunction((previousCalls) => window.__playCalls > previousCalls && document.querySelector('audio')?.currentTime === 0, playCalls);
  expect(await page.locator('audio').count()).toBe(1);
});

test('clip mode survives reciter changes and offline online recovery', async ({ page }) => {
  await mockMedia(page);
  await mockSurah(page, 1, 'ar.alafasy', 'https://audio.test/missing.wav');
  await page.route('https://audio.test/missing.wav', (route) => route.abort());
  await page.route(/https:\/\/api\.mp3quran\.net\/.*\/clip\?ayah=/, (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'Accept-Ranges': 'bytes' }, body: silentWav() }));
  await page.goto('/#/quran/1/3');
  await startAyah(page, 2);
  await page.waitForFunction(() => document.querySelector('audio')?.src.includes('/clip?ayah=3'), null, { timeout: 15000 });
  await page.locator('.audio-player-secondary select').selectOption('ar.minshawi');
  await page.waitForFunction(() => document.querySelector('audio')?.src.includes('muhammad-minshawi') && document.querySelector('audio').src.includes('/clip?ayah=3'), null, { timeout: 15000 });
  await expect(page.locator('.audio-track-info')).toContainText('الآية 3');
  await page.context().setOffline(true);
  await expect(page.locator('.audio-error')).toContainText('انقطع الاتصال');
  await page.context().setOffline(false);
  await page.waitForFunction(() => document.querySelector('audio')?.src.includes('muhammad-minshawi') && document.querySelector('audio').src.includes('/clip?ayah=3') && document.querySelector('audio').readyState >= 1, null, { timeout: 15000 });
  await expect(page.locator('.audio-error')).toHaveCount(0);
  await expect(page.locator('.audio-track-info')).toContainText('الآية 3');
  expect(await page.locator('audio').count()).toBe(1);
});

test('failed clip playback stops after bounded retries and retry preserves clip mode', async ({ page }) => {
  let clipRequests = 0;
  let failClip = true;
  await mockMedia(page, { nativeLoad: true });
  await mockSurah(page, 1, 'ar.alafasy', 'https://audio.test/missing.wav');
  await page.route('https://audio.test/missing.wav', (route) => route.abort());
  await page.route(/https:\/\/api\.mp3quran\.net\/.*\/clip\?ayah=/, (route) => {
    clipRequests += 1;
    if (failClip) return route.abort();
    return route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'Accept-Ranges': 'bytes' }, body: silentWav() });
  });
  await page.goto('/#/quran/1/3');
  await startAyah(page, 2);
  await page.waitForFunction(() => {
    const error = document.querySelector('.audio-error');
    return error && !error.textContent.includes('جارٍ إعادة') && error.querySelector('button');
  }, null, { timeout: 15000 });
  await page.waitForTimeout(500);
  expect(clipRequests).toBe(3);
  await expect(page.locator('.audio-error')).toContainText('تعذر تشغيل هذا التسجيل');
  expect(await page.locator('audio').count()).toBe(1);
  failClip = false;
  await page.locator('.audio-error button').click();
  await page.waitForFunction(() => document.querySelector('audio')?.src.includes('/clip?ayah=3') && document.querySelector('audio').readyState >= 1, null, { timeout: 15000 });
  await expect(page.locator('.audio-error')).toHaveCount(0);
  await expect(page.locator('.audio-track-info')).toContainText('الآية 3');
  expect(clipRequests).toBe(4);
});

test('asynchronous clip responses are retried and then play the ready audio', async ({ page }) => {
  await mockMedia(page, { nativeLoad: true });
  await mockSurah(page, 1, 'ar.alafasy', 'https://audio.test/missing.wav');
  await page.route('https://audio.test/missing.wav', (route) => route.abort());
  let mediaAttempts = 0;
  let probeAttempts = 0;
  await page.route(/https:\/\/api\.mp3quran\.net\/.*\/clip\?ayah=/, async (route) => {
    if (route.request().resourceType() === 'media') {
      mediaAttempts += 1;
      return route.fulfill({ status: 202, contentType: 'application/json', headers: { 'Retry-After': '0' }, body: '{}' });
    }
    probeAttempts += 1;
    const status = [202, 503, 429][probeAttempts - 1];
    if (status) {
      return route.fulfill({ status, contentType: 'application/json', headers: { 'Retry-After': '0' }, body: '{}' });
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ data: { url: 'https://audio.test/clip-ready.wav' } }),
    });
  });
  await page.route('https://audio.test/clip-ready.wav', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'Accept-Ranges': 'bytes', 'Access-Control-Allow-Origin': '*' }, body: silentWav() }));
  await page.goto('/#/quran/1/3');
  await startAyah(page, 2);
  await page.waitForFunction(() => {
    const audio = document.querySelector('audio');
    return audio?.currentSrc.includes('clip-ready.wav') && audio.readyState >= 1;
  }, null, { timeout: 20000 });
  expect(mediaAttempts).toBe(1);
  expect(probeAttempts).toBe(4);
  await expect(page.locator('.audio-track-info')).toContainText('الآية 3');
});

test('the ayah button toggles pause and resume beside the current ayah', async ({ page }) => {
  await mockMedia(page);
  await mockSurah(page, 1);
  await page.goto('/#/quran/1/2');
  const row = page.locator('.verse-row').nth(1);
  await row.getByRole('button', { name: 'استماع', exact: true }).click();
  await expect(row.getByRole('button', { name: 'إيقاف مؤقت', exact: true })).toBeVisible();
  await row.getByRole('button', { name: 'إيقاف مؤقت', exact: true }).click();
  await expect(row.getByRole('button', { name: 'استماع', exact: true })).toBeVisible();
  await row.getByRole('button', { name: 'استماع', exact: true }).click();
  await expect(row.getByRole('button', { name: 'إيقاف مؤقت', exact: true })).toBeVisible();
});

test('full-surah playback stops at the surah boundary', async ({ page }) => {
  await mockMedia(page);
  await mockSurah(page, 1);
  let nextSurahRequests = 0;
  await page.route('https://api.mp3quran.net/v4/recitations/*/surahs/2', (route) => {
    nextSurahRequests += 1;
    return mockJson(route, {
      data: { files: { original: { url: 'https://audio.test/002.wav' } } },
    });
  });
  await page.goto('/#/quran/1/1');
  await startAyah(page);
  await page.locator('.mp3quran-button').click();
  await page.waitForFunction(() => document.querySelector('audio')?.src.includes('001.wav') && document.querySelector('audio').readyState >= 1);
  await page.locator('audio').evaluate((audio) => {
    Object.defineProperty(audio, 'currentTime', { value: audio.duration, writable: true, configurable: true });
    audio.dispatchEvent(new Event('ended'));
  });
  await expect(page.locator('.audio-play-button')).toHaveAttribute('aria-label', 'استماع');
  expect(nextSurahRequests).toBe(0);
});

test('Abdul Basit uses the verified Hafs murattal r3 recording', async ({ page }) => {
  await mockMedia(page);
  await mockSurah(page, 1, 'ar.abdulbasitmurattal', 'https://audio.test/abdulbasit-abdulsamad/r3/001.wav');
  await page.goto('/#/quran/1/1');
  await page.locator('.reciter-select select').selectOption('ar.abdulbasitmurattal');
  await startAyah(page);
  await page.waitForFunction(() => document.querySelector('audio')?.src.includes('abdulbasit-abdulsamad/r3'));
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('jami-reciter-v1')))).toBe('ar.abdulbasitmurattal');
});
