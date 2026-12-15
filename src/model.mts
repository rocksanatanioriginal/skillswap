interface Slot {
  id: string;
  start: number;
}

interface Offer {
  id: string;
  title: string;
  mentor: string;
  category: string;
  level: string;
  description: string;
  duration: number;
  cost: number;
  slots: Slot[];
  sampleRatings: number[];
}

interface Session {
  id: string;
  offerId: string;
  slotId: string;
  learner: string;
  mentor: string;
  start: number;
  duration: number;
  cost: number;
  status: 'Booked' | 'Completed' | 'Cancelled';
  rating: number | null;
}

interface LedgerEntry {
  member: string;
  sessionId: string;
  type: 'Booking' | 'Refund' | 'Earning';
  amount: number;
  date: number;
}

interface State {
  offers: Offer[];
  sessions: Session[];
  ledger: LedgerEntry[];
  member: string;
  nextId: number;
}

interface OfferInput {
  title: string;
  description: string;
  category: string;
  level: string;
  duration: number | string;
  cost: number | string;
  times: (string | number)[];
}

export const members = [
  { id: 'maya', name: 'Maya Rao', initials: 'MR' },
  { id: 'arjun', name: 'Shresth Kumar', initials: 'SK' },
  { id: 'leena', name: 'Leena Das', initials: 'LD' },
  { id: 'kabir', name: 'Kabir Sen', initials: 'KS' }
];
export const categories = ['Coding', 'Design', 'Music', 'Languages', 'Academics'];
export const levels = ['Beginner', 'Intermediate', 'Advanced'];
export const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const MINUTE = 60_000;
const catalog: [string, string, string, string, number, number, string][] = [
  ['Python from Scratch', 'arjun', 'Coding', 'Beginner', 60, 3, 'Write your first script and get comfortable with loops.'],
  ['Figma for Beginners', 'leena', 'Design', 'Beginner', 60, 3, 'Design a small screen with reusable components.'],
  ['Acoustic Guitar Basics', 'kabir', 'Music', 'Beginner', 30, 2, 'Learn three chords and play a simple progression.'],
  ['Conversational Spanish', 'maya', 'Languages', 'Beginner', 30, 2, 'Practise greetings and everyday conversations.'],
  ['React State Patterns', 'arjun', 'Coding', 'Advanced', 60, 5, 'Work through realistic component state problems.'],
  ['Typography & Layout', 'leena', 'Design', 'Intermediate', 60, 4, 'Build a type scale and improve a messy layout.'],
  ['Probability Essentials', 'maya', 'Academics', 'Intermediate', 60, 3, 'Solve exam-style probability questions together.'],
  ['Rhythm & Ear Training', 'kabir', 'Music', 'Intermediate', 30, 3, 'Recognise intervals and practise counting beats.'],
  ['Git & GitHub Basics', 'arjun', 'Coding', 'Beginner', 30, 1, 'Make a commit, create a branch and open a pull request.'],
  ['Motion Design Basics', 'leena', 'Design', 'Intermediate', 30, 4, 'Plan your first animation with timing and easing.'],
  ['Public Speaking Practice', 'kabir', 'Languages', 'Intermediate', 60, 3, 'Practise a short talk and get specific feedback.'],
  ['Linear Algebra Lab', 'maya', 'Academics', 'Advanced', 60, 5, 'Work through vector geometry and matrix operations.']
];

export function seed(now = Date.now()): State {
  const offers = catalog.map(([title, mentor, category, level, duration, cost, description], index) => ({
    id: 'offer-' + index, title, mentor, category, level, duration, cost, description,
    sampleRatings: [5, 3 + index % 3],
    slots: [0, 1, 2].map(slot => ({
      id: index + '-slot-' + slot,
      start: now + (index % 5 + 1) * HOUR + slot * 2 * DAY
    }))
  }));
  offers[11].slots = [{ id: 'seed-taken', start: now + 3 * DAY }];
  offers[0].slots.push({ id: 'seed-late', start: now + HOUR / 2 });
  offers[1].slots.push({ id: 'seed-started', start: now - 20 * MINUTE });
  offers[10].slots.push({ id: 'seed-full', start: now + 5 * HOUR });
  const bookings: [string, number, string, string][] = [
    ['SS-DEMO-LATE', 0, 'seed-late', 'maya'],
    ['SS-DEMO-STARTED', 1, 'seed-started', 'kabir'],
    ['SS-DEMO-FULL', 10, 'seed-full', 'maya'],
    ['SS-DEMO-TAKEN', 11, 'seed-taken', 'leena']
  ];
  const sessions = bookings.map<Session>(([id, index, slotId, learner]) => {
    const offer = offers[index];
    return { id, offerId: offer.id, slotId, learner, mentor: offer.mentor,
      start: offer.slots.find(slot => slot.id === slotId)!.start, duration: offer.duration,
      cost: offer.cost, status: 'Booked', rating: null };
  });
  const ledger = sessions.map<LedgerEntry>(session => ({
    member: session.learner, sessionId: session.id, type: 'Booking', amount: -session.cost, date: now - HOUR
  }));
  return { offers, sessions, ledger, member: 'arjun', nextId: 1 };
}

export const balance = (state: State, member: string) => 10 + state.ledger
  .filter(entry => entry.member === member)
  .reduce((sum, entry) => sum + entry.amount, 0);

export function rating(state: State, offer: Offer) {
  const scores = [...offer.sampleRatings, ...state.sessions
    .filter(session => session.offerId === offer.id && session.rating !== null)
    .map(session => session.rating!)];
  return scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null;
}

const taken = (state: State, offerId: string, slotId: string) => state.sessions.some(session =>
  session.offerId === offerId && session.slotId === slotId && session.status !== 'Cancelled');
export const openSlots = (state: State, offer: Offer, now = Date.now()) => offer.slots
  .filter(slot => slot.start > now && !taken(state, offer.id, slot.id))
  .sort((a, b) => a.start - b.start);

export function bookingError(state: State, offer: Offer | undefined, slot: Slot | undefined, learner: string, now = Date.now()) {
  if (!offer || !slot || slot.start <= now) return 'This time slot is in the past or unavailable.';
  if (offer.mentor === learner) return 'You cannot book your own offer.';
  if (taken(state, offer.id, slot.id)) return 'This slot has already been booked.';
  if (balance(state, learner) < offer.cost) return 'You do not have enough credits for this session.';
  const active = state.sessions.filter(session => session.learner === learner && session.status === 'Booked');
  if (active.length >= 3) return 'You can hold up to 3 active bookings.';
  if (active.some(session => slot.start < session.start + session.duration * MINUTE
    && session.start < slot.start + offer.duration * MINUTE)) {
    return 'This slot overlaps another session you have booked.';
  }
  const teachingConflict = state.sessions.some(session =>
    session.status === 'Booked'
    && (session.mentor === learner || session.mentor === offer.mentor || session.learner === offer.mentor)
    && slot.start < session.start + session.duration * MINUTE
    && session.start < slot.start + offer.duration * MINUTE);
  if (teachingConflict) return 'You or the mentor already have a session at this time.';
  return '';
}

function entry(state: State, session: Session, member: string, type: LedgerEntry['type'], amount: number, date: number) {
  state.ledger.push({ sessionId: session.id, member, type, amount, date });
}

export function book(state: State, offerId: string, slotId: string, now = Date.now()) {
  const offer = state.offers.find(item => item.id === offerId);
  const slot = offer?.slots.find(item => item.id === slotId);
  const error = bookingError(state, offer, slot, state.member, now);
  if (error || !offer || !slot) throw Error(error);
  const id = 'SS-' + String(state.nextId++).padStart(4, '0');
  const session: Session = { id, offerId, slotId, learner: state.member, mentor: offer.mentor, start: slot.start,
    duration: offer.duration, cost: offer.cost, status: 'Booked', rating: null };
  state.sessions.push(session);
  entry(state, session, state.member, 'Booking', -offer.cost, now);
  return id;
}

export const refundAmount = (session: Pick<Session, "start" | "cost">, now = Date.now()) =>
  session.start - now >= 2 * HOUR ? session.cost : Math.floor(session.cost / 2);

export function cancel(state: State, id: string, now = Date.now()) {
  const session = state.sessions.find(item => item.id === id);
  if (session?.learner !== state.member || session.status !== 'Booked') throw Error('Only your booked sessions can be cancelled.');
  const refund = refundAmount(session, now);
  session.status = 'Cancelled';
  entry(state, session, state.member, 'Refund', refund, now);
  return refund;
}

export function complete(state: State, id: string, now = Date.now()) {
  const session = state.sessions.find(item => item.id === id);
  if (session?.mentor !== state.member || session.status !== 'Booked') throw Error('Only booked sessions on your offers can be completed.');
  if (session.start > now) throw Error('You can complete this session after its start time.');
  session.status = 'Completed';
  entry(state, session, state.member, 'Earning', session.cost, now);
}

export function review(state: State, id: string, stars: number) {
  const session = state.sessions.find(item => item.id === id);
  if (session?.learner !== state.member || session.status !== 'Completed') throw Error('Only your completed sessions can be rated.');
  if (session.rating !== null) throw Error('This session already has a rating.');
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw Error('Choose a rating from 1 to 5.');
  session.rating = stars;
}

export function addOffer(state: State, values: OfferInput, now = Date.now()) {
  const { category, level } = values;
  const title = values.title.trim(), description = values.description.trim();
  const duration = Number(values.duration), cost = Number(values.cost);
  if (!title || title.length > 80) throw Error('Enter a skill title of up to 80 characters.');
  if (!categories.includes(category) || !levels.includes(level)) throw Error('Choose a valid category and level.');
  if (![30, 60].includes(duration)) throw Error('Choose a duration of 30 or 60 minutes.');
  if (!Number.isInteger(cost) || cost < 1 || cost > 5) throw Error('Cost must be a whole number from 1 to 5.');
  const starts = values.times.map(time => new Date(time).getTime()).sort((a, b) => a - b);
  if (!starts.length || starts.some(start => !Number.isFinite(start) || start <= now || start > now + 7 * DAY)) {
    throw Error('Enter at least one time slot within the next 7 days.');
  }
  if (starts.some((start, index) => index > 0 && start < starts[index - 1] + duration * MINUTE)) {
    throw Error('Slots on the same offer must not overlap.');
  }
  const id = 'custom-' + state.nextId++;
  state.offers.push({ id, mentor: state.member, title, description, category, level, duration, cost,
    sampleRatings: [], slots: starts.map((start, index) => ({ id: id + '-' + index, start })) });
}

export const STORAGE_KEY = 'skillswap-v1';
export function load(storage: Storage): State {
  try {
    const saved = JSON.parse(storage.getItem(STORAGE_KEY) ?? 'null');
    if (saved?.offers && saved?.sessions && saved?.ledger) return saved;
  } catch {
    // Start with the demo data if it cannot be read.
  }
  return seed();
}
export const save = (storage: Storage, state: State) => storage.setItem(STORAGE_KEY, JSON.stringify(state));
