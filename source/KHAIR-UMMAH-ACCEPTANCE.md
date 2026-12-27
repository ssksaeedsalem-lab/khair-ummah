# خير أمة — Khair Ummah remediation acceptance report

## Status

The remediation is implemented and the final automated/live checks pass. This is not a claim of physical-device installation, physical speaker listening, exhaustive playback of every ayah, or legal clearance for every third-party recording.

## Implemented

- **Clip-first ayah playback:** each ayah button uses MP3Quran's exact `/clip?ayah=...` endpoint. The explicit **MP3Quran · تلاوة السورة كاملة** control starts full-surah mode at ayah 1.
- **Playback state:** play/pause, previous/next, selected-ayah start, current-ayah highlighting, automatic next-ayah playback (including surah boundaries), continuous on/off, repeat-one, loading states, and retry controls are wired to one media element.
- **Recovery:** bounded retries honor provider delays; a missing clip can fall back once to a surah file using verified ayah timings; full-surah failure can fall back to the exact clip. Offline recovery resumes the same item.
- **Reciters:** persistent selection and safe reciter changes during playback. Abdul Basit uses the verified **Hafs murattal r3** recording, not the mujawwad r1 recording.
- **PWA:** bilingual خير أمة/Khair Ummah manifest, custom icons/maskable icons, Apple touch icon, six portrait splash assets, service worker, standalone display, and startup capture of the native install prompt. Settings includes Android/desktop prompting and iPhone Share → Add to Home Screen instructions.
- **UI/performance:** the light Sand Beige/Warm Cream/Ivory/Desert Gold/Pale Peach identity and Arabic branding are preserved. Mobile navigation labels no longer clip. Reveals use lightweight Intersection Observer/CSS behavior with reduced-motion fallback. The large Quran dataset is lazy-loaded only when needed; covers are lazy-loaded and the app shell is precached.

## APIs, sources, and rights boundaries

- Local Qur’an text: **Tanzil Quran Text via AlQuran Cloud**, Uthmani, CC BY 3.0, with the Tanzil notice and link retained. Tanzil's documented unnumbered Basmalah encoding is retained; the app splits it for display only without changing source characters.
- Audio: **MP3Quran v4** keyless catalogue, surah files, exact ayah clips, and ayah timings. Audio is streamed from the source and is not rehosted or precached.
- Tafsir: AlQuran Cloud on demand; Quran.com editions remain external links. Quran Foundation's public API was used only for independent verification; no Quran Foundation response text or raw metadata payload is bundled in `dist`.
- The Quran Foundation developer terms were reviewed, including content display, storage/offline-copy, direct-audio, credit, and redistribution restrictions. This report is not legal advice or a substitute for rights-holder review.

## Available reciters and live playback

| Reciter | Arabic name | MP3Quran code / style | Live ayah 3 clip | Live full surah 1 |
|---|---|---|---:|---:|
| Mishary Rashid Alafasy | مشاري راشد العفاسي | `mishary-alafasy/r1` · murattal | 4.362449 s · PASS | 51.931378 s · PASS |
| Mohamed Siddiq El-Minshawi | محمد صديق المنشاوي | `muhammad-minshawi/r1` · murattal | 3.369796 s · PASS | 51.965567 s · PASS |
| Mahmoud Khalil Al-Hussary | محمود خليل الحصري | `mahmoud-husary/r1` · murattal | 4.075102 s · PASS | 56.824313 s · PASS |
| Ali Jaber | علي جابر | `ali-jaber/r1` · murattal | 4.623673 s · PASS | 57.025292 s · PASS |
| Abdul Basit Abdus Samad | عبد الباسط عبد الصمد | `abdulbasit-abdulsamad/r3` · Hafs murattal | 3.500408 s · PASS | 47.052250 s · PASS |
| Abdul Rahman Al-Sudais | عبد الرحمن السديس | `abdurrahman-sudais/r1` · murattal | 1.488980 s · PASS | 36.075067 s · PASS |

Fresh headless Chromium probes on the production preview recorded advancing `currentTime`, `readyState 4`, clip **302→206** responses, full-surah **301→206** responses, and no page/audio errors for all six reciters. Artifact: `.research/live-all-post-edit.json`.

**Coverage limit:** these are real-provider checks of surah 1 and exact ayah 3 for every reciter, not live playback of all 6,236 ayahs or a physical listening test. The older broad audio audit predates the Abdul Basit/Sudais mapping corrections and is not cited as current proof.

## Qur’an completeness and independent verification

- Local integrity: **114/114 surahs**, **6,236/6,236 ayahs**, sequential global numbers, sequential ayah numbers, matching metadata counts, valid page/juz ranges, seven valid daily references, and zero empty/placeholder findings. SHA-256: `3f71fc5ad4dd7f9f9cc5fa1766e36eb26f5eb2da32aea9055828a21919bd9731`.
- Tanzil display split: **112/112** applicable first-ayah Basmalah splits passed; prefix + remainder equals the original source text.
- Independent Quran Foundation comparison: **114/114 surahs**, **6,236/6,236 ayahs**, exact verse order, zero missing/extra keys, zero surah-count mismatches, zero canonical Arabic-name mismatches, zero revelation-place mismatches, and zero canonical text mismatches.
- The independent comparison explicitly accounts for Tanzil's unnumbered Basmalah lines and normalizes Unicode/Quranic annotation and orthographic variants. It is **not byte-for-byte equality or scholarly certification**. Artifact: `.research/qurancom-independent-current.json`.
- Local integrity artifact: `.research/quran-integrity-final.json`.

## PWA and offline verification

Final production Chromium checks reported:

- Manifest name includes **خير أمة — Khair Ummah**, `display: standalone`, `start_url: /`, five icons.
- `installabilityErrors: []` (a browser signal, not physical installation proof).
- **38** precache entries; Qur’an asset and icon present; **0 MP3 entries** and no PDFs precached.
- Offline Qur’an reader loaded all seven Al-Fatihah verses; offline library loaded three cards and all covers.
- Mobile navigation, reduced-motion visibility, and overflow checks passed.

Artifacts: `.research/final-production-smoke.json` and `.research/final-responsive-post-edit.json`.

**Offline boundary:** the app shell, local Qur’an text, local library, bookmarks, and preferences can work offline after caching. MP3Quran audio and external tafsir require a connection; offline audio is not claimed.

## Tests and build

- `npx playwright test --reporter=line`: **35/35 passed** (52.3 s), including real-state audio mocks, clip/full-surah fallback, reciter changes, offline recovery, PWA prompt capture, iOS instructions, responsive routes, and reduced motion. Mocks are regression tests, not live-provider proof.
- `npm run build`: **exit 0**, **1,607 modules**, **38 precache entries / 5,183.98 KiB**.
- Responsive sweep: **9/9 desktop** and **9/9 mobile** route checks passed; home did not load the Quran dataset before the reader, and reduced motion left zero pending reveals.

## Latest visual adjustment

- Removed the home hero's sand-colored fill, geometric sand pattern, and sun circle as requested. The wave/plant artwork, “اقرأ · تأمل · اعمل” tagline, controls, and the surrounding light desert palette remain. Desktop and mobile renders have no horizontal overflow.

## Remaining attention

1. Deploy over **HTTPS** and test actual Android installation plus iPhone Safari **Add to Home Screen**, standalone launch, icons, and splash behavior on physical devices.
2. Listen on physical Android/iOS devices and speakers. Exhaustive live playback of every ayah/reciter combination remains unperformed; do not represent the representative probes as exhaustive proof.
3. Complete rights-holder/legal review for recordings and any third-party material before publication or redistribution. The Tanzil attribution and no-alteration conditions must remain intact.
4. Keep the offline disclosure accurate: no offline recitation cache is currently provided.
