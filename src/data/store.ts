import { useSyncExternalStore } from 'react';
import type { DB } from './types';
import { buildSeed, DB_VERSION } from './seed';

// Mock backend: the whole demo database lives in localStorage and is synced between
// open tabs with BroadcastChannel, so a patient tab and a staff tab see each other's changes live.
// Swap this module for real API calls later (see src/data/api.ts).

const KEY = 'dn-portal-db';
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('dn-portal') : null;
const listeners = new Set<() => void>();

function load(): DB {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const db = JSON.parse(raw) as DB;
      if (db.version === DB_VERSION) return db;
    }
  } catch { /* fall through to seed */ }
  const db = buildSeed();
  persist(db);
  return db;
}

function persist(db: DB) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch (e) {
    console.warn('Could not save demo data (storage full?)', e);
  }
}

let state: DB = load();

function emit() { listeners.forEach((l) => l()); }

channel?.addEventListener('message', () => {
  state = load();
  emit();
});
window.addEventListener('storage', (e) => {
  if (e.key === KEY) { state = load(); emit(); }
});

export function getDB(): DB { return state; }

/** Apply a mutation immutably-ish: we clone the top level and let the mutator edit arrays/objects. */
export function update(mutator: (draft: DB) => void) {
  const draft: DB = structuredClone(state);
  mutator(draft);
  state = draft;
  persist(state);
  channel?.postMessage('changed');
  emit();
}

export function resetDemo() {
  state = buildSeed();
  persist(state);
  channel?.postMessage('changed');
  emit();
}

export function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** Subscribe to the whole DB (stable reference between updates) and derive during render. */
export function useDB<T>(selector: (db: DB) => T): T {
  const db = useSyncExternalStore(subscribe, getDB);
  return selector(db);
}

export const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
