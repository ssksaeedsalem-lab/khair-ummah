import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

function mockJson(route, body) {
  return route.fulfill({ contentType: 'application/json', body: JSON.stringify(body) });
}

test('saved tafsir links restore the selected edition and have a tafsir filter', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('jami-bookmarks-v1', JSON.stringify({ quran: [], hadith: [], adhkar: [], books: [], tafsir: ['ibn-kathir:2:255'] }));
  });
  await page.goto('/#/bookmarks');
  await expect(page.locator('.saved-card')).toHaveCount(1);
  await page.locator('.bookmarks-tabs').getByRole('button', { name: /التفسير/ }).click();
  await expect(page.locator('.saved-card')).toHaveCount(1);
  await page.locator('.saved-card-copy').click();
  await expect(page).toHaveURL(/#\/tafsir\/2\/255\/ibn-kathir$/);
  await expect(page.locator('.tafsir-book-tab.active')).toContainText('تفسير ابن كثير');
  await expect(page.locator('.external-tafsir-note a')).toHaveAttribute('href', /\/2\/255\/tafsirs\/14$/);
});

test('global search does not duplicate a hadith after its full collection loads', async ({ page }) => {
  const seed = JSON.parse(readFileSync(new URL('../src/data/hadith-seed.json', import.meta.url), 'utf8'));
  const collection = seed.collections.find((item) => item.id === 'nawawi');
  const original = collection.hadiths[0];
  await page.route(collection.apiUrl, (route) => mockJson(route, { hadiths: [original] }));
  await page.goto('/#/hadith/nawawi/1');
  await page.getByRole('button', { name: /تحميل المجموعة كاملة/ }).click();
  await expect(page.locator('.hadith-list-footer')).toContainText('المجموعة كاملة');
  await page.evaluate((query) => { window.location.hash = `/search/${encodeURIComponent(query)}`; }, original.text.slice(0, 30));
  await expect(page.locator('.global-result-card')).toHaveCount(1);
  await expect(page.locator('.global-result-card')).toContainText(original.text.slice(0, 30));
});

test('mobile controls have accessible names and heading levels do not skip', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/home');
  await expect(page.locator('.search-trigger')).toHaveAttribute('aria-label', /ابحث/);
  await page.goto('/#/library');
  const coverButtons = page.locator('.book-cover-button');
  await expect(coverButtons.first()).toHaveAttribute('aria-label', /فتح تفاصيل/);
  const headingLevels = await page.locator('main h1, main h2, main h3').evaluateAll((nodes) => nodes.map((node) => Number(node.tagName[1])));
  for (let index = 1; index < headingLevels.length; index += 1) {
    expect(headingLevels[index] - headingLevels[index - 1]).toBeLessThanOrEqual(1);
  }
  await page.goto('/#/hadith/nawawi/1');
  await expect(page.locator('.chapter-filter select')).toHaveAttribute('aria-label', /الباب/);
  await page.goto('/#/settings');
  await expect(page.locator('.font-slider')).toHaveAttribute('aria-label', /حجم خط القرآن/);
});

test('English navigation uses LTR labels and right-pointing section arrows', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('jami-settings-v1', JSON.stringify({ theme: 'light', lang: 'en', fontSize: 30 })));
  await page.goto('/#/home');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(page.locator('.sidebar-nav').first()).toHaveAttribute('aria-label', 'Main navigation');
  await expect(page.locator('.section-header .text-button svg').first()).toHaveClass(/lucide-arrow-right/);
});
