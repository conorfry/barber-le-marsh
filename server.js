require('dotenv').config();
const express = require('express');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'barber2024';
const DATA_DIR      = process.env.DATA_DIR || __dirname;
const BOOKINGS_FILE = path.join(DATA_DIR, 'bookings.json');
const CALENDAR_ICS_URL = process.env.CALENDAR_ICS_URL || '';

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const SERVICES = [
  { id: 'short-back-sides', name: "Short Back & Sides", price: 14.00, duration: 20, description: "1/2/3/4 on the back and sides with a trim on top.", category: 'men' },
  { id: 'classic-scissor', name: "Classic Haircut / Scissor Cut", price: 16.00, duration: 30, description: "A classic cut with scissors, or clippers and scissors.", category: 'men' },
  { id: 'skin-fade-taper', name: "Skin Fade / Taper", price: 16.00, duration: 30, description: "Faded or tapered on the back and sides, styled on top.", category: 'men' },
  { id: 'mullet-restyle', name: "Mullet / Restyle", price: 16.00, duration: 35, description: "A mullet, or a complete change of style.", category: 'men' },
  { id: 'one-length', name: "One Length", price: 7.00, duration: 10, description: "A single guard all over, no fade.", category: 'men' },
  { id: 'kids-skin-fade', name: "Kids Skin Fade (under 12)", price: 14.00, duration: 20, description: "A skin fade for under 12s.", category: 'kids' },
  { id: 'kids-simple-cut', name: "Kids Simple Cut (under 12)", price: 12.00, duration: 20, description: "A simple cut for under 12s.", category: 'kids' },
  { id: 'beard-trim', name: "Beard Trim", price: 6.00, duration: 10, description: "Beard trim and tidy.", category: 'beard' },
];

// Keyed by JS day-of-week (0=Sun). Days absent = closed.
const OPENING_HOURS = {
  2: { open: '10:00', close: '18:00' }, // Tuesday
  3: { open: '10:00', close: '18:00' }, // Wednesday
  4: { open: '12:00', close: '20:00' }, // Thursday
  5: { open: '10:00', close: '18:00' }, // Friday
  6: { open: '10:00', close: '16:00' }, // Saturday
};

// Online booking is only open on these days for now (subset of OPENING_HOURS).
const BOOKABLE_DAYS = [5, 6]; // Friday, Saturday

function toMins(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

function fromMins(n) {
  return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// ── Google Calendar (week-availability widget) ──────────────────────────────

function londonParts(date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hour12: false,
    }).formatToParts(date).map(p => [p.type, p.value])
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, minutes: toMins(`${parts.hour}:${parts.minute}`) };
}

// Parses a raw DTSTART/DTEND value into either an all-day date or a UK-local {date, minutes}.
function parseICSDateTime(value) {
  const m = value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2}))?(Z)?$/);
  if (!m) return null;
  const [, y, mo, d, h, mi, s, z] = m;
  if (h === undefined) return { allDay: true, date: `${y}-${mo}-${d}` };
  if (z) return { allDay: false, ...londonParts(new Date(Date.UTC(+y, mo - 1, +d, +h, +mi, +s))) };
  // Floating/local value — the feed's X-WR-TIMEZONE is Europe/London, so treat as UK wall-clock directly.
  return { allDay: false, date: `${y}-${mo}-${d}`, minutes: (+h) * 60 + (+mi) };
}

function parseICS(text) {
  const unfolded = text.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '');
  const events = [];
  for (const block of unfolded.split('BEGIN:VEVENT').slice(1)) {
    const body = block.split('END:VEVENT')[0];
    const startLine = body.match(/^DTSTART[^:\n]*:(\S+)/m);
    const endLine   = body.match(/^DTEND[^:\n]*:(\S+)/m);
    if (!startLine) continue;
    const start = parseICSDateTime(startLine[1]);
    const end   = endLine ? parseICSDateTime(endLine[1]) : null;
    if (start) events.push({ start, end });
  }
  return events;
}

// Reduces parsed events into { 'YYYY-MM-DD': [{start,end} in minutes-from-midnight] }.
function eventsToBusyByDate(events) {
  const busy = {};
  for (const { start, end } of events) {
    if (start.allDay) {
      (busy[start.date] ??= []).push({ start: 0, end: 24 * 60 });
      continue;
    }
    const endMinutes = end && !end.allDay && end.date === start.date ? end.minutes : start.minutes + 30;
    (busy[start.date] ??= []).push({ start: start.minutes, end: Math.max(endMinutes, start.minutes + 1) });
  }
  return busy;
}

let calendarCache = { fetchedAt: 0, busyByDate: {} };
const CALENDAR_CACHE_MS = 15 * 60 * 1000;

async function getBusyByDate() {
  if (!CALENDAR_ICS_URL) return {};
  if (Date.now() - calendarCache.fetchedAt < CALENDAR_CACHE_MS) return calendarCache.busyByDate;
  try {
    const res = await fetch(CALENDAR_ICS_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    calendarCache = { fetchedAt: Date.now(), busyByDate: eventsToBusyByDate(parseICS(await res.text())) };
  } catch (err) {
    console.error('Calendar fetch failed, using stale cache:', err.message);
  }
  return calendarCache.busyByDate;
}

function readBookings() {
  try {
    if (!fs.existsSync(BOOKINGS_FILE)) return [];
    return JSON.parse(fs.readFileSync(BOOKINGS_FILE, 'utf8'));
  } catch { return []; }
}

function writeBookings(data) {
  fs.writeFileSync(BOOKINGS_FILE, JSON.stringify(data, null, 2));
}

// ── Shop: product pages, Meta catalogue feed, Instagram checkout ───────────

const { renderProductPage, renderCatalogCsv, PRODUCTS } = require('./product-page');

app.get('/shop/:slug', (req, res) => {
  const product = PRODUCTS.find(p => p.slug === req.params.slug);
  if (!product) return res.redirect(302, '/shop.html');
  res.type('html').send(renderProductPage(product));
});

app.get('/catalog.csv', (_req, res) => {
  res.type('text/csv').send(renderCatalogCsv());
});

const { checkoutHandler, renderOrderConfirmed } = require('./checkout');

app.get('/checkout', checkoutHandler);

app.get('/order-confirmed', (_req, res) => {
  res.type('html').send(renderOrderConfirmed());
});

app.get('/api/services', (_req, res) => res.json(SERVICES));
app.get('/api/hours',   (_req, res) => res.json(OPENING_HOURS));

app.get('/api/availability', (req, res) => {
  const { date, serviceId } = req.query;
  if (!date || !serviceId) return res.status(400).json({ error: 'date and serviceId required' });

  const day = new Date(date + 'T12:00:00').getDay();
  const hours = OPENING_HOURS[day];
  if (!hours || !BOOKABLE_DAYS.includes(day)) return res.json({ available: false, slots: [] });

  const service = SERVICES.find(s => s.id === serviceId);
  if (!service) return res.status(400).json({ error: 'Invalid service' });

  const openMin  = toMins(hours.open);
  const closeMin = toMins(hours.close);
  const existing = readBookings().filter(b => b.date === date && b.status === 'confirmed');

  const slots = [];
  for (let t = openMin; t + service.duration <= closeMin; t += 30) {
    const end = t + service.duration;
    const conflict = existing.some(b => {
      const bs = toMins(b.time), be = bs + b.duration;
      return t < be && end > bs;
    });
    if (!conflict) slots.push(fromMins(t));
  }

  res.json({ available: true, slots, hours });
});

const MAX_WEEK_OFFSET = 4; // how many weeks ahead the homepage strip can page into

app.get('/api/week-availability', async (req, res) => {
  const offset = Math.min(MAX_WEEK_OFFSET, Math.max(0, parseInt(req.query.offset, 10) || 0));
  const busyByDate = await getBusyByDate();
  const today = londonParts(new Date()).date;
  const minDuration = Math.min(...SERVICES.map(s => s.duration));

  const days = [];
  for (let i = 0; i < 7; i++) {
    const [y, mo, d] = today.split('-').map(Number);
    const anchor = new Date(Date.UTC(y, mo - 1, d, 12)); // noon UTC avoids DST edge cases
    anchor.setUTCDate(anchor.getUTCDate() + offset * 7 + i);
    const date = `${anchor.getUTCFullYear()}-${String(anchor.getUTCMonth() + 1).padStart(2, '0')}-${String(anchor.getUTCDate()).padStart(2, '0')}`;
    const weekday = anchor.getUTCDay();
    const hours = OPENING_HOURS[weekday];

    if (!hours) {
      days.push({ date, weekday: DAY_NAMES[weekday], type: 'closed' });
      continue;
    }
    if (!BOOKABLE_DAYS.includes(weekday)) {
      days.push({ date, weekday: DAY_NAMES[weekday], type: 'walkin', hours });
      continue;
    }

    const busy = busyByDate[date] || [];
    const openMin = toMins(hours.open), closeMin = toMins(hours.close);
    let free = 0, total = 0;
    for (let t = openMin; t + minDuration <= closeMin; t += 30) {
      total++;
      const end = t + minDuration;
      if (!busy.some(b => t < b.end && end > b.start)) free++;
    }
    const status = free === 0 ? 'full' : free <= 2 ? 'limited' : 'open';
    days.push({ date, weekday: DAY_NAMES[weekday], type: 'bookable', hours, status, freeSlots: free, totalSlots: total });
  }

  res.json({ days, live: !!CALENDAR_ICS_URL, offset, maxOffset: MAX_WEEK_OFFSET });
});

app.post('/api/bookings', (req, res) => {
  const { serviceId, date, time, name, phone, email } = req.body;
  if (!serviceId || !date || !time || !name || !phone)
    return res.status(400).json({ error: 'Missing required fields' });

  const service = SERVICES.find(s => s.id === serviceId);
  if (!service) return res.status(400).json({ error: 'Invalid service' });

  const day = new Date(date + 'T12:00:00').getDay();
  if (!OPENING_HOURS[day]) return res.status(400).json({ error: 'Shop is closed on this day' });
  if (!BOOKABLE_DAYS.includes(day)) return res.status(400).json({ error: 'Online booking is only available on Fridays and Saturdays for now' });

  const bookings = readBookings();
  const slotStart = toMins(time);
  const slotEnd   = slotStart + service.duration;
  const conflict  = bookings
    .filter(b => b.date === date && b.status === 'confirmed')
    .some(b => { const bs = toMins(b.time), be = bs + b.duration; return slotStart < be && slotEnd > bs; });

  if (conflict)
    return res.status(409).json({ error: 'This slot was just taken — please choose another time.' });

  const booking = {
    id: uuidv4(),
    serviceId,
    serviceName: service.name,
    price: service.price,
    duration: service.duration,
    date,
    time,
    name:  name.trim(),
    phone: phone.trim(),
    email: (email || '').trim(),
    createdAt: new Date().toISOString(),
    status: 'confirmed',
  };

  bookings.push(booking);
  writeBookings(bookings);
  res.json({ success: true, booking });
});

// ── Admin ──────────────────────────────────────────────────────────────────

app.get('/api/admin/bookings', (req, res) => {
  if (req.query.password !== ADMIN_PASSWORD)
    return res.status(401).json({ error: 'Unauthorised' });

  let data = readBookings();
  if (req.query.date) data = data.filter(b => b.date === req.query.date);
  data = data.filter(b => b.status === 'confirmed');
  data.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  res.json(data);
});

app.delete('/api/admin/bookings/:id', (req, res) => {
  if (req.query.password !== ADMIN_PASSWORD)
    return res.status(401).json({ error: 'Unauthorised' });

  const data = readBookings();
  const idx  = data.findIndex(b => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });

  data[idx].status = 'cancelled';
  writeBookings(data);
  res.json({ success: true });
});

app.listen(PORT, () => {
  console.log(`\n✂  Barber Le Marsh`);
  console.log(`   Booking site → http://localhost:${PORT}`);
  console.log(`   Admin panel  → http://localhost:${PORT}/admin.html\n`);
});
