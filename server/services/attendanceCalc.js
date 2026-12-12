// Pure attendance maths - no database access, so it is easy to unit test.
// Integer arithmetic is used on purpose: floor(attended / 0.75 - conducted) can be
// off by one in floating point (e.g. 3 / 0.75 = 3.9999...), so we multiply through.

export const getConfig = (env = process.env) => ({
  required: Math.round(Number(env.ATTENDANCE_REQUIRED) || 75), // minimum %
  safe: Math.round(Number(env.ATTENDANCE_SAFE) || 85), // at/above = "safe"
  critical: Math.round(Number(env.ATTENDANCE_CRITICAL) || 65), // below = "critical"
});

const round2 = (n) => Math.round(n * 100) / 100;

export function calculateAttendance({ conducted, attended }, remaining = null, cfg = getConfig()) {
  const p = cfg.required;
  const absent = conducted - attended;
  const percentage = conducted > 0 ? round2((attended * 100) / conducted) : 0;
  const meets = conducted === 0 || attended * 100 >= p * conducted;

  let status = 'no-data';
  if (conducted > 0) {
    if (!meets) status = attended * 100 < cfg.critical * conducted ? 'critical' : 'warning';
    else status = attended * 100 >= cfg.safe * conducted ? 'safe' : 'good';
  }

  // Maximum Bunks = floor(attended / 0.75 - conducted)           (when >= 75%)
  const maxBunks = conducted > 0 && meets ? Math.floor((100 * attended - p * conducted) / p) : 0;
  // Required = ceil((0.75 * conducted - attended) / 0.25)        (when < 75%)
  const requiredLectures = conducted > 0 && !meets ? Math.ceil((p * conducted - 100 * attended) / (100 - p)) : 0;

  const result = {
    conducted, attended, absent, percentage, status,
    meetsRequirement: meets, maxBunks, requiredLectures,
    remainingScheduled: remaining, canReachRequired: true, planningMessage: '',
  };

  if (conducted === 0) {
    result.planningMessage = 'No lectures have been conducted yet.';
    return result;
  }

  if (remaining !== null) {
    const maxPossible = round2(((attended + remaining) * 100) / (conducted + remaining));
    result.maxPossiblePercentage = maxPossible;
    if (!meets) {
      result.canReachRequired = requiredLectures <= remaining;
      result.planningMessage = result.canReachRequired
        ? `Attend the next ${requiredLectures} lecture${requiredLectures === 1 ? '' : 's'} in a row to reach ${p}%. ${remaining} are scheduled.`
        : `Only ${remaining} lecture${remaining === 1 ? ' is' : 's are'} scheduled but ${requiredLectures} are needed, so ${p}% cannot be reached even with full attendance (best possible: ${maxPossible}%). Please contact your faculty.`;
    } else {
      const usable = Math.min(maxBunks, remaining);
      result.safeBunksInRemaining = usable;
      result.planningMessage = `You can miss up to ${usable} of the ${remaining} remaining lectures and stay at or above ${p}%.`;
    }
  } else {
    result.planningMessage = meets
      ? `You can miss up to ${maxBunks} more lecture${maxBunks === 1 ? '' : 's'} and stay at or above ${p}%.`
      : `Attend the next ${requiredLectures} lecture${requiredLectures === 1 ? '' : 's'} in a row to reach ${p}%.`;
  }
  return result;
}

// Number of timetable lectures left from `fromISO` (inclusive) through `endISO` (inclusive).
// `entries` are timetable rows ({ day }). `alreadyHeldToday` removes today's slots already marked.
export function countRemainingLectures(entries, fromISO, endISO, alreadyHeldToday = 0) {
  if (!endISO || !entries.length) return endISO ? 0 : null;
  const perDay = Array(7).fill(0);
  entries.forEach((e) => { perDay[e.day] += 1; });

  const start = new Date(`${fromISO}T00:00:00.000Z`).getTime();
  const end = new Date(`${endISO}T00:00:00.000Z`).getTime();
  let total = 0;
  for (let t = start, guard = 0; t <= end && guard < 800; t += 86400000, guard += 1) {
    total += perDay[new Date(t).getUTCDay()];
  }
  return Math.max(0, total - alreadyHeldToday);
}
