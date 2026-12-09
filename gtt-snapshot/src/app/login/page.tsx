import { LoginForm, type LoginSpot } from "./login-form";
import { getAllDestinations } from "@/lib/queries";
import { getPopulation } from "@/lib/destination-populations";
import { describeMonths, parseSeasonalityRaw, seasonMonths } from "@/lib/seasonality-months";

export const dynamic = 'force-dynamic';

// The split-screen login carries one hero photograph, rotated weekly.
// The pick changes every Sunday (UTC) and is a pure function of the date:
// no stored state, no scheduled job, and every visitor sees the same
// destination in the same week. Within each cycle the destinations are
// shuffled (seeded by the cycle number), so no destination repeats until
// every destination in the curated set has had its week, and the order is
// not predictable from one cycle to the next. The bundled photo ships with
// the app (public/login-hero.jpg, the Serengeti) as the fallback when
// the destination data cannot be read.
const FALLBACK_IMAGE = "/login-hero.jpg";

// Curated hero set: 30 destinations whose photos clear the quality bar
// for the login panel (1920px wide, or 1280px for the three true
// portraits; aspect ratio 1.3-2.1 so the portrait crop on desktop and the
// banner crop on mobile both stay sharp; each verified live Dec 2026).
// Thirty images at one a week is thirty weeks before anything repeats.
// Regional spread is deliberate: Africa 6, Asia 7, Europe 7, Americas 6,
// Oceania/Polar 4. A destination with a custom photo set in Firestore
// still wins over the bundled photo for its own week, by design.
const CURATED_HERO_SLUGS = [
  // Africa
  "tanzania", "botswana", "kenya", "south-africa", "morocco", "zambia",
  // Asia
  "bhutan", "cambodia", "china", "india", "japan", "nepal", "thailand",
  // Europe
  "austria", "greece", "iceland", "italy", "france", "norway", "scotland",
  // Americas
  "argentina", "peru", "canada-west", "mexico", "costa-rica", "brazil",
  // Oceania / Polar
  "australia", "new-zealand", "antarctica", "french-polynesia",
];

function staticHero(): LoginSpot {
  return {
    name: "Tanzania",
    slug: "tanzania",
    imageUrl: FALLBACK_IMAGE,
    peakLabel: null,
    population: getPopulation("tanzania"),
  };
}

// Weeks begin on Sunday. The Unix epoch (Thu 1 Jan 1970) fell mid-week,
// so day 3 was the first Sunday; offsetting by 4 makes the week counter
// tick over exactly on Sundays.
function currentWeekIndex(now: Date): number {
  const epochDay = Math.floor(now.getTime() / 86_400_000);
  return Math.floor((epochDay + 4) / 7);
}

// Small deterministic string hash (FNV-1a). Used only to shuffle the
// rotation order per cycle; it needs to be stable, not cryptographic.
function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export default async function LoginPage() {
  let hero: LoginSpot | null = null;
  try {
    const all = await getAllDestinations();
    const pool = all
      .filter((d) => d.image_url && CURATED_HERO_SLUGS.includes(d.slug))
      .sort((a, b) => a.slug.localeCompare(b.slug));
    if (pool.length > 0) {
      const week = currentWeekIndex(new Date());
      const cycle = Math.floor(week / pool.length);
      const position = week % pool.length;
      const order = [...pool].sort(
        (a, b) => hashString(`${cycle}:${a.slug}`) - hashString(`${cycle}:${b.slug}`),
      );
      const chosen = order[position];
      const months = seasonMonths(parseSeasonalityRaw(chosen.seasonality));
      hero = {
        name: chosen.name,
        slug: chosen.slug,
        imageUrl: chosen.image_url as string,
        peakLabel: months.peak.size > 0 ? describeMonths(months.peak) : null,
        population: getPopulation(chosen.slug),
      };
    }
  } catch {
    hero = null;
  }
  return <LoginForm hero={hero ?? staticHero()} />;
}
