'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const analytics = require('./analytics.js');

test('usage totals are local, limited to known counters, and erasable', () => {
  const values = new Map();
  const storage = { getItem: (key) => values.get(key), setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key) };
  const tracker = analytics.create(storage);
  tracker.track('battles');
  tracker.track('battles');
  tracker.track('unknown');
  assert.deepEqual(tracker.read(), { sessions: 0, adventures: 0, battles: 2, wins: 0, losses: 0 });
  assert.equal(values.size, 1);
  tracker.clear();
  assert.equal(tracker.read().battles, 0);
});

test('unavailable storage does not interrupt gameplay', () => {
  const fail = () => { throw new Error('Storage unavailable'); };
  const tracker = analytics.create({ getItem: fail, setItem: fail, removeItem: fail });
  assert.doesNotThrow(() => { tracker.track('sessions'); tracker.clear(); });
  assert.equal(tracker.read().sessions, 0);
});