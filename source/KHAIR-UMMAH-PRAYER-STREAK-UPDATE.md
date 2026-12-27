# Khair Ummah — prayer times and reading-streak update

**Status:** implemented and verified on the local production preview. This report supersedes earlier statements about the removed Library/PDF catalogue. Public deployment and physical-device validation are separate release checks.

## Implemented

- **Prayer times:** automatic browser geolocation, manual coordinates, five Aladhan calculation methods, persistent location/method preferences, next-prayer countdown, and location/method/date-matched cached timings.
- **Failure handling:** denied, unsupported, unavailable, and timed-out geolocation states retain manual entry. API errors offer retry; a failed refresh does not discard matching cached timings.
- **Notifications:** optional browser permission, persistent preference, and prayer notifications while the page remains open. Clearing app data also clears prayer preferences.
- **Reading streak:** one local reading day per Qur’an reader visit, persistent storage, current/longest streak displays, and no duplicate days across reloads or surah/page/juz modes.
- **Navigation and cleanup:** prayer routing/navigation replaced the Library destination; obsolete Library/PDF components, scans, covers, license files, dependencies, styles, and tests were removed.
- **Shared links:** Qur’an and hadith share URLs now preserve the configured GitHub Pages `/khair-ummah/` base path.

## Verification

- Playwright: **55/55 tests passed**, including focused prayer helper, geolocation, manual-coordinate, API failure/retry, cache, notification permission/delivery, reading-day persistence, and base-path sharing tests.
- Production build: **1,607 modules**, **33 precache entries / 4,948.27 KiB**. No PDF.js chunks, scanned books, or book covers are emitted.
- Local production preview at `/khair-ummah/`: live Aladhan timings loaded for Al Ain; reading day survived reload; shared URL retained the base path; service worker activated with 33 cached entries; manifest loaded; home, prayer, and Qur’an page layouts had no mobile horizontal overflow; zero page errors and zero failed local responses.
- The live Aladhan check is one provider response, not a guarantee of future availability or mosque-specific iqamah times.

## Boundaries

Browser notifications require the page to remain open; full background push is not implemented. Physical Android/iOS installation and notification behavior, real-device geolocation permission prompts, and rights-holder/legal review remain outside this automated verification.
