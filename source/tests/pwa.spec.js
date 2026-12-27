import { test, expect } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';

const manifest = JSON.parse(readFileSync(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8'));
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('PWA metadata includes bilingual naming, icons, standalone display and Apple assets', async () => {
  expect(manifest.name).toBe('Khair Ummah');
  expect(manifest.short_name).toBe('Khair Ummah');
  expect(manifest.description).toContain('خير أمة');
  expect(manifest.display).toBe('standalone');
  expect(manifest.start_url).toBe('./');
  expect(manifest.icons.some((icon) => icon.sizes === '192x192')).toBe(true);
  expect(manifest.icons.some((icon) => icon.sizes === '512x512')).toBe(true);
  for (const path of ['public/apple-touch-icon-180.png', 'public/icon-192.png', 'public/icon-512.png', 'public/splash/khair-ummah-1179x2556.png']) {
    expect(existsSync(new URL(`../${path}`, import.meta.url))).toBe(true);
  }
  expect(html).toContain('apple-mobile-web-app-capable');
  expect(html).toContain('apple-touch-startup-image');
  expect(html).toContain('Khair Ummah');
});

test('native install prompt is captured before Settings and can be consumed once', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('jami-settings-v1', JSON.stringify({ theme: 'light', lang: 'en', fontSize: 30 })));
  await page.goto('/#/home');
  const prevented = await page.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true });
    window.__installPromptCalls = 0;
    event.prompt = () => { window.__installPromptCalls += 1; return Promise.resolve(); };
    event.userChoice = Promise.resolve({ outcome: 'accepted', platform: 'web' });
    window.dispatchEvent(event);
    location.hash = '#/settings';
    return event.defaultPrevented;
  });
  expect(prevented).toBe(true);
  const button = page.getByRole('button', { name: 'Install Khair Ummah', exact: true });
  await button.click();
  await expect.poll(() => page.evaluate(() => window.__installPromptCalls)).toBe(1);
  await expect(page.locator('.install-guide')).toHaveCount(0);
  await button.click();
  await expect(page.locator('.install-guide')).toBeVisible();
  expect(await page.evaluate(() => window.__installPromptCalls)).toBe(1);
});

test('install fallback gives desktop browser instructions', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('jami-settings-v1', JSON.stringify({ theme: 'light', lang: 'en', fontSize: 30 })));
  await page.goto('/#/settings');
  const button = page.getByRole('button', { name: 'Install Khair Ummah', exact: true });
  await button.click();
  await expect(page.locator('.install-guide')).toBeVisible();
  await expect(page.locator('.install-guide')).toContainText('Install app');
  await expect(page.locator('.offline-note')).toContainText('MP3Quran');
});

test('install fallback gives iPhone Share and Add to Home Screen instructions', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('jami-settings-v1', JSON.stringify({ theme: 'light', lang: 'en', fontSize: 30 })));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1' });
    Object.defineProperty(navigator, 'platform', { get: () => 'iPhone' });
    Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 });
  });
  await page.goto('/#/settings');
  await page.getByRole('button', { name: 'Install Khair Ummah', exact: true }).click();
  await expect(page.locator('.install-guide')).toContainText('Share');
  await expect(page.locator('.install-guide')).toContainText('Add to Home Screen');
  await expect(page.locator('.install-guide')).toContainText('Safari');
});

test('scroll reveals are visible immediately with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/home');
  await expect(page.locator('.content-card').first()).toBeVisible();
  expect(await page.locator('.reveal-pending').count()).toBe(0);
  expect(await page.locator('.content-card').first().evaluate((element) => getComputedStyle(element).opacity)).toBe('1');
});

test('cards reveal when scrolled into view with motion enabled', async ({ page }) => {
  await page.goto('/#/home');
  const card = page.locator('.content-card').last();
  await card.scrollIntoViewIfNeeded();
  await expect(card).toHaveClass(/reveal-visible/, { timeout: 10000 });
});
