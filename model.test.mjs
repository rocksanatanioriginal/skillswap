import test from 'node:test';
import assert from 'node:assert/strict';
import { seed, book, cancel, complete, review, addOffer, balance, rating, openSlots,
  save, load, refundAmount, HOUR } from './model.mjs';

const now = Date.now();
function reserve(state, index, slot = 0) {
  const offer = state.offers[index];
  return book(state, offer.id, offer.slots[slot].id, now);
}

test('booking, immediate debit, slot lock, refund and rebooking', () => {
  const state = seed(now);
  assert.equal(balance(state, 'arjun'), 10);
  const id = reserve(state, 1);
  assert.equal(balance(state, 'arjun'), 7);
  assert.equal(balance(state, 'leena'), 5);
  assert.throws(() => reserve(state, 1), /already/);
  assert.equal(cancel(state, id, now), 3);
  assert.equal(balance(state, 'arjun'), 10);
  assert.throws(() => cancel(state, id, now));
  assert.notEqual(reserve(state, 1), id);
  state.member = 'leena';
  assert.throws(() => complete(state, id, now + 5 * HOUR));
});

test('own, past, overlap, adjacent, active limit and insufficient funds', () => {
  const state = seed(now);
  assert.throws(() => reserve(state, 0), /own/);
  assert.throws(() => reserve(state, 1, 3), /past/);
  reserve(state, 1);
  assert.throws(() => reserve(state, 6), /overlap/);
  reserve(state, 2);
  reserve(state, 3);
  assert.throws(() => reserve(state, 2, 1), /3 active/);
  state.member = 'maya';
  assert.throws(() => reserve(state, 4, 1), /enough/);
  assert.equal(openSlots(state, state.offers[11], now).length, 0);
});

test('boundary, odd and zero-credit refunds, freed slot', () => {
  const state = seed(now);
  state.member = 'maya';
  assert.equal(refundAmount({start: now + 2 * HOUR, cost: 3}, now), 3);
  assert.equal(refundAmount({start: now + 2 * HOUR - 1, cost: 3}, now), 1);
  assert.equal(refundAmount({start: now + HOUR, cost: 1}, now), 0);
  assert.equal(cancel(state, 'SS-DEMO-LATE', now), 1);
  assert.equal(cancel(state, 'SS-DEMO-FULL', now), 3);
  assert.equal(balance(state, 'maya'), 8);
  assert.ok(openSlots(state, state.offers[0], now).some(slot => slot.id === 'seed-late'));
});

test('mentor earns once after start, learner rates once and cannot cancel', () => {
  const state = seed(now);
  const id = reserve(state, 1);
  assert.throws(() => review(state, id, 5));
  state.member = 'leena';
  assert.throws(() => complete(state, id, now), /start/);
  complete(state, id, now + 3 * HOUR);
  assert.equal(balance(state, 'leena'), 8);
  assert.throws(() => complete(state, id, now + 3 * HOUR));
  state.member = 'arjun';
  assert.throws(() => cancel(state, id));
  const before = rating(state, state.offers[1]);
  review(state, id, 1);
  assert.ok(rating(state, state.offers[1]) < before);
  assert.throws(() => review(state, id, 5));
});

test('offer validation and storage round trip', () => {
  const state = seed(now);
  const offer = {title: 'Guitar', description: '', category: 'Music', level: 'Beginner',
    duration: 30, cost: 2, times: [now + HOUR]};
  for (const change of [{times: []}, {title: ' '}, {cost: 6}, {times: [now - HOUR]}, {duration: 45}]) {
    assert.throws(() => addOffer(state, {...offer, ...change}, now));
  }
  addOffer(state, offer, now);
  reserve(state, 1);
  const storage = {setItem(key, value) { this[key] = value; }, getItem(key) { return this[key]; }};
  save(storage, state);
  assert.deepEqual(load(storage), state);
});

test('demo walkthrough reconciles every member after refresh', () => {
  const state = seed(now);
  state.member = 'maya';
  assert.equal(balance(state, 'maya'), 4);
  cancel(state, 'SS-DEMO-LATE', now);
  cancel(state, 'SS-DEMO-FULL', now);
  state.member = 'leena';
  complete(state, 'SS-DEMO-STARTED', now);
  state.member = 'kabir';
  review(state, 'SS-DEMO-STARTED', 2);
  const copy = JSON.parse(JSON.stringify(state));
  assert.equal(balance(copy, 'leena'), 8);
  assert.equal(balance(copy, 'maya'), 8);
  assert.equal(balance(copy, 'kabir'), 7);
  assert.equal(rating(copy, copy.offers[1]), 11 / 3);
  assert.throws(() => review(copy, 'SS-DEMO-STARTED', 4));
});

test('failed and repeated actions leave the entire record untouched', () => {
  const state = seed(now);
  const snapshot = structuredClone(state);
  assert.throws(() => cancel(state, 'SS-DEMO-FULL', now));
  assert.throws(() => complete(state, 'SS-DEMO-STARTED', now));
  assert.throws(() => reserve(state, 11));
  assert.throws(() => book(state, 'offer-2', 'missing', now));
  assert.deepEqual(state, snapshot);
});

test('mentors cannot teach two overlapping lessons or learn during a lesson', () => {
  const state = seed(now);
  reserve(state, 1);
  state.member = 'kabir';
  state.offers[5].slots[0].start = now + 2.5 * HOUR;
  assert.throws(() => reserve(state, 5), /mentor/);
  state.member = 'leena';
  assert.throws(() => reserve(state, 6), /mentor/);
  reserve(state, 2);
});
