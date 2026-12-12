import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateAttendance as calc, countRemainingLectures } from '../services/attendanceCalc.js';

const cfg = { required: 75, safe: 85, critical: 65 };

test('percentage and absent', () => {
  const r = calc({ conducted: 40, attended: 30 }, null, cfg);
  assert.equal(r.percentage, 75);
  assert.equal(r.absent, 10);
});

test('max bunks: 30/40 is exactly 75% -> 0 bunks', () => {
  assert.equal(calc({ conducted: 40, attended: 30 }, null, cfg).maxBunks, 0);
});

test('max bunks: floor(36/0.75 - 40) = 8', () => {
  const r = calc({ conducted: 40, attended: 36 }, null, cfg);
  assert.equal(r.maxBunks, 8);
  // verify: missing 8 more -> 36/48 = 75%
  assert.ok(36 * 100 >= 75 * 48);
  assert.ok(36 * 100 < 75 * 49);
});

test('float edge case: 3 attended of 4 conducted -> floor(3/0.75 - 4) = 0', () => {
  assert.equal(calc({ conducted: 4, attended: 3 }, null, cfg).maxBunks, 0);
});

test('float edge case: 9/12 and 15/20 are exactly 75%', () => {
  assert.equal(calc({ conducted: 12, attended: 9 }, null, cfg).maxBunks, 0);
  assert.equal(calc({ conducted: 20, attended: 15 }, null, cfg).maxBunks, 0);
});

test('required lectures: ceil((0.75*40 - 20)/0.25) = 40', () => {
  const r = calc({ conducted: 40, attended: 20 }, null, cfg);
  assert.equal(r.requiredLectures, 40);
  assert.ok((20 + 40) * 100 >= 75 * (40 + 40));
});

test('required lectures rounds up: 28/40 -> ceil(8) ... 74/100 -> 4', () => {
  assert.equal(calc({ conducted: 40, attended: 28 }, null, cfg).requiredLectures, 8);
  assert.equal(calc({ conducted: 100, attended: 74 }, null, cfg).requiredLectures, 4);
  const r = calc({ conducted: 100, attended: 74 }, null, cfg);
  assert.ok((74 + 4) * 100 >= 75 * 104);
  assert.ok((74 + 3) * 100 < 75 * 103);
});

test('status bands: safe, good, warning, critical', () => {
  assert.equal(calc({ conducted: 100, attended: 90 }, null, cfg).status, 'safe');
  assert.equal(calc({ conducted: 100, attended: 80 }, null, cfg).status, 'good');
  assert.equal(calc({ conducted: 100, attended: 70 }, null, cfg).status, 'warning');
  assert.equal(calc({ conducted: 100, attended: 50 }, null, cfg).status, 'critical');
});

test('thresholds are configurable', () => {
  const strict = { required: 80, safe: 90, critical: 70 };
  const r = calc({ conducted: 100, attended: 78 }, null, strict);
  assert.equal(r.status, 'warning');
  assert.equal(r.requiredLectures, Math.ceil((80 * 100 - 100 * 78) / 20));
});

test('zero lectures conducted does not divide by zero', () => {
  const r = calc({ conducted: 0, attended: 0 }, 10, cfg);
  assert.equal(r.percentage, 0);
  assert.equal(r.status, 'no-data');
  assert.equal(r.maxBunks, 0);
});

test('planning: cannot reach 75% when remaining lectures are insufficient', () => {
  const r = calc({ conducted: 40, attended: 20 }, 10, cfg); // needs 40, only 10 left
  assert.equal(r.canReachRequired, false);
  assert.match(r.planningMessage, /cannot be reached/);
});

test('planning: can reach when enough lectures remain', () => {
  const r = calc({ conducted: 40, attended: 28 }, 20, cfg); // needs 8
  assert.equal(r.canReachRequired, true);
});

test('planning: safe bunks are capped by remaining lectures', () => {
  const r = calc({ conducted: 40, attended: 40 }, 5, cfg); // maxBunks 13, only 5 left
  assert.equal(r.safeBunksInRemaining, 5);
});

test('remaining lectures counted from timetable between dates', () => {
  // Mon+Wed classes; 2026-11-30 is Monday. Mon 30 Nov .. Sun 6 Dec -> Mon, Wed = 2
  const entries = [{ day: 1 }, { day: 3 }];
  assert.equal(countRemainingLectures(entries, '2026-11-30', '2026-12-06'), 2);
  assert.equal(countRemainingLectures(entries, '2026-11-30', '2026-12-13'), 4);
  // today's Monday class already held
  assert.equal(countRemainingLectures(entries, '2026-11-30', '2026-12-06', 1), 1);
  assert.equal(countRemainingLectures(entries, '2026-12-10', '2026-12-01'), 0);
});
