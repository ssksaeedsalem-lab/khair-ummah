import { test, expect } from '@playwright/test';

function englishSettings() {
  return { theme: 'light', lang: 'en', fontSize: 30 };
}

test('homepage removes only the requested decoration/date and uses a real text brand', async ({ page }) => {
  await page.goto('/#/home');
  await expect(page.locator('.hero-ornament')).toHaveCount(0);
  await expect(page.locator('.hero-date')).toHaveCount(0);
  await expect(page.locator('.hero-title img')).toHaveCount(0);
  await expect(page.locator('.hero-title')).toHaveText('خير أمة');
  await expect(page.locator('.brand-wordmark')).toHaveText('خير أمة');
  await expect(page.locator('.brand-wordmark')).not.toHaveAttribute('src', /./);
});

test('language, direction, theme and font preferences survive a full reload', async ({ page }) => {
  await page.goto('/#/settings');
  await page.locator('.language-options').getByRole('button', { name: /English/ }).click();
  await page.locator('.theme-options').getByRole('button', { name: 'Dark', exact: true }).click();
  await page.locator('.font-slider').focus();
  await page.keyboard.press('ArrowRight');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('.install-button')).toHaveText('Install Khair Ummah');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('jami-settings-v1')))).toMatchObject({ lang: 'en', theme: 'dark', fontSize: 32 });
  expect(await page.locator('html').evaluate((element) => element.style.getPropertyValue('--quran-size'))).toBe('32px');
});

test('English readers and catalogues use localized metadata while sacred text stays RTL', async ({ page }) => {
  await page.addInitScript((settings) => localStorage.setItem('jami-settings-v1', JSON.stringify(settings)), englishSettings());
  await page.goto('/#/quran/1/1');
  await expect(page.locator('.surah-header h2')).toHaveText('Al-Faatiha');
  await expect(page.locator('.verse-row').first().locator('.ayah-content')).toHaveAttribute('dir', 'rtl');
  await page.goto('/#/library/risalat-al-tawhid');
  await expect(page.locator('.book-detail-info')).toContainText('First edition · 1315 AH · 1897 CE');
  await expect(page.locator('.book-detail-info')).toContainText('Scanned PDF · 144 pages');
  await page.goto('/#/hadith/nawawi/1');
  await expect(page.locator('.hadith-list-title')).toContainText('Al-Arba’in al-Nawawiyyah');
  await expect(page.locator('.hadith-list-title')).toContainText('Imam Yahya ibn Sharaf an-Nawawi');
  await page.goto('/#/scholars');
  await expect(page.locator('.scholar-card').first()).toContainText('Hanbali school');
});

test('English adhkar shows the bundled translation without changing the Arabic source', async ({ page }) => {
  await page.addInitScript((settings) => localStorage.setItem('jami-settings-v1', JSON.stringify(settings)), englishSettings());
  await page.goto('/#/adhkar/morning');
  await expect(page.locator('.dhikr-text').first()).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('.dhikr-translation').first()).toBeVisible();
  await expect(page.locator('.dhikr-translation').first()).toHaveAttribute('lang', 'en');
});
