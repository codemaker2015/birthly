export const RESERVED_SLUGS = ['admin', 'api', 'assets', 'login', 'signup', 'account', 'mfa', 'static'];

export function slugify(s) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
}

export function validateSlug(slug) {
  if (!slug) return 'Enter a URL path';
  if (slug.length < 2) return 'Must be at least 2 characters';
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return 'Use lowercase letters, numbers and single hyphens only';
  if (RESERVED_SLUGS.includes(slug)) return 'That path is reserved';
  return null;
}

export const browserTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

const POPULAR_ZONES = [
  'Asia/Kolkata', 'Europe/London', 'America/New_York', 'America/Los_Angeles', 'America/Chicago',
  'Europe/Paris', 'Europe/Berlin', 'Asia/Dubai', 'Asia/Singapore', 'Asia/Tokyo',
  'Australia/Sydney', 'Pacific/Auckland', 'UTC',
];

export function timeZoneOptions() {
  let all = [];
  try {
    all = Intl.supportedValuesOf('timeZone');
  } catch {
    all = POPULAR_ZONES;
  }
  if (!all.includes('UTC')) all = [...all, 'UTC'];
  const rest = all.filter((z) => !POPULAR_ZONES.includes(z));
  return { popular: POPULAR_ZONES.filter((z) => all.includes(z)), rest };
}

function zoneParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(date);
  const o = {};
  parts.forEach((p) => (o[p.type] = p.value));
  return o;
}

/** Offset (ms) of `timeZone` from UTC at the given instant. */
function zoneOffset(date, timeZone) {
  const o = zoneParts(date, timeZone);
  const asUtc = Date.UTC(+o.year, +o.month - 1, +o.day, +o.hour, +o.minute, +o.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/** Wall-clock "YYYY-MM-DDTHH:mm" in `timeZone` -> the real UTC instant (Date). */
export function zonedToUtc(local, timeZone) {
  const [d, t = '00:00'] = local.split('T');
  const [y, m, day] = d.split('-').map(Number);
  const [h, min] = t.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, day, h, min);
  let ts = guess - zoneOffset(new Date(guess), timeZone);
  ts = guess - zoneOffset(new Date(ts), timeZone); // second pass handles DST edges
  return new Date(ts);
}

/** ISO instant -> "YYYY-MM-DDTHH:mm" wall-clock in `timeZone` (for <input type="datetime-local">). */
export function utcToZonedInput(iso, timeZone) {
  const o = zoneParts(new Date(iso), timeZone);
  return `${o.year}-${o.month}-${o.day}T${o.hour}:${o.minute}`;
}

export function formatDateTime(iso, timeZone) {
  return new Intl.DateTimeFormat(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: timeZone || undefined, timeZoneName: 'short' }).format(new Date(iso));
}

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function preloadImages(urls, timeout = 7000) {
  const all = Promise.all(
    urls.map(
      (u) =>
        new Promise((res) => {
          const img = new Image();
          img.onload = img.onerror = () => res();
          img.src = u;
        })
    )
  );
  return Promise.race([all, wait(timeout)]);
}
