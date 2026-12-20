<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { FIELDS, firstMatch, loadMaps, toSpot } from '../maps';
import type { Spot } from '../types';

// Un champ d'adresse avec les propositions de Google. « keep » : le champ garde le lieu choisi
// (le départ) ; sinon il se vide pour en ajouter un autre (les lieux).
const props = defineProps<{ placeholder: string; label: string; value?: string; keep?: boolean }>();
const emit = defineEmits<{ pick: [Spot] }>();
const el = ref<HTMLInputElement | null>(null);
const text = ref(props.value || '');
const looking = ref(false);
let picked = false;

watch(() => props.value, (v) => { if (document.activeElement !== el.value) text.value = v || ''; });

const done = (s: Spot | null) => {
  looking.value = false;
  if (!s) return;
  emit('pick', s);
  text.value = props.keep ? s.name : '';
  if (el.value) el.value.value = text.value;
  if (props.keep) el.value?.blur();
};

onMounted(async () => {
  const { places } = await loadMaps().catch(() => ({ places: null }));
  if (!places || !el.value) return;
  const ac = new places.Autocomplete(el.value, { fields: FIELDS });
  ac.addListener('place_changed', () => {
    picked = true;
    const p = ac.getPlace();
    const s = toSpot(p);
    // Entrée sans choisir dans la liste : Google ne rend que le texte tapé
    if (s) done(s);
    else if (p.name) { looking.value = true; firstMatch(p.name).then(done); }
  });
});

const onKey = (e: KeyboardEvent) => {
  if (e.key === 'Escape') { text.value = props.keep ? props.value || '' : ''; el.value?.blur(); }
};
const onFocus = () => { picked = false; if (props.keep) requestAnimationFrame(() => el.value?.select()); };
// en quittant le champ sans rien choisir, le départ reprend son nom
const onBlur = () => setTimeout(() => { if (props.keep && !picked && !looking.value) text.value = props.value || ''; }, 200);
</script>

<template>
  <label class="place" :class="{ keep, looking }">
    <span class="sr-only">{{ label }}</span>
    <input
      ref="el" v-model="text" class="q" type="text" :placeholder="placeholder"
      autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"
      @keydown="onKey" @focus="onFocus" @blur="onBlur">
  </label>
</template>

<style scoped>
.place { position: relative; display: block; }
.q { width: 100%; background: none; border: 0; border-bottom: 2px solid var(--line); border-radius: 0; padding: 10px 0; outline: none; font: 700 22px/1.2 'Funnel Display', 'Funnel Sans', system-ui, sans-serif; letter-spacing: -.01em; transition: border-color .25s; }
.q::placeholder { color: var(--faint); }
.q:hover { border-bottom-color: color-mix(in srgb, var(--ink) 30%, transparent); }
.q:focus { border-bottom-color: var(--ink); }
.keep .q { font-size: clamp(30px, 5.4vw, 48px); font-weight: 800; letter-spacing: -.025em; padding: 6px 0 10px; border-bottom-width: 3px; text-overflow: ellipsis; }
.looking .q { animation: breathe 1.2s ease-in-out infinite; }
@keyframes breathe { 50% { opacity: .5; } }
</style>
