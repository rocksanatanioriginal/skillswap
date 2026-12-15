import {
  members,
  categories,
  levels,
  HOUR,
  seed,
  balance,
  rating,
  openSlots,
  bookingError,
  book,
  refundAmount,
  cancel,
  complete,
  review,
  addOffer,
  load,
  save
} from './model.mjs';

const ROLL_NUMBER = '2601030136';
const DAY = 24 * HOUR;
const MINUTE = 60_000;
const ROUTES = new Set(['market', 'wallet', 'sessions', 'mentor']);

let state = load(localStorage);
save(localStorage, state);
let noticeTimer = null;

const ui = {
  route: parseRoute(),
  filters: {
    query: '',
    category: 'All',
    level: 'All',
    sort: 'featured'
  },
  sessionFilter: 'All',
  ratingDrafts: {},
  mentorSlots: [''],
  mentorFeedback: { type: '', message: '' },
  dialog: null
};

const els = {
  main: document.getElementById('main'),
  member: document.getElementById('member'),
  walletChip: document.getElementById('wallet-chip'),
  reset: document.getElementById('reset'),
  dialog: document.getElementById('dialog'),
  notice: document.getElementById('notice'),
  navLinks: Array.from(document.querySelectorAll('header nav a'))
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseRoute() {
  const raw = location.hash.replace(/^#/, '').trim();
  return ROUTES.has(raw) ? raw : 'market';
}

function memberById(id) {
  return members.find(m => m.id === id) || { id, name: id, initials: String(id).slice(0, 2).toUpperCase() };
}

function offerById(id) {
  return state.offers.find(o => o.id === id);
}

function formatCredits(amount) {
  const abs = Math.abs(amount);
  return `${amount} ${abs === 1 ? 'credit' : 'credits'}`;
}

function formatSignedCredits(amount) {
  const prefix = amount > 0 ? '+' : '';
  return `${prefix}${amount} cr`;
}

function formatDate(ts) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  }).format(new Date(ts));
}

function formatTime(ts) {
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit'
  }).format(new Date(ts));
}

function formatDateTime(ts) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  }).format(new Date(ts));
}

function formatTimeRange(start, duration) {
  const end = start + duration * MINUTE;
  return `${formatDate(start)} · ${formatTime(start)} – ${formatTime(end)}`;
}

function formatRelative(ts, now = Date.now()) {
  const diff = ts - now;
  const abs = Math.abs(diff);
  const mins = Math.round(abs / MINUTE);
  const hours = Math.round(abs / HOUR);
  const days = Math.round(abs / DAY);

  let label;
  if (mins < 60) {
    label = `${Math.max(1, mins)}m`;
  } else if (hours < 36) {
    label = `${hours}h`;
  } else {
    label = `${days}d`;
  }
  return diff >= 0 ? `in ${label}` : `${label} ago`;
}

function toLocalDateTimeInput(ts) {
  const d = new Date(ts);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function categorySlug(category) {
  return category.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

function categoryIllustration(category) {
  switch (category) {
    case 'Coding':
      return `
        <svg viewBox="0 0 180 86" class="cat-svg" aria-hidden="true">
          <defs>
            <pattern id="grid-code" width="14" height="14" patternUnits="userSpaceOnUse">
              <path d="M 14 0 L 0 0 0 14" fill="none" stroke="currentColor" stroke-opacity="0.12" stroke-width="1"/>
            </pattern>
          </defs>
          <rect width="180" height="86" fill="url(#grid-code)"/>
          <rect x="22" y="14" width="96" height="58" rx="8" fill="#fcfcf8" stroke="#1b4332" stroke-width="2"/>
          <path d="M22 27 H118" stroke="#1b4332" stroke-width="1.5" stroke-opacity="0.25"/>
          <circle cx="32" cy="20.5" r="2.3" fill="#bc6c25"/>
          <circle cx="40" cy="20.5" r="2.3" fill="#d4a373"/>
          <circle cx="48" cy="20.5" r="2.3" fill="#52b788"/>
          <path d="M42 40 L33 47 L42 54 M62 40 L71 47 L62 54 M55 37 L49 57" fill="none" stroke="#1b4332" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
          <line x1="80" y1="42" x2="106" y2="42" stroke="#52b788" stroke-width="3" stroke-linecap="round"/>
          <line x1="80" y1="51" x2="98" y2="51" stroke="#d4a373" stroke-width="3" stroke-linecap="round"/>
          <circle cx="144" cy="28" r="9" fill="#d8eadf" stroke="#1b4332" stroke-width="1.8"/>
          <circle cx="154" cy="56" r="11" fill="#f4e6cf" stroke="#bc6c25" stroke-width="1.8"/>
          <path d="M144 37 V46 L149 48" fill="none" stroke="#1b4332" stroke-width="1.8" stroke-dasharray="3 3"/>
        </svg>`;
    case 'Design':
      return `
        <svg viewBox="0 0 180 86" class="cat-svg" aria-hidden="true">
          <circle cx="58" cy="44" r="28" fill="#d8eadf" stroke="#1b4332" stroke-width="1.8" stroke-dasharray="4 3"/>
          <rect x="44" y="20" width="52" height="48" rx="6" fill="#fcfcf8" stroke="#1b4332" stroke-width="2"/>
          <circle cx="63" cy="40" r="10" fill="#d4a373" fill-opacity="0.75"/>
          <polygon points="71,56 88,31 92,56" fill="#2d6a4f" fill-opacity="0.82"/>
          <path d="M112 62 C122 24, 146 20, 156 54" fill="none" stroke="#1b4332" stroke-width="2.2"/>
          <line x1="112" y1="62" x2="128" y2="26" stroke="#bc6c25" stroke-width="1.5"/>
          <rect x="109" y="59" width="6" height="6" fill="#fcfcf8" stroke="#1b4332" stroke-width="1.8"/>
          <circle cx="128" cy="26" r="3.5" fill="#bc6c25"/>
          <rect x="153" y="51" width="6" height="6" fill="#fcfcf8" stroke="#1b4332" stroke-width="1.8"/>
        </svg>`;
    case 'Music':
      return `
        <svg viewBox="0 0 180 86" class="cat-svg" aria-hidden="true">
          <path d="M12 31 H168 M12 43 H168 M12 55 H168 M12 67 H168" stroke="#1b4332" stroke-opacity="0.18" stroke-width="1.2"/>
          <circle cx="52" cy="46" r="25" fill="#f4e6cf" stroke="#bc6c25" stroke-width="2"/>
          <circle cx="52" cy="46" r="14" fill="#fcfcf8" stroke="#1b4332" stroke-width="1.8"/>
          <circle cx="52" cy="46" r="4" fill="#1b4332"/>
          <path d="M88 55 Q102 22 116 48 T144 38 T166 50" fill="none" stroke="#2d6a4f" stroke-width="2.6" stroke-linecap="round"/>
          <ellipse cx="108" cy="57" rx="7" ry="5" transform="rotate(-18 108 57)" fill="#1b4332"/>
          <path d="M114 55 V22 L138 17 V49" fill="none" stroke="#1b4332" stroke-width="2.3" stroke-linejoin="round"/>
          <ellipse cx="132" cy="51" rx="7" ry="5" transform="rotate(-18 132 51)" fill="#1b4332"/>
        </svg>`;
    case 'Languages':
      return `
        <svg viewBox="0 0 180 86" class="cat-svg" aria-hidden="true">
          <path d="M24 22 H94 A10 10 0 0 1 104 32 V52 A10 10 0 0 1 94 62 H54 L36 74 V62 H24 A10 10 0 0 1 14 52 V32 A10 10 0 0 1 24 22 Z" fill="#fcfcf8" stroke="#1b4332" stroke-width="2"/>
          <path d="M88 14 H152 A10 10 0 0 1 162 24 V42 A10 10 0 0 1 152 52 H142 V64 L126 52 H88 A10 10 0 0 1 78 42 V24 A10 10 0 0 1 88 14 Z" fill="#d8eadf" stroke="#2d6a4f" stroke-width="2"/>
          <text x="41" y="49" font-family="Georgia, serif" font-size="22" font-weight="700" fill="#1b4332">Aa</text>
          <text x="106" y="39" font-family="Georgia, serif" font-size="19" font-weight="700" fill="#1b4332">ñ · 文</text>
          <circle cx="152" cy="67" r="6" fill="#d4a373" fill-opacity="0.7"/>
        </svg>`;
    case 'Academics':
    default:
      return `
        <svg viewBox="0 0 180 86" class="cat-svg" aria-hidden="true">
          <path d="M24 62 C44 58, 58 58, 76 64 V24 C58 18, 44 18, 24 22 Z" fill="#fcfcf8" stroke="#1b4332" stroke-width="2" stroke-linejoin="round"/>
          <path d="M128 62 C108 58, 94 58, 76 64 V24 C94 18, 108 18, 128 22 Z" fill="#f4e6cf" stroke="#1b4332" stroke-width="2" stroke-linejoin="round"/>
          <line x1="36" y1="34" x2="64" y2="34" stroke="#52b788" stroke-width="2.2" stroke-linecap="round"/>
          <line x1="36" y1="44" x2="60" y2="44" stroke="#1b4332" stroke-opacity="0.45" stroke-width="2" stroke-linecap="round"/>
          <path d="M88 50 Q104 26 118 46" fill="none" stroke="#bc6c25" stroke-width="2.2" stroke-linecap="round"/>
          <circle cx="148" cy="40" r="18" fill="#d8eadf" stroke="#1b4332" stroke-width="1.8"/>
          <path d="M148 22 V58 M130 40 H166" stroke="#1b4332" stroke-opacity="0.35" stroke-width="1.4"/>
          <circle cx="148" cy="40" r="5" fill="#1b4332"/>
        </svg>`;
  }
}

function heroEmblemSvg() {
  return `
    <svg viewBox="0 0 132 108" class="hero-emblem" aria-hidden="true">
      <rect x="6" y="10" width="120" height="88" rx="18" fill="#e8f2ec" stroke="#b9d4c3" stroke-width="1.5"/>
      <circle cx="48" cy="54" r="24" fill="#fcfcf8" stroke="#1b4332" stroke-width="2"/>
      <circle cx="84" cy="54" r="24" fill="#f4e6cf" fill-opacity="0.9" stroke="#bc6c25" stroke-width="2"/>
      <path d="M40 48 H64 M59 42 L65 48 L59 54" fill="none" stroke="#1b4332" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M92 60 H68 M73 54 L67 60 L73 66" fill="none" stroke="#9c5216" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="66" cy="24" r="4" fill="#2d6a4f"/>
      <circle cx="66" cy="84" r="4" fill="#d4a373"/>
    </svg>`;
}

function renderTopBanner(title, subtitle, statsHtml = '') {
  return `
    <section class="page-masthead">
      <div class="masthead-copy">
        <div class="masthead-top-row">
          <span class="roll-badge" aria-label="Student Roll Number ${ROLL_NUMBER}">
            <span class="roll-dot" aria-hidden="true"></span>
            Roll No. <strong>${ROLL_NUMBER}</strong>
          </span>
          <span class="identity-pill">Peer Time-Credit Exchange</span>
        </div>
        <h1>${escapeHtml(title)}</h1>
        <p class="masthead-sub">${escapeHtml(subtitle)}</p>
        ${statsHtml ? `<div class="masthead-stats">${statsHtml}</div>` : ''}
      </div>
      <div class="masthead-art">${heroEmblemSvg()}</div>
    </section>`;
}

function showNotice(message, tone = 'success') {
  els.notice.textContent = message;
  els.notice.className = `visible tone-${tone}`;
  if (noticeTimer) clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    els.notice.className = '';
  }, 4200);
}

function persistAndRender(noticeMessage = '', tone = 'success') {
  save(localStorage, state);
  render();
  if (noticeMessage) showNotice(noticeMessage, tone);
}

function renderHeader() {
  els.member.innerHTML = members
    .map(m => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)}</option>`)
    .join('');
  els.member.value = state.member;

  const currentBal = balance(state, state.member);
  const currentMember = memberById(state.member);
  els.walletChip.innerHTML = `
    <span class="chip-avatar" aria-hidden="true">${escapeHtml(currentMember.initials)}</span>
    <span class="chip-amount">${escapeHtml(formatCredits(currentBal))}</span>`;
  els.walletChip.setAttribute('aria-label', `${currentMember.name} wallet: ${formatCredits(currentBal)}`);

  for (const link of els.navLinks) {
    const target = link.getAttribute('href').replace(/^#/, '');
    const active = target === ui.route;
    link.classList.toggle('active', active);
    if (active) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  }
}

function getFilteredOffers(now = Date.now()) {
  const q = ui.filters.query.trim().toLowerCase();
  const filtered = state.offers.filter(offer => {
    if (ui.filters.category !== 'All' && offer.category !== ui.filters.category) return false;
    if (ui.filters.level !== 'All' && offer.level !== ui.filters.level) return false;
    if (q) {
      const mentorName = memberById(offer.mentor).name.toLowerCase();
      const title = offer.title.toLowerCase();
      const mentorId = offer.mentor.toLowerCase();
      if (!title.includes(q) && !mentorName.includes(q) && !mentorId.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  if (ui.filters.sort === 'cost-asc') {
    sorted.sort((a, b) => a.cost - b.cost || a.title.localeCompare(b.title));
  } else if (ui.filters.sort === 'cost-desc') {
    sorted.sort((a, b) => b.cost - a.cost || a.title.localeCompare(b.title));
  } else if (ui.filters.sort === 'rating-desc') {
    sorted.sort((a, b) => {
      const ra = rating(state, a) ?? -1;
      const rb = rating(state, b) ?? -1;
      return rb - ra || openSlots(state, b, now).length - openSlots(state, a, now).length;
    });
  }
  return sorted;
}

function renderOfferCard(offer, now) {
  const mentor = memberById(offer.mentor);
  const avg = rating(state, offer);
  const open = openSlots(state, offer, now);
  const isOwn = offer.mentor === state.member;
  const isFull = open.length === 0;
  const ratingText = avg === null ? 'New' : avg.toFixed(1);
  const ratingCount = offer.sampleRatings.length + state.sessions.filter(s => s.offerId === offer.id && s.rating !== null).length;

  let statusPill = `<span class="slot-pill open">${open.length} open ${open.length === 1 ? 'slot' : 'slots'}</span>`;
  if (isFull) {
    statusPill = `<span class="slot-pill full">Fully Booked</span>`;
  }

  let footerAction;
  if (isOwn) {
    footerAction = `
      <div class="card-actions-pair">
        <button type="button" class="btn-secondary" data-action="open-offer" data-offer-id="${escapeHtml(offer.id)}">View details</button>
        <a class="btn-ghost" href="#mentor">Mentor Desk</a>
      </div>`;
  } else if (isFull) {
    footerAction = `
      <button type="button" class="btn-secondary" data-action="open-offer" data-offer-id="${escapeHtml(offer.id)}">
        Fully Booked · Details
      </button>`;
  } else {
    footerAction = `
      <button type="button" class="btn-primary" data-action="open-offer" data-offer-id="${escapeHtml(offer.id)}">
        Select slot &amp; book
      </button>`;
  }

  return `
    <article class="offer-card cat-${categorySlug(offer.category)} ${isFull ? 'is-full' : ''} ${isOwn ? 'is-own' : ''}">
      <div class="offer-art">
        ${categoryIllustration(offer.category)}
        <span class="cat-badge">${escapeHtml(offer.category)}</span>
        ${isOwn ? '<span class="own-badge">Your offer</span>' : ''}
      </div>
      <div class="offer-body">
        <div class="offer-meta-row">
          <span class="level-tag">${escapeHtml(offer.level)}</span>
          <span class="rating-pill" title="${avg === null ? 'No ratings yet' : `${ratingText} out of 5 from ${ratingCount} ratings`}">
            <span class="star-icon" aria-hidden="true">★</span> ${escapeHtml(ratingText)}${avg !== null ? ` <span class="muted-count">(${ratingCount})</span>` : ''}
          </span>
        </div>
        <h2 class="offer-title">${escapeHtml(offer.title)}</h2>
        <p class="offer-desc">${escapeHtml(offer.description || 'Interactive peer session with practical exercises.')}</p>
        <div class="mentor-row">
          <span class="avatar" aria-hidden="true">${escapeHtml(mentor.initials)}</span>
          <span class="mentor-name">${escapeHtml(mentor.name)}</span>
          <span class="duration-chip">${offer.duration} min</span>
        </div>
        <div class="offer-footer">
          <div class="cost-and-slots">
            <strong class="cost-tag">${escapeHtml(formatCredits(offer.cost))}</strong>
            ${statusPill}
          </div>
          ${footerAction}
        </div>
      </div>
    </article>`;
}

function renderMarketResultsMarkup(now = Date.now()) {
  const offers = getFilteredOffers(now);
  const countText = `Showing ${offers.length} of ${state.offers.length} skill offers`;
  const hasFilters = Boolean(
    ui.filters.query.trim() ||
    ui.filters.category !== 'All' ||
    ui.filters.level !== 'All' ||
    ui.filters.sort !== 'featured'
  );

  if (!offers.length) {
    return {
      countText,
      gridHtml: `
        <div class="empty-state">
          <div class="empty-icon" aria-hidden="true">⌕</div>
          <h3>No matching offers found</h3>
          <p>Try broadening your search or clearing active category and level filters.</p>
          ${hasFilters ? '<button type="button" class="btn-secondary" data-action="clear-filters">Clear all filters</button>' : ''}
        </div>`
    };
  }

  return {
    countText,
    gridHtml: `<div class="offers-grid">${offers.map(o => renderOfferCard(o, now)).join('')}</div>`
  };
}

function renderMarket() {
  const now = Date.now();
  const totalOpen = state.offers.reduce((sum, offer) => sum + openSlots(state, offer, now).length, 0);
  const activeLearnerBookings = state.sessions.filter(
    s => s.learner === state.member && s.status === 'Booked'
  ).length;

  const statsHtml = `
    <div class="stat-pill"><strong>${state.offers.length}</strong> Skill Offers</div>
    <div class="stat-pill"><strong>${totalOpen}</strong> Open Time Slots</div>
    <div class="stat-pill"><strong>${activeLearnerBookings}/3</strong> Your Active Bookings</div>`;

  const { countText, gridHtml } = renderMarketResultsMarkup(now);

  els.main.innerHTML = `
    ${renderTopBanner(
      'SkillSwap Marketplace',
      'Trade time credits with student mentors for focused 30- and 60-minute learning sessions.',
      statsHtml
    )}
    <section class="filter-bar" aria-label="Filter and sort offers">
      <label class="filter-field filter-search">
        <span>Search title or mentor</span>
        <input id="market-search" type="search" placeholder="e.g. Python, Figma, Shresth..." value="${escapeHtml(ui.filters.query)}">
      </label>
      <label class="filter-field">
        <span>Category</span>
        <select id="market-category">
          <option value="All">All categories</option>
          ${categories.map(c => `<option value="${escapeHtml(c)}" ${ui.filters.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
        </select>
      </label>
      <label class="filter-field">
        <span>Level</span>
        <select id="market-level">
          <option value="All">All levels</option>
          ${levels.map(l => `<option value="${escapeHtml(l)}" ${ui.filters.level === l ? 'selected' : ''}>${escapeHtml(l)}</option>`).join('')}
        </select>
      </label>
      <label class="filter-field">
        <span>Sort by</span>
        <select id="market-sort">
          <option value="featured" ${ui.filters.sort === 'featured' ? 'selected' : ''}>Featured order</option>
          <option value="cost-asc" ${ui.filters.sort === 'cost-asc' ? 'selected' : ''}>Cost: Low to High</option>
          <option value="cost-desc" ${ui.filters.sort === 'cost-desc' ? 'selected' : ''}>Cost: High to Low</option>
          <option value="rating-desc" ${ui.filters.sort === 'rating-desc' ? 'selected' : ''}>Rating: Highest first</option>
        </select>
      </label>
    </section>
    <div class="results-bar">
      <p id="market-count" class="results-count">${escapeHtml(countText)}</p>
      <button type="button" id="clear-filters-btn" class="quiet-link ${ui.filters.query || ui.filters.category !== 'All' || ui.filters.level !== 'All' || ui.filters.sort !== 'featured' ? '' : 'is-hidden'}" data-action="clear-filters">Reset filters</button>
    </div>
    <section id="market-results">${gridHtml}</section>`;
}

function updateMarketResultsOnly() {
  const resultsEl = document.getElementById('market-results');
  const countEl = document.getElementById('market-count');
  const clearBtn = document.getElementById('clear-filters-btn');
  if (!resultsEl || !countEl) return;
  const { countText, gridHtml } = renderMarketResultsMarkup(Date.now());
  countEl.textContent = countText;
  resultsEl.innerHTML = gridHtml;
  if (clearBtn) {
    const hasFilters = Boolean(
      ui.filters.query.trim() ||
      ui.filters.category !== 'All' ||
      ui.filters.level !== 'All' ||
      ui.filters.sort !== 'featured'
    );
    clearBtn.classList.toggle('is-hidden', !hasFilters);
  }
}

function renderWallet() {
  const member = memberById(state.member);
  const currentBal = balance(state, state.member);
  const entries = state.ledger
    .map((entry, idx) => ({ ...entry, idx }))
    .filter(entry => entry.member === state.member)
    .sort((a, b) => b.date - a.date || b.idx - a.idx);

  const earned = entries.filter(e => e.type === 'Earning').reduce((s, e) => s + e.amount, 0);
  const refunded = entries.filter(e => e.type === 'Refund').reduce((s, e) => s + e.amount, 0);
  const spent = entries.filter(e => e.type === 'Booking').reduce((s, e) => s + Math.abs(e.amount), 0);

  const ledgerRows = entries.map(entry => {
    const session = state.sessions.find(s => s.id === entry.sessionId);
    const offer = session ? offerById(session.offerId) : null;
    const counterpartId = session
      ? (entry.type === 'Earning' ? session.learner : session.mentor)
      : null;
    const counterpart = counterpartId ? memberById(counterpartId).name : '';
    const amountClass = entry.amount > 0 ? 'amount-pos' : entry.amount < 0 ? 'amount-neg' : 'amount-zero';
    const typeSlug = entry.type.toLowerCase();

    return `
      <tr>
        <td data-label="Date">${escapeHtml(formatDateTime(entry.date))}</td>
        <td data-label="Session">
          <span class="mono-id">${escapeHtml(entry.sessionId)}</span>
          ${offer ? `<div class="cell-sub">${escapeHtml(offer.title)}${counterpart ? ` · ${escapeHtml(counterpart)}` : ''}</div>` : ''}
        </td>
        <td data-label="Type"><span class="type-pill type-${escapeHtml(typeSlug)}">${escapeHtml(entry.type)}</span></td>
        <td data-label="Amount" class="num-col"><strong class="signed-amount ${amountClass}">${escapeHtml(formatSignedCredits(entry.amount))}</strong></td>
      </tr>`;
  }).join('');

  els.main.innerHTML = `
    ${renderTopBanner(
      `${member.name}'s Wallet`,
      'Track your time-credit balance and signed transaction ledger by session.'
    )}
    <section class="wallet-summary" aria-label="Balance summary">
      <article class="summary-card accent-card">
        <span class="summary-label">Available Balance</span>
        <strong class="summary-value">${escapeHtml(formatCredits(currentBal))}</strong>
        <span class="summary-note">Includes +10 starting credits</span>
      </article>
      <article class="summary-card">
        <span class="summary-label">Mentor Earnings</span>
        <strong class="summary-value pos">+${earned} cr</strong>
        <span class="summary-note">Earned from completed sessions</span>
      </article>
      <article class="summary-card">
        <span class="summary-label">Session Bookings</span>
        <strong class="summary-value neg">-${spent} cr</strong>
        <span class="summary-note">Debited at booking time</span>
      </article>
      <article class="summary-card">
        <span class="summary-label">Cancellation Refunds</span>
        <strong class="summary-value">+${refunded} cr</strong>
        <span class="summary-note">Full &ge;2h, half &lt;2h</span>
      </article>
    </section>
    <section class="panel-card">
      <div class="panel-header">
        <div>
          <h2>Signed Credit Ledger</h2>
          <p class="panel-sub">Every booking debit, cancellation refund, and mentor earning is recorded with its session ID and date.</p>
        </div>
        <span class="count-chip">${entries.length} ${entries.length === 1 ? 'entry' : 'entries'}</span>
      </div>
      ${entries.length ? `
        <div class="table-wrap">
          <table class="ledger-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Session</th>
                <th>Type</th>
                <th class="num-col">Signed Amount</th>
              </tr>
            </thead>
            <tbody>${ledgerRows}</tbody>
          </table>
        </div>` : `
        <div class="empty-state compact">
          <h3>No ledger transactions yet</h3>
          <p>You start with 10 demo credits. Book a skill session or complete a mentoring session to see signed entries here.</p>
          <a class="btn-primary" href="#market">Explore Marketplace</a>
        </div>`}
    </section>`;
}

function renderSessions() {
  const now = Date.now();
  const member = memberById(state.member);
  const allMine = state.sessions
    .filter(s => s.learner === state.member)
    .sort((a, b) => b.start - a.start);

  const counts = {
    All: allMine.length,
    Booked: allMine.filter(s => s.status === 'Booked').length,
    Completed: allMine.filter(s => s.status === 'Completed').length,
    Cancelled: allMine.filter(s => s.status === 'Cancelled').length
  };

  const visible = ui.sessionFilter === 'All'
    ? allMine
    : allMine.filter(s => s.status === ui.sessionFilter);

  const tabsHtml = ['All', 'Booked', 'Completed', 'Cancelled'].map(tab => `
    <button type="button" class="filter-tab ${ui.sessionFilter === tab ? 'active' : ''}" data-action="session-tab" data-tab="${tab}">
      ${tab} <span class="tab-count">${counts[tab]}</span>
    </button>`).join('');

  const cardsHtml = visible.map(session => {
    const offer = offerById(session.offerId);
    const mentor = memberById(session.mentor);
    const statusSlug = session.status.toLowerCase();
    const previewRefund = refundAmount(session, now);
    const draftStars = ui.ratingDrafts[session.id] ?? 0;

    let actionArea = '';
    if (session.status === 'Booked') {
      const policyText = session.start - now >= 2 * HOUR
        ? `Full refund (${previewRefund} cr) available now`
        : `Half refund (${previewRefund} cr) within 2h of start`;
      actionArea = `
        <div class="session-action-row">
          <span class="refund-preview">${escapeHtml(policyText)}</span>
          <button type="button" class="btn-danger-outline" data-action="open-cancel" data-session-id="${escapeHtml(session.id)}">
            Cancel booking
          </button>
        </div>`;
    } else if (session.status === 'Completed') {
      if (session.rating === null) {
        const starButtons = [1, 2, 3, 4, 5].map(n => `
          <button type="button" class="star-btn ${draftStars >= n ? 'selected' : ''}"
            data-action="pick-star" data-session-id="${escapeHtml(session.id)}" data-stars="${n}"
            aria-label="Rate ${n} out of 5 stars" aria-pressed="${draftStars === n}">
            ★
          </button>`).join('');
        actionArea = `
          <div class="rating-box">
            <span class="rating-prompt">One-time rating:</span>
            <div class="star-picker" role="group" aria-label="Choose rating for ${escapeHtml(session.id)}">
              ${starButtons}
            </div>
            <button type="button" class="btn-primary btn-sm" data-action="submit-rating"
              data-session-id="${escapeHtml(session.id)}" ${draftStars ? '' : 'disabled'}>
              Submit rating
            </button>
          </div>`;
      } else {
        const starsDisplay = '★'.repeat(session.rating) + '☆'.repeat(5 - session.rating);
        actionArea = `
          <div class="rating-saved">
            <span class="stars-readout" aria-label="Rated ${session.rating} out of 5">${starsDisplay}</span>
            <span>Your rating: <strong>${session.rating}/5</strong> (submitted)</span>
          </div>`;
      }
    } else {
      actionArea = `
        <div class="session-action-row">
          <span class="muted-note">Booking cancelled · Time slot released</span>
        </div>`;
    }

    return `
      <article class="session-card status-${escapeHtml(statusSlug)}">
        <div class="session-top">
          <div class="session-id-group">
            <span class="mono-id">${escapeHtml(session.id)}</span>
            <span class="status-pill status-${escapeHtml(statusSlug)}">${escapeHtml(session.status)}</span>
          </div>
          <strong class="cost-tag">${escapeHtml(formatCredits(session.cost))}</strong>
        </div>
        <h3 class="session-title">${escapeHtml(offer ? offer.title : session.offerId)}</h3>
        <div class="session-details-grid">
          <div>
            <span class="detail-label">Scheduled time</span>
            <span class="detail-value">${escapeHtml(formatTimeRange(session.start, session.duration))} <small class="rel-cue">(${escapeHtml(formatRelative(session.start, now))})</small></span>
          </div>
          <div>
            <span class="detail-label">Mentor</span>
            <span class="detail-value"><span class="avatar sm" aria-hidden="true">${escapeHtml(mentor.initials)}</span> ${escapeHtml(mentor.name)}</span>
          </div>
          <div>
            <span class="detail-label">Duration</span>
            <span class="detail-value">${session.duration} minutes</span>
          </div>
        </div>
        ${actionArea}
      </article>`;
  }).join('');

  els.main.innerHTML = `
    ${renderTopBanner(
      'My Sessions',
      `Review ${member.name}'s booked, completed, and cancelled learning sessions, preview refunds, or leave a one-time rating.`,
      `<div class="stat-pill"><strong>${counts.Booked}/3</strong> Active Bookings</div>
       <div class="stat-pill"><strong>${counts.Completed}</strong> Completed</div>`
    )}
    <div class="tabs-row" role="tablist" aria-label="Filter sessions by status">
      ${tabsHtml}
    </div>
    ${visible.length ? `<div class="sessions-list">${cardsHtml}</div>` : `
      <div class="empty-state">
        <div class="empty-icon" aria-hidden="true">◷</div>
        <h3>${allMine.length ? `No ${ui.sessionFilter.toLowerCase()} sessions` : 'No sessions booked yet'}</h3>
        <p>${allMine.length ? 'Switch to another filter tab to view your other sessions.' : 'Head to the Marketplace to reserve your first skill session with a peer mentor.'}</p>
        ${allMine.length ? `<button type="button" class="btn-secondary" data-action="session-tab" data-tab="All">Show all sessions</button>` : `<a class="btn-primary" href="#market">Browse Marketplace</a>`}
      </div>`}`;
}

function renderMentorSlotInputs(now = Date.now()) {
  const minDateTime = toLocalDateTimeInput(now + MINUTE);
  const maxDateTime = toLocalDateTimeInput(now + 7 * DAY);
  return ui.mentorSlots.map((val, index) => `
    <div class="slot-input-row">
      <input type="datetime-local" class="mentor-time-input" data-slot-index="${index}"
        value="${escapeHtml(val)}" min="${escapeHtml(minDateTime)}" max="${escapeHtml(maxDateTime)}"
        aria-label="Offer time slot ${index + 1}">
      ${ui.mentorSlots.length > 1 ? `
        <button type="button" class="btn-icon-remove" data-action="remove-mentor-slot" data-slot-index="${index}" aria-label="Remove time slot ${index + 1}">
          Remove
        </button>` : ''}
    </div>`).join('');
}

function renderMentor() {
  const now = Date.now();
  const member = memberById(state.member);
  const myOffers = state.offers.filter(o => o.mentor === state.member);
  const mentorBookings = state.sessions
    .filter(s => s.mentor === state.member)
    .sort((a, b) => a.start - b.start);

  const slotInputsHtml = renderMentorSlotInputs(now);

  const bookingsHtml = mentorBookings.map(session => {
    const offer = offerById(session.offerId);
    const learner = memberById(session.learner);
    const statusSlug = session.status.toLowerCase();
    const canComplete = session.status === 'Booked' && session.start <= now;

    let actionHtml = '';
    if (session.status === 'Booked') {
      if (canComplete) {
        actionHtml = `
          <div class="booking-action-bar">
            <span class="ready-hint">Session has started · Ready to credit +${session.cost} cr</span>
            <button type="button" class="btn-primary btn-sm" data-action="complete-session" data-session-id="${escapeHtml(session.id)}">
              Mark complete (+${session.cost} cr)
            </button>
          </div>`;
      } else {
        actionHtml = `
          <div class="booking-action-bar">
            <span class="muted-note">Complete after start (${escapeHtml(formatDateTime(session.start))})</span>
            <button type="button" class="btn-secondary btn-sm" disabled>Complete after start</button>
          </div>`;
      }
    } else if (session.status === 'Completed') {
      actionHtml = `
        <div class="booking-action-bar">
          <span class="earned-tag">Completed · +${session.cost} cr earned</span>
          ${session.rating !== null ? `<span class="rating-pill"><span class="star-icon" aria-hidden="true">★</span> ${session.rating}/5 learner rating</span>` : '<span class="muted-note">Awaiting learner rating</span>'}
        </div>`;
    } else {
      actionHtml = `
        <div class="booking-action-bar">
          <span class="muted-note">Cancelled by learner</span>
        </div>`;
    }

    return `
      <article class="mentor-booking-card status-${escapeHtml(statusSlug)}">
        <div class="session-top">
          <div class="session-id-group">
            <span class="mono-id">${escapeHtml(session.id)}</span>
            <span class="status-pill status-${escapeHtml(statusSlug)}">${escapeHtml(session.status)}</span>
          </div>
          <strong class="cost-tag">+${escapeHtml(formatCredits(session.cost))}</strong>
        </div>
        <h3>${escapeHtml(offer ? offer.title : session.offerId)}</h3>
        <div class="session-details-grid">
          <div>
            <span class="detail-label">Start time</span>
            <span class="detail-value">${escapeHtml(formatTimeRange(session.start, session.duration))} <small class="rel-cue">(${escapeHtml(formatRelative(session.start, now))})</small></span>
          </div>
          <div>
            <span class="detail-label">Learner</span>
            <span class="detail-value"><span class="avatar sm" aria-hidden="true">${escapeHtml(learner.initials)}</span> ${escapeHtml(learner.name)}</span>
          </div>
        </div>
        ${actionHtml}
      </article>`;
  }).join('');

  const myOffersHtml = myOffers.map(offer => {
    const open = openSlots(state, offer, now);
    const avg = rating(state, offer);
    return `
      <article class="mini-offer-card">
        <div class="mini-offer-head">
          <span class="cat-badge inline">${escapeHtml(offer.category)}</span>
          <span class="level-tag">${escapeHtml(offer.level)}</span>
        </div>
        <h4>${escapeHtml(offer.title)}</h4>
        <p class="mini-offer-meta">
          ${offer.duration} min · ${escapeHtml(formatCredits(offer.cost))} ·
          ${open.length} open / ${offer.slots.length} total slots ·
          ${avg === null ? 'No ratings yet' : `★ ${avg.toFixed(1)}`}
        </p>
      </article>`;
  }).join('');

  const feedbackHtml = ui.mentorFeedback.message
    ? `<div class="form-banner ${ui.mentorFeedback.type === 'error' ? 'is-error' : 'is-success'}" role="alert">${escapeHtml(ui.mentorFeedback.message)}</div>`
    : '';

  els.main.innerHTML = `
    ${renderTopBanner(
      'Mentor Desk',
      `Publish new skill offers for ${member.name} and manage incoming bookings ordered by start time.`,
      `<div class="stat-pill"><strong>${myOffers.length}</strong> Published Offers</div>
       <div class="stat-pill"><strong>${mentorBookings.filter(b => b.status === 'Booked').length}</strong> Upcoming / Active</div>`
    )}
    <div class="mentor-grid">
      <section class="panel-card">
        <div class="panel-header">
          <div>
            <h2>Incoming Bookings</h2>
            <p class="panel-sub">Sorted chronologically by start time. Sessions can be completed only after their start time.</p>
          </div>
          <span class="count-chip">${mentorBookings.length} total</span>
        </div>
        ${mentorBookings.length ? `<div class="mentor-bookings-list">${bookingsHtml}</div>` : `
          <div class="empty-state compact">
            <h3>No bookings on your offers yet</h3>
            <p>When learners book one of your offers, it will appear here in start-time order.</p>
          </div>`}

        <div class="sub-section-divider">
          <h3>Your Published Offers (${myOffers.length})</h3>
          <div class="mini-offers-grid">${myOffersHtml || '<p class="muted-note">No published offers yet.</p>'}</div>
        </div>
      </section>

      <section class="panel-card">
        <div class="panel-header">
          <div>
            <h2>Create Skill Offer</h2>
            <p class="panel-sub">Add 1 or more non-overlapping time slots within the next 7 days.</p>
          </div>
        </div>
        <form id="mentor-offer-form" class="offer-form" novalidate>
          <div id="mentor-form-feedback">${feedbackHtml}</div>
          <label class="form-field">
            <span>Skill title <em>(max 80 chars)</em></span>
            <input id="offer-title" name="title" type="text" maxlength="80" placeholder="e.g. CSS Grid Workshop">
          </label>
          <div class="form-row-2">
            <label class="form-field">
              <span>Category</span>
              <select id="offer-category" name="category">
                ${categories.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}
              </select>
            </label>
            <label class="form-field">
              <span>Level</span>
              <select id="offer-level" name="level">
                ${levels.map(l => `<option value="${escapeHtml(l)}">${escapeHtml(l)}</option>`).join('')}
              </select>
            </label>
          </div>
          <div class="form-row-2">
            <label class="form-field">
              <span>Duration</span>
              <select id="offer-duration" name="duration">
                <option value="30">30 minutes</option>
                <option value="60">60 minutes</option>
              </select>
            </label>
            <label class="form-field">
              <span>Credit cost <em>(1–5)</em></span>
              <input id="offer-cost" name="cost" type="number" min="1" max="5" step="1" value="2">
            </label>
          </div>
          <label class="form-field">
            <span>Description</span>
            <textarea id="offer-description" name="description" rows="3" maxlength="240" placeholder="What will the learner practise or build in this session?"></textarea>
          </label>
          <div class="form-field">
            <div class="slots-label-row">
              <span>Available start times</span>
              <button type="button" class="quiet-link" data-action="add-mentor-slot">+ Add time slot</button>
            </div>
            <div id="mentor-slots-list" class="slots-input-list">${slotInputsHtml}</div>
          </div>
          <button type="submit" class="btn-primary full-width">Publish skill offer</button>
        </form>
      </section>
    </div>`;
}

function renderDialog() {
  if (!ui.dialog) {
    if (els.dialog.open) els.dialog.close();
    els.dialog.innerHTML = '';
    return;
  }

  const now = Date.now();

  if (ui.dialog.type === 'book') {
    const offer = offerById(ui.dialog.offerId);
    if (!offer) {
      ui.dialog = null;
      if (els.dialog.open) els.dialog.close();
      return;
    }

    const mentor = memberById(offer.mentor);
    const avg = rating(state, offer);
    const open = openSlots(state, offer, now);
    const currentBal = balance(state, state.member);
    const takenFuture = offer.slots
      .filter(slot => slot.start > now && !open.some(o => o.id === slot.id))
      .sort((a, b) => a.start - b.start);

    if (!open.some(s => s.id === ui.dialog.slotId)) {
      const firstValid = open.find(s => !bookingError(state, offer, s, state.member, now));
      ui.dialog.slotId = (firstValid || open[0] || {}).id || '';
    }

    const selectedSlot = open.find(s => s.id === ui.dialog.slotId) || null;
    const validationMsg = selectedSlot
      ? bookingError(state, offer, selectedSlot, state.member, now)
      : (offer.mentor === state.member
          ? 'You cannot book your own offer.'
          : 'No open slots remain for this offer.');

    const openSlotOptions = open.map(slot => {
      const err = bookingError(state, offer, slot, state.member, now);
      const checked = slot.id === ui.dialog.slotId;
      return `
        <label class="slot-option ${checked ? 'selected' : ''} ${err ? 'has-warning' : ''}">
          <input type="radio" name="booking-slot" value="${escapeHtml(slot.id)}" ${checked ? 'checked' : ''}>
          <div class="slot-option-text">
            <strong>${escapeHtml(formatTimeRange(slot.start, offer.duration))}</strong>
            <span>${escapeHtml(formatRelative(slot.start, now))}${err ? ` · ${escapeHtml(err)}` : ' · Available'}</span>
          </div>
        </label>`;
    }).join('');

    const takenHtml = takenFuture.length ? `
      <div class="taken-slots-note">
        <span>Already booked:</span>
        ${takenFuture.map(s => `<span class="taken-chip">${escapeHtml(formatDate(s.start))} ${escapeHtml(formatTime(s.start))}</span>`).join('')}
      </div>` : '';

    els.dialog.innerHTML = `
      <div class="dialog-shell">
        <div class="dialog-header">
          <div>
            <span class="cat-badge inline">${escapeHtml(offer.category)}</span>
            <span class="level-tag">${escapeHtml(offer.level)}</span>
          </div>
          <button type="button" class="dialog-close" data-action="close-dialog" aria-label="Close dialog">&times;</button>
        </div>
        <h2 id="dialog-title">${escapeHtml(offer.title)}</h2>
        <p class="dialog-desc">${escapeHtml(offer.description)}</p>
        <div class="dialog-meta-strip">
          <span>Mentor: <strong>${escapeHtml(mentor.name)}</strong></span>
          <span>Duration: <strong>${offer.duration} min</strong></span>
          <span>Cost: <strong>${escapeHtml(formatCredits(offer.cost))}</strong></span>
          <span>Rating: <strong>${avg === null ? 'New' : `★ ${avg.toFixed(1)}`}</strong></span>
        </div>
        <div class="balance-check-bar">
          <span>Your balance: <strong>${escapeHtml(formatCredits(currentBal))}</strong></span>
          <span>After booking: <strong>${escapeHtml(formatCredits(currentBal - offer.cost))}</strong></span>
        </div>

        ${open.length ? `
          <div class="dialog-slots-section">
            <h3>Choose an open time slot</h3>
            <div class="slot-options-list">${openSlotOptions}</div>
            ${takenHtml}
          </div>` : `
          <div class="empty-state compact">
            <h3>Fully Booked</h3>
            <p>All upcoming time slots on this offer are currently reserved.</p>
          </div>`}

        ${(validationMsg || ui.dialog.error) ? `
          <div class="form-banner is-error" role="alert">
            ${escapeHtml(ui.dialog.error || validationMsg)}
          </div>` : ''}

        <div class="dialog-actions">
          <button type="button" class="btn-secondary" data-action="close-dialog">Close</button>
          ${open.length ? `
            <button type="button" class="btn-primary" data-action="confirm-book" ${validationMsg ? 'disabled' : ''}>
              Confirm booking (${escapeHtml(formatCredits(offer.cost))})
            </button>` : ''}
        </div>
      </div>`;
  } else if (ui.dialog.type === 'booked') {
    const session = state.sessions.find(s => s.id === ui.dialog.bookingId);
    const offer = session ? offerById(session.offerId) : null;
    const mentor = session ? memberById(session.mentor) : null;

    els.dialog.innerHTML = `
      <div class="dialog-shell">
        <div class="dialog-header">
          <span class="status-pill status-booked">Confirmed</span>
          <button type="button" class="dialog-close" data-action="close-dialog" aria-label="Close dialog">&times;</button>
        </div>
        <h2 id="dialog-title">Session Booked!</h2>
        <p class="dialog-desc">Your seat is reserved and credits have been deducted from your wallet.</p>
        <div class="confirmation-card">
          <div class="confirm-id-row">
            <span>Booking ID</span>
            <strong class="mono-id lg">${escapeHtml(ui.dialog.bookingId)}</strong>
          </div>
          ${session && offer ? `
            <div class="confirm-detail"><span>Skill</span><strong>${escapeHtml(offer.title)}</strong></div>
            <div class="confirm-detail"><span>Mentor</span><strong>${escapeHtml(mentor.name)}</strong></div>
            <div class="confirm-detail"><span>When</span><strong>${escapeHtml(formatTimeRange(session.start, session.duration))}</strong></div>
            <div class="confirm-detail"><span>Debited</span><strong>-${escapeHtml(formatCredits(session.cost))}</strong></div>
            <div class="confirm-detail"><span>New balance</span><strong>${escapeHtml(formatCredits(balance(state, state.member)))}</strong></div>
          ` : ''}
        </div>
        <div class="dialog-actions">
          <button type="button" class="btn-secondary" data-action="close-dialog">Keep browsing</button>
          <button type="button" class="btn-primary" data-action="goto-sessions">Go to My Sessions</button>
        </div>
      </div>`;
  } else if (ui.dialog.type === 'cancel') {
    const session = state.sessions.find(s => s.id === ui.dialog.sessionId);
    const offer = session ? offerById(session.offerId) : null;
    if (!session) {
      ui.dialog = null;
      if (els.dialog.open) els.dialog.close();
      return;
    }
    const refund = refundAmount(session, now);
    const isFullRefund = session.start - now >= 2 * HOUR;

    els.dialog.innerHTML = `
      <div class="dialog-shell">
        <div class="dialog-header">
          <span class="mono-id">${escapeHtml(session.id)}</span>
          <button type="button" class="dialog-close" data-action="close-dialog" aria-label="Close dialog">&times;</button>
        </div>
        <h2 id="dialog-title">Cancel Booking?</h2>
        <p class="dialog-desc">
          ${escapeHtml(offer ? offer.title : session.offerId)} · ${escapeHtml(formatTimeRange(session.start, session.duration))}
        </p>
        <div class="confirmation-card">
          <div class="confirm-detail"><span>Original cost</span><strong>${escapeHtml(formatCredits(session.cost))}</strong></div>
          <div class="confirm-detail">
            <span>Refund rule</span>
            <strong>${isFullRefund ? 'Full refund (&ge; 2 hours notice)' : '50% rounded down (&lt; 2 hours notice)'}</strong>
          </div>
          <div class="confirm-detail highlight">
            <span>Refund preview</span>
            <strong>+${escapeHtml(formatCredits(refund))}</strong>
          </div>
        </div>
        ${ui.dialog.error ? `<div class="form-banner is-error" role="alert">${escapeHtml(ui.dialog.error)}</div>` : ''}
        <div class="dialog-actions">
          <button type="button" class="btn-secondary" data-action="close-dialog">Keep booking</button>
          <button type="button" class="btn-danger" data-action="confirm-cancel" data-session-id="${escapeHtml(session.id)}">
            Confirm cancellation (+${refund} cr)
          </button>
        </div>
      </div>`;
  }

  if (!els.dialog.open) {
    els.dialog.showModal();
  }
}

function render() {
  renderHeader();
  if (ui.route === 'wallet') {
    renderWallet();
  } else if (ui.route === 'sessions') {
    renderSessions();
  } else if (ui.route === 'mentor') {
    renderMentor();
  } else {
    renderMarket();
  }
  renderDialog();
}

function closeDialog() {
  ui.dialog = null;
  if (els.dialog.open) els.dialog.close();
}

// Event Listeners
window.addEventListener('hashchange', () => {
  ui.route = parseRoute();
  render();
});

els.member.addEventListener('change', () => {
  state.member = els.member.value;
  ui.sessionFilter = 'All';
  ui.mentorSlots = [''];
  ui.mentorFeedback = { type: '', message: '' };
  ui.ratingDrafts = {};
  closeDialog();
  persistAndRender(`Switched to ${memberById(state.member).name}.`);
});

els.reset.addEventListener('click', () => {
  if (!window.confirm('Reset all local offers, bookings, ratings and credits to the demo schedule?')) return;
  state = seed();
  ui.filters = { query: '', category: 'All', level: 'All', sort: 'featured' };
  ui.sessionFilter = 'All';
  ui.ratingDrafts = {};
  ui.mentorSlots = [''];
  ui.mentorFeedback = { type: '', message: '' };
  closeDialog();
  persistAndRender('Demo data reset to defaults.');
});

els.main.addEventListener('input', event => {
  const target = event.target;
  if (target.id === 'market-search') {
    ui.filters.query = target.value;
    updateMarketResultsOnly();
  } else if (target.classList.contains('mentor-time-input')) {
    const idx = Number(target.dataset.slotIndex);
    if (Number.isInteger(idx) && idx >= 0 && idx < ui.mentorSlots.length) {
      ui.mentorSlots[idx] = target.value;
    }
  }
});

els.main.addEventListener('change', event => {
  const target = event.target;
  if (target.id === 'market-category') {
    ui.filters.category = target.value;
    updateMarketResultsOnly();
  } else if (target.id === 'market-level') {
    ui.filters.level = target.value;
    updateMarketResultsOnly();
  } else if (target.id === 'market-sort') {
    ui.filters.sort = target.value;
    updateMarketResultsOnly();
  }
});

els.main.addEventListener('submit', event => {
  if (event.target.id !== 'mentor-offer-form') return;
  event.preventDefault();

  const form = event.target;
  const values = {
    title: form.querySelector('#offer-title').value,
    category: form.querySelector('#offer-category').value,
    level: form.querySelector('#offer-level').value,
    duration: form.querySelector('#offer-duration').value,
    cost: form.querySelector('#offer-cost').value,
    description: form.querySelector('#offer-description').value,
    times: ui.mentorSlots.map(t => t.trim()).filter(Boolean)
  };

  try {
    addOffer(state, values, Date.now());
    ui.mentorSlots = [''];
    ui.mentorFeedback = {
      type: 'success',
      message: `Published "${values.title.trim()}" to the Marketplace.`
    };
    persistAndRender(`Published offer "${values.title.trim()}".`);
  } catch (err) {
    ui.mentorFeedback = { type: 'error', message: err.message };
    const feedbackEl = document.getElementById('mentor-form-feedback');
    if (feedbackEl) {
      feedbackEl.innerHTML = `<div class="form-banner is-error" role="alert">${escapeHtml(err.message)}</div>`;
    }
    showNotice(err.message, 'error');
  }
});

els.main.addEventListener('click', event => {
  const btn = event.target.closest('[data-action]');
  if (!btn) return;

  const action = btn.dataset.action;

  if (action === 'clear-filters') {
    ui.filters = { query: '', category: 'All', level: 'All', sort: 'featured' };
    render();
  } else if (action === 'open-offer') {
    ui.dialog = { type: 'book', offerId: btn.dataset.offerId, slotId: '', error: '' };
    renderDialog();
  } else if (action === 'session-tab') {
    ui.sessionFilter = btn.dataset.tab;
    renderSessions();
  } else if (action === 'open-cancel') {
    ui.dialog = { type: 'cancel', sessionId: btn.dataset.sessionId, error: '' };
    renderDialog();
  } else if (action === 'pick-star') {
    const sid = btn.dataset.sessionId;
    const stars = Number(btn.dataset.stars);
    ui.ratingDrafts[sid] = stars;
    renderSessions();
  } else if (action === 'submit-rating') {
    const sid = btn.dataset.sessionId;
    const stars = ui.ratingDrafts[sid];
    try {
      review(state, sid, stars);
      delete ui.ratingDrafts[sid];
      persistAndRender(`Saved ${stars}/5 rating for ${sid}.`);
    } catch (err) {
      showNotice(err.message, 'error');
    }
  } else if (action === 'add-mentor-slot') {
    const list = document.getElementById('mentor-slots-list');
    ui.mentorSlots.push('');
    if (list) list.innerHTML = renderMentorSlotInputs();
  } else if (action === 'remove-mentor-slot') {
    const idx = Number(btn.dataset.slotIndex);
    if (ui.mentorSlots.length > 1) {
      ui.mentorSlots.splice(idx, 1);
      const list = document.getElementById('mentor-slots-list');
      if (list) list.innerHTML = renderMentorSlotInputs();
    }
  } else if (action === 'complete-session') {
    const sid = btn.dataset.sessionId;
    try {
      complete(state, sid, Date.now());
      const session = state.sessions.find(s => s.id === sid);
      persistAndRender(`Completed ${sid}. Earned ${formatCredits(session?.cost ?? 0)}.`);
    } catch (err) {
      showNotice(err.message, 'error');
    }
  }
});

els.dialog.addEventListener('change', event => {
  if (event.target.name === 'booking-slot' && ui.dialog?.type === 'book') {
    ui.dialog.slotId = event.target.value;
    ui.dialog.error = '';
    renderDialog();
  }
});

els.dialog.addEventListener('click', event => {
  if (event.target === els.dialog) {
    closeDialog();
    return;
  }
  const btn = event.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;

  if (action === 'close-dialog') {
    closeDialog();
  } else if (action === 'confirm-book' && ui.dialog?.type === 'book') {
    try {
      const bookingId = book(state, ui.dialog.offerId, ui.dialog.slotId, Date.now());
      ui.dialog = { type: 'booked', bookingId };
      persistAndRender(`Booked session ${bookingId}.`);
    } catch (err) {
      ui.dialog.error = err.message;
      renderDialog();
    }
  } else if (action === 'goto-sessions') {
    closeDialog();
    location.hash = '#sessions';
  } else if (action === 'confirm-cancel' && ui.dialog?.type === 'cancel') {
    try {
      const sid = btn.dataset.sessionId;
      const refund = cancel(state, sid, Date.now());
      closeDialog();
      persistAndRender(`Cancelled ${sid}. Refunded ${formatCredits(refund)}.`);
    } catch (err) {
      ui.dialog.error = err.message;
      renderDialog();
    }
  }
});

els.dialog.addEventListener('cancel', event => {
  event.preventDefault();
  closeDialog();
});

render();
