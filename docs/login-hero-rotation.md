# Login hero rotation

Built locally Dec 8, 2026. NOT pushed to production yet — Alan's tap to commit/push.

## How it works

`src/app/login/page.tsx` picks one hero photo per week. The pick changes
every Sunday (UTC) and is a pure function of the date: no stored state, no
scheduled job, everyone sees the same destination in the same week. Within
each 30-week cycle the order is shuffled (FNV-1a hash seeded by cycle
number), so nothing repeats until all 30 have had their week, and the order
reshuffles each cycle. If destination data fails to load, it falls back to
the bundled Serengeti image exactly as before. The caption follows the
photo (destination name, peak season, population) as it already did.

## The curated 30

`CURATED_HERO_SLUGS` in `src/app/login/page.tsx`. Quality bar, verified
live Dec 8, 2026 against the real login panel (desktop portrait half,
mobile wide banner, cover crop):

- 1920px wide, or 1280px for the three true portraits (France, Iceland,
  Zambia — a 1280px portrait still out-resolves the panel slice)
- Aspect ratio 1.3–2.1, so neither crop turns into a sliver
- Each file under ~1.1MB at its served width

Regional spread: Africa 6, Asia 7, Europe 7, Americas 6, Oceania/Polar 4.
Thirty images at one a week is thirty weeks before a repeat.

## Photo replacements (Dec 8, 2026)

`src/lib/destination-photos.ts` — these fix the destination page headers
too, not just the rotation:

- Tibet: old URL 404'd. Replaced with Potala Palace in Lhasa
  (1920x1266, 754KB). Its destination header was broken as well.
- Replaced sub-1000px sources with 1920px Wikimedia versions of the same
  subject: Kyrgyzstan (was 749x384), Belize (662x515), Bolivia (856x642),
  Ecuador (900x462), Honduras (800x600), Uruguay (900x505).
- Replaced extreme panoramas with standard landscapes of the same
  subject: New Zealand (was 2.76:1), Malaysian Borneo (was 2.58:1).
- Replaced heavy unscaled originals with 1920px thumbs: Argentina (was
  1.85MB), Myanmar (was 1.39MB).
- Slimmed the three portraits to 1280px thumbs: France 1125KB to 486KB,
  Iceland 948KB to 601KB, Zambia 2070KB to 934KB.

## Verification (Dec 8, 2026)

- All 98 library photos measured live (dimensions, bytes, HTTP status);
  all 11 replacements and 3 slimmed portraits re-fetched and measured.
- `npx tsc --noEmit` clean.
- Rotation simulated over two full cycles: 30 unique picks per cycle, no
  repeats, order differs between cycles. Sunday tick-over checked against
  real dates (Dec 13, 2026 is week 2972; the current cycle began Nov 29).
- `npm run build` fails in this VM only: Next cannot fetch Open Sans from
  Google Fonts (egress proxy). Unrelated to this change.

## Caveat

A destination with a custom photo set in Firestore still wins over the
bundled photo for its own week, by design (see `getAllDestinations` in
`src/lib/queries.ts`). If a curated slug ever shows a weak photo live,
check its Firestore `image_url` first.
