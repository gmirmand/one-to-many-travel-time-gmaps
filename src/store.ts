// Ce que loin. retient, dans ce navigateur seulement : le départ, les lieux, les départs récents
// et les trajets déjà calculés (pour ne pas redemander à Google).
import { reactive, watch } from 'vue';
import type { Leg, Mode, Spot } from './types';

const KEY = 'loin';
const KEEP = 30 * 24 * 3600 * 1000; // un trajet calculé reste valable 30 jours
const RECENT = 6;

interface Saved {
  v: 1;
  from: Spot | null;
  to: Spot[];
  recent: Spot[];
  legs: Record<string, Leg>;
}

const blank = (): Saved => ({ v: 1, from: null, to: [], recent: [], legs: {} });

function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return blank();
    const s = { ...blank(), ...JSON.parse(raw) } as Saved;
    const now = Date.now();
    for (const k of Object.keys(s.legs)) if (now - s.legs[k].at > KEEP) delete s.legs[k];
    return s;
  } catch {
    return blank();
  }
}

export const state = reactive<Saved>(load());

watch(state, () => {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* navigation privée pleine : tant pis */ }
}, { deep: true });

export const legKey = (from: Spot, to: Spot, mode: Mode) => `${from.id}>${to.id}>${mode}`;
export const legOf = (from: Spot, to: Spot, mode: Mode): Leg | undefined => state.legs[legKey(from, to, mode)];

export function setFrom(s: Spot) {
  const prev = state.from;
  state.from = s;
  state.recent = [s, ...(prev && prev.id !== s.id ? [prev] : []), ...state.recent.filter((r) => r.id !== s.id && r.id !== prev?.id)].slice(0, RECENT);
}

export function forgetRecent(id: string) {
  state.recent = state.recent.filter((r) => r.id !== id);
}

export function addTo(s: Spot) {
  if (state.from?.id === s.id || state.to.some((t) => t.id === s.id)) return false;
  state.to.push(s);
  return true;
}

export function removeTo(id: string) {
  state.to = state.to.filter((t) => t.id !== id);
}

// Adresses venues de l'ancien traveltime.getget.space : #import=<base64url d'un JSON { from, to }>
export function importFromHash() {
  const m = /^#import=([\w-]+)$/.exec(location.hash);
  if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  try {
    const json = new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
    const data = JSON.parse(json) as { from?: Spot | null; to?: Spot[] };
    const ok = (s: unknown): s is Spot => !!s && typeof (s as Spot).id === 'string' && Number.isFinite((s as Spot).lat) && Number.isFinite((s as Spot).lng);
    if (ok(data.from) && !state.from) setFrom(data.from);
    for (const t of data.to || []) if (ok(t)) addTo(t);
  } catch { /* lien abîmé : on ignore */ }
}
