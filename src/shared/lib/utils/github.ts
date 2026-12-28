/**
 * Contribution levels (0-4) for the last year, as `weeks[week][weekday]`.
 * Read from GitHub's public contributions page (no token needed). The site is
 * static, so this runs at build time and the graph reflects the last deploy.
 */
export type ContributionWeeks = number[][];

const WEEKS = 53;
const DAYS = 7;

// One request per user per server process (dev re-renders the page on every request).
const cache = new Map<string, Promise<ContributionWeeks>>();

export function getContributions(user: string): Promise<ContributionWeeks> {
  let entry = cache.get(user);
  if (!entry) {
    entry = fetchContributions(user);
    cache.set(user, entry);
  }
  return entry;
}

async function fetchContributions(user: string): Promise<ContributionWeeks> {
  try {
    const res = await fetch(
      `https://github.com/users/${encodeURIComponent(user)}/contributions`,
      { signal: AbortSignal.timeout(10_000) },
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();

    // Each day cell looks like: id="contribution-day-component-{weekday}-{week}" data-level="{0-4}"
    const re = /contribution-day-component-(\d+)-(\d+)"\s+data-level="(\d)"/g;
    const weeks: ContributionWeeks = [];
    for (const [, day, week, level] of html.matchAll(re)) {
      (weeks[Number(week)] ??= Array(DAYS).fill(0))[Number(day)] = Number(level);
    }
    if (weeks.length === 0) throw new Error("no contribution cells found");

    // Partial first/last weeks leave holes; fill them so the grid tiles cleanly.
    return Array.from({ length: weeks.length }, (_, i) => weeks[i] ?? Array(DAYS).fill(0));
  } catch (err) {
    console.warn(`[github] could not load contributions for ${user}:`, err);
    cache.delete(user); // retry on the next call instead of caching the failure
    return Array.from({ length: WEEKS }, () => Array(DAYS).fill(0));
  }
}
