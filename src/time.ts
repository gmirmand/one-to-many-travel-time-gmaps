// 8 min · 1 h 05 · 2 h
export function duration(s: number) {
  const min = Math.max(1, Math.round(s / 60));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`;
}

// La couleur de la lampe dit si c'est loin : bleu tout près, orange très loin
export function heat(s: number | null) {
  if (s == null) return 'none';
  const min = s / 60;
  return min <= 15 ? 'h1' : min <= 30 ? 'h2' : min <= 45 ? 'h3' : 'h4';
}

// L'adresse sans le nom du lieu quand Google le répète, et sans « France »
export function shortAddress(name: string, address: string) {
  let a = address.replace(/,\s*France$/, '');
  if (a.startsWith(name + ', ')) a = a.slice(name.length + 2);
  return a === name ? '' : a;
}
