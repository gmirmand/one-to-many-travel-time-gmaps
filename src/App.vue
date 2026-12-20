<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import LavaLamp from './components/LavaLamp.vue';
import PlaceInput from './components/PlaceInput.vue';
import PlaceRow from './components/PlaceRow.vue';
import { legs, loadMaps, onRefused } from './maps';
import { addTo, forgetRecent, importFromHash, legKey, legOf, removeTo, setFrom, state } from './store';
import { shortAddress } from './time';
import { MODES, type Spot } from './types';

importFromHash();

const busy = ref(0);
const broken = ref(false);
loadMaps().catch(() => (broken.value = true));
onRefused(() => (broken.value = true));

const others = computed(() => state.recent.filter((r) => r.id !== state.from?.id));
const fromSub = computed(() => (state.from ? shortAddress(state.from.name, state.from.address) : ''));

// Calcule ce qui manque : une requête par mode pour tous les lieux d'un coup
const asked = new Set<string>();
async function fill() {
  const from = state.from;
  if (!from || broken.value) return;
  for (const mode of MODES) {
    const missing = state.to.filter((t) => !legOf(from, t, mode) && !asked.has(legKey(from, t, mode)));
    for (let i = 0; i < missing.length; i += 25) {
      const part = missing.slice(i, i + 25);
      part.forEach((t) => asked.add(legKey(from, t, mode)));
      busy.value++;
      legs(from, part, mode)
        .then((res) => res.forEach((leg, k) => (state.legs[legKey(from, part[k], mode)] = leg)))
        .catch(() => part.forEach((t) => asked.delete(legKey(from, t, mode))))
        .finally(() => busy.value--);
    }
  }
}
watch(() => [state.from?.id, state.to.map((t) => t.id).join()], fill, { immediate: true });

const pickTo = (s: Spot) => addTo(s);
</script>

<template>
  <LavaLamp :hot="busy > 0" />
  <main class="wrap">
    <a class="mark" href="https://getget.space" aria-label="loin., un outil de getget.space">loin.</a>

    <section class="from">
      <PlaceInput keep label="Départ" placeholder="D’où ?" :value="state.from?.name" @pick="setFrom" />
      <p v-if="fromSub" class="sub">{{ fromSub }}</p>
      <ul v-if="others.length" class="recent" aria-label="Départs récents">
        <li v-for="r in others" :key="r.id">
          <button class="chip" type="button" @click="setFrom(r)">{{ r.name }}</button>
          <button class="forget" type="button" :aria-label="`Oublier ${r.name}`" @click="forgetRecent(r.id)">
            <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
          </button>
        </li>
      </ul>
    </section>

    <section v-if="state.from" class="to">
      <TransitionGroup tag="ul" name="row" class="rows">
        <PlaceRow v-for="t in state.to" :key="t.id" :from="state.from" :to="t" @remove="removeTo(t.id)" />
      </TransitionGroup>
      <PlaceInput label="Ajouter un lieu" placeholder="Vers où ?" @pick="pickTo" />
    </section>

    <p v-if="broken" class="broken" role="alert">Google Maps ne répond pas.</p>
  </main>
</template>

<style scoped>
.wrap { position: relative; z-index: 1; max-width: 760px; margin: 0 auto; padding: max(36px, calc(env(safe-area-inset-top) + 16px)) max(28px, env(safe-area-inset-right)) calc(64px + env(safe-area-inset-bottom)) max(28px, env(safe-area-inset-left)); display: grid; gap: 40px; }
.mark { width: max-content; font: 800 72px/1 'Funnel Display', 'Funnel Sans', system-ui, sans-serif; letter-spacing: -.035em; text-decoration: none; animation: rise .8s var(--out) both; }
.from { display: grid; gap: 8px; animation: rise .8s .1s var(--out) both; }
.sub { color: var(--faint); font-size: 15px; }
.recent { list-style: none; margin: 8px 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
.recent li { display: flex; align-items: center; border: 1px solid var(--line); border-radius: 999px; animation: rise .4s var(--out) both; }
.chip { border: 0; background: none; cursor: pointer; padding: 7px 4px 7px 13px; font-size: 14px; font-weight: 600; color: var(--soft); max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; transition: color .2s; }
.chip:hover { color: var(--ink); }
.forget { display: grid; place-items: center; width: 28px; height: 28px; margin-right: 3px; border: 0; border-radius: 999px; background: none; color: var(--faint); cursor: pointer; transition: color .2s, background-color .2s; }
.forget:hover { color: var(--ink); background: var(--hover); }
.to { display: grid; gap: 14px; animation: rise .6s var(--out) both; }
.rows { list-style: none; margin: 0; padding: 0; }
.rows :deep(.row:first-child) { border-top: 0; }
.row-leave-active { transition: opacity .25s, transform .3s var(--out); position: absolute; width: 100%; }
.row-leave-to { opacity: 0; transform: translateX(16px); }
.row-move { transition: transform .35s var(--out); }
.broken { color: var(--hot); font-weight: 600; }
@media (max-width: 759px) {
  .wrap { gap: 32px; padding-left: max(20px, env(safe-area-inset-left)); padding-right: max(20px, env(safe-area-inset-right)); }
  .mark { font-size: 54px; margin-top: 56px; }
}
</style>
