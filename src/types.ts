export interface Spot {
  id: string; // place_id Google
  name: string;
  address: string;
  lat: number;
  lng: number;
}

export type Mode = 'walking' | 'bicycling' | 'transit' | 'driving';
export const MODES: Mode[] = ['walking', 'bicycling', 'transit', 'driving'];
export const MODE_NAMES: Record<Mode, string> = { walking: 'À pied', bicycling: 'À vélo', transit: 'En transports', driving: 'En voiture' };

// Un trajet calculé : durée en secondes, distance en mètres (null si impossible), date du calcul
export interface Leg {
  s: number | null;
  m: number | null;
  at: number;
}
