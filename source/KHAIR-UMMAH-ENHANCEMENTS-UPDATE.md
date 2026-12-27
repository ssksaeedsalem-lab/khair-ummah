# Khair Ummah — prayer and multiplied-adhkar enhancements

**Report date:** 2026-12-26 (Asia/Dubai)  
**Status:** implemented, validated, and published to GitHub Pages. The public site and staging repository now contain this enhancement release.

## Implemented

### Shared prayer experience

- One `PrayerProvider` is shared by the homepage and the prayer-times page.
- Six display rows remain **Fajr, Sunrise, Dhuhr, Asr, Maghrib, Isha**; next-prayer selection and tomorrow-Fajr handling remain separate from those six rows.
- Browser geolocation, submit-only place search, manual coordinates, five Aladhan calculation methods, persistent preferences, date/location/method-matched cache, retryable API errors, and 12/24-hour display are included.
- The next prayer and countdown use the location's API timezone. Optional browser notifications can be enabled independently for each obligatory prayer while the app remains open.
- Photon is used only for deliberate searches or a new GPS reverse lookup, with throttling, caching, OpenStreetMap attribution, local exact-match results, and manual fallback.

### Verified multiplied adhkar

- Seven category groups contain **12 primary-reference entries**, plus **one separately marked additional-formula card**.
- Arabic wording, English translations, references, source-specific grades, evidenced counts, and stated virtues are presented separately. Counters appear only where the data has a numeric `repeat` value.
- Arabic and English search works across category names, formulas, translations, counts, references, and virtues. Save, copy, share, global search, and bookmarks are integrated.
- The category card now displays the actual number of primary formulas rather than the number of groups.
- The Abu Dawud 1500 route remains **Da'if (Al-Albani)** and the Tirmidhi 3568 route remains **Hasan (Darussalam)**; their wording and grades are not merged. The Abu Dawud 1516 grade is shown as **Sahih (Al-Albani)**, matching the fetched source.
- The supplied images were not used as religious-text authority. No adhan audio was bundled or autoplayed.

### Presentation and integration

- Responsive Arabic/English desert-gold styling is retained across the new prayer and adhkar interfaces.
- Multiplied-adhkar entries are available through the global search and saved-items views, with a route back to the source-specific card.

## Verification

- `npx playwright test --reporter=line`: **63/63 passed**.
- `VITE_BASE_PATH=/khair-ummah/ npm run build`: **passed**, **1,614 modules**, Vite production build and PWA generation completed; **33 precache entries / 5,017.01 KiB**.
- Production-base-path browser check: **4/4 configurations passed** — Arabic/English at 1440×900 and 390×844. Home and prayer page each rendered six rows; the adhkar route rendered seven groups plus one additional card; no horizontal overflow, page errors, or failed local responses were found.
- Evidence: `.research/enhancement-production-check.json` and the reusable `.research/enhancement-production-check.mjs`.
- Live provider checks: Aladhan returned HTTP 200 / code 200 with `Asia/Dubai` and all six timings; Photon returned HTTP 200 with a result. These are point-in-time availability checks, not guarantees of future service. Evidence: `.research/enhancement-live-check.json`.
- Public deployment check: `https://ssksaeedsalem-lab.github.io/khair-ummah/` returned HTTP 200; the published JavaScript asset, six prayer rows, eight adhkar sections (seven groups plus the additional card), and the Tirmidhi source link were verified in Chromium with no page errors.

## Primary text checks

The selected cards were checked against the linked primary pages, including:

- [Sahih al-Bukhari 6405](https://sunnah.com/bukhari:6405) and [Sahih Muslim 2691](https://sunnah.com/muslim:2691)
- [Sahih Muslim 2726a](https://sunnah.com/muslim:2726) and [Sahih Muslim 597a](https://sunnah.com/muslim:597a)
- [Sunan Abi Dawud 1516](https://sunnah.com/abudawud:1516)
- [Sahih al-Bukhari 6306](https://sunnah.com/bukhari:6306), [6409](https://sunnah.com/bukhari:6409), and [3370](https://sunnah.com/bukhari:3370)
- [Sahih Muslim 384](https://sunnah.com/muslim:384)
- [Jami at-Tirmidhi 3568](https://sunnah.com/tirmidhi:3568) and [Sunan Abi Dawud 1500](https://sunnah.com/abudawud:1500)

## Boundaries and release state

- Notifications require the app to remain open; background push is not implemented. Physical-device geolocation, installation, and notification behavior were not tested.
- External prayer and place services require connectivity. Cached timings remain subject to their date/location/method matching rules.
- The verified-image fallback remains in effect: images are not treated as authority for religious wording.
- Adhan audio remains excluded because redistribution rights are unverified.
- Published at `https://ssksaeedsalem-lab.github.io/khair-ummah/` from commit `d90a326b756358357f80df0f6a54ee3caf4b6ec8`; the GitHub Pages build completed and the public browser check passed.
