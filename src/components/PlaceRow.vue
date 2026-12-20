<script setup lang="ts">
import { computed } from 'vue';
import { directions } from '../maps';
import { legOf } from '../store';
import { duration, heat, shortAddress } from '../time';
import { MODES, MODE_NAMES, type Spot } from '../types';
import ModeIcon from './ModeIcon.vue';

// Un lieu : son nom, puis le temps pour y aller dans chaque mode. Chaque temps ouvre l'itinéraire dans Google Maps.
const props = defineProps<{ from: Spot; to: Spot }>();
const emit = defineEmits<{ remove: [] }>();

const cells = computed(() => {
  const all = MODES.map((mode) => ({ mode, leg: legOf(props.from, props.to, mode) }));
  const known = all.map((c) => c.leg?.s).filter((s): s is number => s != null);
  const best = known.length ? Math.min(...known) : null;
  return all.map((c) => ({
    ...c,
    best: c.leg?.s != null && c.leg.s === best,
    text: !c.leg ? '' : c.leg.s == null ? '—' : duration(c.leg.s),
    label: `${MODE_NAMES[c.mode]} : ${!c.leg ? 'calcul…' : c.leg.s == null ? 'pas de trajet' : duration(c.leg.s)}`
  }));
});
const sub = computed(() => shortAddress(props.to.name, props.to.address));
</script>

<template>
  <li class="row">
    <div class="who">
      <span class="name">{{ to.name }}</span>
      <span v-if="sub" class="sub">{{ sub }}</span>
    </div>
    <div class="times">
      <a
        v-for="c in cells" :key="c.mode" class="t" :class="[heat(c.leg?.s ?? null), { wait: !c.leg, best: c.best }]"
        :href="directions(from, to, c.mode)" target="_blank" rel="noopener" :aria-label="c.label">
        <ModeIcon :mode="c.mode" />
        <span class="v">{{ c.text }}</span>
      </a>
    </div>
    <button class="x" type="button" :aria-label="`Retirer ${to.name}`" @click="emit('remove')">
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" /></svg>
    </button>
  </li>
</template>

<style scoped>
.row { display: grid; grid-template-columns: minmax(0, 1fr) auto 34px; align-items: center; gap: 6px 18px; padding: 14px 0; border-top: 1px solid var(--line); animation: rise .5s var(--out) both; }
.who { display: grid; min-width: 0; }
.name { font: 700 19px/1.25 'Funnel Display', 'Funnel Sans', system-ui, sans-serif; overflow-wrap: anywhere; }
.sub { font-size: 14px; color: var(--faint); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.times { display: grid; grid-template-columns: repeat(4, 86px); gap: 4px; }
.t { display: flex; align-items: center; gap: 7px; height: 38px; padding: 0 8px; border-radius: 10px; text-decoration: none; color: var(--soft); font-variant-numeric: tabular-nums; font-size: 15px; font-weight: 600; white-space: nowrap; transition: background-color .2s, color .2s; }
.t svg { flex: none; opacity: .7; }
.t:hover { background: var(--hover); }
.t .v { transition: opacity .3s; }
.t.best { background: color-mix(in srgb, currentColor 14%, transparent); }
.t.h1 { color: #8fa2ff; } .t.h2 { color: #ad98ff; } .t.h3 { color: #e588c2; } .t.h4 { color: #f2955f; }
.t.none { color: var(--faint); }
.t.wait .v::after { content: ''; display: inline-block; width: 22px; height: 6px; border-radius: 3px; background: var(--line); animation: breathe 1.2s ease-in-out infinite; vertical-align: middle; }
.x { display: grid; place-items: center; width: 34px; height: 34px; border: 0; border-radius: 999px; background: none; color: var(--faint); cursor: pointer; opacity: 0; transition: opacity .2s, background-color .2s, color .2s; }
.row:hover .x, .x:focus-visible { opacity: 1; }
.x:hover { background: var(--hover); color: var(--ink); }
@keyframes breathe { 50% { opacity: .4; } }
@media (hover: none) { .x { opacity: 1; } }
@media (max-width: 759px) {
  .row { grid-template-columns: minmax(0, 1fr) 34px; }
  .times { grid-column: 1 / -1; grid-row: 2; grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .t { padding: 0 6px; gap: 5px; font-size: 14px; }
}
</style>
