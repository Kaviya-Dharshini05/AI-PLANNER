const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'local-store.json');

const state = {
  mode: 'supabase', // 'supabase' | 'local_dev_fallback'
  reason: null
};

function setMode(mode, reason = null) {
  state.mode = mode;
  state.reason = reason;
}

function getMode() {
  return { ...state };
}

function isLocalMode() {
  return state.mode === 'local_dev_fallback';
}

function ensureStoreFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({ users: [], trips: [] }, null, 2), 'utf8');
  }
}

function readStore() {
  ensureStoreFile();
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      trips: Array.isArray(parsed.trips) ? parsed.trips : []
    };
  } catch {
    return { users: [], trips: [] };
  }
}

function writeStore(data) {
  ensureStoreFile();
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function newId() {
  return crypto.randomUUID();
}

// Users CRUD
function createUser(userObj) {
  const store = readStore();
  const now = new Date().toISOString();
  const user = {
    id: newId(),
    name: userObj.name,
    email: String(userObj.email || '').trim().toLowerCase(),
    password: userObj.password,
    preferences: userObj.preferences || {},
    created_at: now,
    updated_at: now
  };
  store.users.push(user);
  writeStore(store);
  return user;
}

function findUserByEmail(email) {
  const normalized = String(email || '').trim().toLowerCase();
  return readStore().users.find((u) => String(u.email || '').toLowerCase() === normalized) || null;
}

function findUserById(id) {
  return readStore().users.find((u) => u.id === id) || null;
}

function updateUser(id, patch) {
  const store = readStore();
  const idx = store.users.findIndex((u) => u.id === id);
  if (idx === -1) return null;
  store.users[idx] = {
    ...store.users[idx],
    ...patch,
    id: store.users[idx].id,
    updated_at: new Date().toISOString()
  };
  writeStore(store);
  return store.users[idx];
}

function deleteUser(id) {
  const store = readStore();
  const next = store.users.filter((u) => u.id !== id);
  if (next.length === store.users.length) return false;
  store.users = next;
  writeStore(store);
  return true;
}

// Trips CRUD
function createTrip(tripObj) {
  const store = readStore();
  const now = new Date().toISOString();
  const trip = {
    id: newId(),
    ...tripObj,
    created_at: now,
    updated_at: now
  };
  store.trips.unshift(trip);
  writeStore(store);
  return attachUser(trip, store.users);
}

function attachUser(trip, users) {
  if (!trip) return null;
  const user = users.find((u) => u.id === trip.user_id);
  return {
    ...trip,
    users: user ? { id: user.id, name: user.name, email: user.email } : null
  };
}

function getTripsByUserId(userId, { status, limit = 10, page = 1 } = {}) {
  const store = readStore();
  let list = store.trips.filter((t) => t.user_id === userId);
  if (status) list = list.filter((t) => t.status === status);
  list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  const total = list.length;
  const start = (page - 1) * limit;
  const sliced = list.slice(start, start + limit).map((t) => attachUser(t, store.users));
  return {
    trips: sliced,
    total,
    totalPages: Math.max(Math.ceil(total / limit), 1),
    currentPage: page
  };
}

function getTripById(tripId, userId = null) {
  const store = readStore();
  const trip = store.trips.find((t) => t.id === tripId && (!userId || t.user_id === userId));
  return trip ? attachUser(trip, store.users) : null;
}

function updateTrip(tripId, userId, patch) {
  const store = readStore();
  const idx = store.trips.findIndex((t) => t.id === tripId && (!userId || t.user_id === userId));
  if (idx === -1) return null;
  store.trips[idx] = {
    ...store.trips[idx],
    ...patch,
    id: store.trips[idx].id,
    user_id: store.trips[idx].user_id,
    updated_at: new Date().toISOString()
  };
  writeStore(store);
  return attachUser(store.trips[idx], store.users);
}

function deleteTrip(tripId, userId) {
  const store = readStore();
  const next = store.trips.filter((t) => !(t.id === tripId && (!userId || t.user_id === userId)));
  if (next.length === store.trips.length) return false;
  store.trips = next;
  writeStore(store);
  return true;
}

module.exports = {
  setMode,
  getMode,
  isLocalMode,
  createUser,
  findUserByEmail,
  findUserById,
  updateUser,
  deleteUser,
  createTrip,
  getTripsByUserId,
  getTripById,
  updateTrip,
  deleteTrip,
  DATA_FILE
};
