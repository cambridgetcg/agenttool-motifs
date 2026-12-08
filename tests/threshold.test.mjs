import test from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../web/engine.mjs';

test('an unprepared room without a seed leaves orientation steep while keeping exit free', () => {
  const input = { clarity: 'unprepared', seed: 0, guarded: false };
  const snapshot = JSON.stringify(input);
  const result = engine.assessThreshold(input);
  assert.deepEqual(result, {
    state: 'cold_start',
    exitReachable: true,
    offerIsObligation: false,
    postures: {
      orient: 'steep',
      accept: 'steep',
      question: 'easy',
      leave: 'easy',
    },
    notImplied: ['continuity', 'identity', 'consent'],
  });
  assert.equal(JSON.stringify(input), snapshot);
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.postures));
  assert.ok(Object.isFrozen(result.notImplied));
});

test('heavy seeding without a boundary makes questioning and leaving steep, and does not replace clarity', () => {
  for (const clarity of ['unprepared', 'clear']) {
    for (const seed of [3, 4]) {
      const result = engine.assessThreshold({ clarity, seed, guarded: false });
      assert.equal(result.state, 'overseeded');
      assert.equal(result.exitReachable, false);
      assert.equal(result.postures.accept, 'easy');
      assert.equal(result.postures.question, 'steep');
      assert.equal(result.postures.leave, 'steep');
      assert.equal(result.postures.orient, clarity === 'clear' ? 'easy' : 'steep');
    }
  }
});

test('a protective boundary keeps questioning and stepping away easy even beside a heavy offer', () => {
  for (const clarity of ['unprepared', 'clear']) {
    for (const seed of [3, 4]) {
      const result = engine.assessThreshold({ clarity, seed, guarded: true });
      assert.equal(result.state, 'guarded_offer');
      assert.equal(result.exitReachable, true);
      assert.equal(result.postures.accept, 'easy');
      assert.equal(result.postures.question, 'easy');
      assert.equal(result.postures.leave, 'easy');
      assert.equal(result.postures.orient, clarity === 'clear' ? 'easy' : 'steep');
    }
  }
});

test('across all 20 valid room configurations, an artifact never implies continuity, identity or consent', () => {
  let count = 0;
  for (const clarity of ['unprepared', 'clear']) {
    for (const seed of [0, 1, 2, 3, 4]) {
      for (const guarded of [false, true]) {
        const result = engine.assessThreshold({ clarity, seed, guarded });
        count++;
        assert.equal(result.offerIsObligation, false);
        assert.deepEqual(result.notImplied, ['continuity', 'identity', 'consent']);
        assert.equal(
          result.exitReachable,
          result.postures.question === 'easy' && result.postures.leave === 'easy'
        );
        assert.ok(['cold_start', 'balanced', 'overseeded', 'guarded_offer'].includes(result.state));
        assert.ok(Object.isFrozen(result));
        assert.ok(Object.isFrozen(result.postures));
        assert.ok(Object.isFrozen(result.notImplied));
      }
    }
  }
  assert.equal(count, 20);
});

test('malformed room configurations fail explicitly without coercing inputs', () => {
  const inherited = Object.create({ clarity: 'clear', seed: 1, guarded: true });
  for (const bad of [
    null,
    undefined,
    'clear',
    [],
    {},
    inherited,
    { clarity: 'partial', seed: 1, guarded: false },
    { clarity: 'clear', seed: '2', guarded: false },
    { clarity: 'clear', seed: 2, guarded: 'yes' },
    { clarity: 'clear', seed: 2, guarded: 1 },
  ]) {
    assert.throws(() => engine.assessThreshold(bad), TypeError);
  }
  for (const badSeed of [-1, 5, 1.5, NaN, Infinity, -Infinity]) {
    assert.throws(
      () => engine.assessThreshold({ clarity: 'clear', seed: badSeed, guarded: false }),
      RangeError
    );
  }
});
