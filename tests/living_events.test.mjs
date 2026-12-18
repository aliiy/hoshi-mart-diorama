import test from 'node:test';
import assert from 'node:assert/strict';
import { createLivingDirector } from '../src/scene/living_events.js';

const closeTo = (actual, expected, epsilon = 1e-6) => {
  assert.ok(Math.abs(actual - expected) <= epsilon, `${actual} is not within ${epsilon} of ${expected}`);
};

test('the first passer-by is announced by a quiet cue before entering', () => {
  const director = createLivingDirector({ seed: 20261217 });
  assert.equal(director.snapshot(0).phase, 'idle');
  const cue = director.snapshot(13);
  assert.equal(cue.phase, 'anticipation');
  assert.ok(cue.cue > 0 && cue.cue < 1);
  const start = director.snapshot(16);
  assert.equal(start.phase, 'active');
  assert.equal(start.eventIndex, 0);
  closeTo(start.eventProgress, 0);
});

test('the door opens for the shop visit and closes after the guest leaves', () => {
  const director = createLivingDirector({ seed: 7 });
  const beforeDoor = director.snapshot(23);
  assert.equal(beforeDoor.door, 0);
  const entering = director.snapshot(27.2);
  assert.ok(entering.door > 0.95, `expected an open door, received ${entering.door}`);
  const inside = director.snapshot(30);
  assert.ok(inside.interiorFocus > 0.9);
  const afterLeaving = director.snapshot(45.5);
  assert.equal(afterLeaving.door, 0);
});

test('traffic is held red only while the crossing is occupied', () => {
  const director = createLivingDirector({ seed: 11 });
  assert.equal(director.snapshot(8).trafficHold, 0);
  assert.ok(director.snapshot(19.5).trafficHold > 0.95);
  assert.equal(director.snapshot(29).trafficHold, 0);
});

test('a gust rises during the cue and settles before the event ends', () => {
  const director = createLivingDirector({ seed: 19 });
  assert.equal(director.snapshot(5).gust, 0);
  assert.ok(director.snapshot(18).gust > 0.6);
  assert.equal(director.snapshot(32).gust, 0);
});

test('upcoming visits keep a quiet gap and differ with the seed', () => {
  const first = createLivingDirector({ seed: 101 });
  const second = createLivingDirector({ seed: 101 });
  const different = createLivingDirector({ seed: 909 });
  const starts = (director) => {
    const found = [];
    let wasActive = false;
    for (let t = 0; t <= 160; t += 0.1) {
      const active = director.snapshot(t).phase === 'active';
      if (active && !wasActive) found.push(+t.toFixed(1));
      wasActive = active;
    }
    return found;
  };
  const a = starts(first);
  assert.equal(a.length, 3);
  assert.ok(a[1] - a[0] >= 45 && a[1] - a[0] <= 75);
  assert.ok(a[2] - a[1] >= 45 && a[2] - a[1] <= 75);
  assert.deepEqual(a, starts(second));
  assert.notDeepEqual(a, starts(different));
});

test('the same seed produces the same guest variations', () => {
  const a = createLivingDirector({ seed: 44 });
  const b = createLivingDirector({ seed: 44 });
  assert.deepEqual(a.snapshot(20).variant, b.snapshot(20).variant);
});

test('a manually triggered visit suppresses an overlapping scheduled visit and settles to idle', () => {
  const director = createLivingDirector({ seed: 73 });
  const triggered = director.trigger(3);
  assert.equal(triggered.variant.hasGust, true);
  const crossing = director.snapshot(8);
  assert.equal(crossing.phase, 'active');
  assert.ok(crossing.gust > 0.9);
  const quietAgain = director.snapshot(3 + 36 + 5 + 0.25);
  assert.equal(quietAgain.phase, 'idle');
  assert.equal(quietAgain.eventIndex, -1);
});
