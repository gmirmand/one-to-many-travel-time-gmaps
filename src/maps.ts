// Google Maps : chargement du script, saisie d'adresse et temps de trajet.
// La clé vient de .env.local (VITE_GOOGLE_API_KEY) ; elle n'est acceptée que depuis les adresses
// autorisées dans la console Google Cloud.
import type { Leg, Mode, Spot } from './types';

const KEY = import.meta.env.VITE_GOOGLE_API_KEY as string;

export interface Maps {
  places: google.maps.PlacesLibrary;
  routes: google.maps.RoutesLibrary;
}

let ready: Promise<Maps> | null = null;
let refused = false;
const refusedListeners: (() => void)[] = [];

// Google appelle cette fonction quand la clé est refusée (adresse non autorisée, quota…)
(window as unknown as { gm_authFailure: () => void }).gm_authFailure = () => {
  refused = true;
  refusedListeners.forEach((f) => f());
};
export const onRefused = (f: () => void) => { if (refused) f(); else refusedListeners.push(f); };

export function loadMaps(): Promise<Maps> {
  if (ready) return ready;
  ready = new Promise<void>((resolve, reject) => {
    const cb = '__loinMaps';
    (window as unknown as Record<string, unknown>)[cb] = () => resolve();
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${KEY}&language=fr&region=FR&loading=async&callback=${cb}`;
    s.async = true;
    s.onerror = () => { ready = null; reject(new Error('maps')); };
    document.head.appendChild(s);
  }).then(async () => ({
    places: (await google.maps.importLibrary('places')) as google.maps.PlacesLibrary,
    routes: (await google.maps.importLibrary('routes')) as google.maps.RoutesLibrary
  }));
  return ready;
}

export const FIELDS = ['place_id', 'name', 'formatted_address', 'geometry'];

export function toSpot(p: google.maps.places.PlaceResult): Spot | null {
  const loc = p.geometry?.location;
  if (!p.place_id || !loc) return null;
  return { id: p.place_id, name: p.name || p.formatted_address || '', address: p.formatted_address || '', lat: loc.lat(), lng: loc.lng() };
}

// Entrée sans choisir dans la liste : on prend la première proposition de Google
export async function firstMatch(text: string): Promise<Spot | null> {
  const { places } = await loadMaps();
  const preds = await new places.AutocompleteService().getPlacePredictions({ input: text }).catch(() => null);
  const first = preds?.predictions[0];
  if (!first) return null;
  return new Promise((resolve) => {
    new places.PlacesService(document.createElement('div')).getDetails({ placeId: first.place_id, fields: FIELDS }, (p, status) => {
      resolve(status === 'OK' && p ? toSpot(p) : null);
    });
  });
}

const TRAVEL: Record<Mode, string> = { walking: 'WALKING', bicycling: 'BICYCLING', transit: 'TRANSIT', driving: 'DRIVING' };

// Un départ vers plusieurs lieux, pour un mode : une seule requête (25 lieux au plus)
export async function legs(from: Spot, to: Spot[], mode: Mode): Promise<Leg[]> {
  const { routes } = await loadMaps();
  const res = await new routes.DistanceMatrixService().getDistanceMatrix({
    origins: [{ lat: from.lat, lng: from.lng }],
    destinations: to.map((t) => ({ lat: t.lat, lng: t.lng })),
    travelMode: TRAVEL[mode] as google.maps.TravelMode,
    unitSystem: google.maps.UnitSystem.METRIC
  });
  const at = Date.now();
  return res.rows[0].elements.map((e) => (e.status === 'OK' ? { s: e.duration.value, m: e.distance.value, at } : { s: null, m: null, at }));
}

export function directions(from: Spot, to: Spot, mode: Mode) {
  const q = new URLSearchParams({
    api: '1',
    origin: `${from.lat},${from.lng}`,
    origin_place_id: from.id,
    destination: `${to.lat},${to.lng}`,
    destination_place_id: to.id,
    travelmode: mode
  });
  return 'https://www.google.com/maps/dir/?' + q.toString();
}
