<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';

// La lampe de getget.space, en fond, avec l'identité de loin. (couleurs et récipient tirés du nom).
// Elle tourne doucement au repos et chauffe pendant que Google calcule les trajets : la cire monte plus franchement.
const props = defineProps<{ hot: boolean }>();
const cv = ref<HTMLCanvasElement | null>(null);
const noGl = ref(false);
// sans WebGL (ou sans getget.space), une tache floue aux couleurs de la lampe
const blur = ref<Record<string, string>>({ '--c0': '#5e44d8', '--c1': '#b23c86', '--c2': '#c4622f' });
let cleanup = () => {};
let gone = false;

// Le moteur est commun à tous les outils de getget.space : on le charge depuis getget.space,
// pour qu'une amélioration de la lampe arrive ici sans redéployer l'appli.
const loadLampe = () => new Promise<GetgetLampe | null>((done) => {
  if (window.GetgetLampe) { done(window.GetgetLampe); return; }
  const s = document.createElement('script');
  s.src = 'https://getget.space/lampe.js?t=' + Math.floor(Date.now() / 3e5); // nouvelle adresse toutes les 5 min : jamais plus vieux en cache
  s.async = true;
  s.onload = () => done(window.GetgetLampe || null);
  s.onerror = () => done(null);
  document.head.appendChild(s);
});

onMounted(async () => {
  const L = await loadLampe();
  if (gone) return;
  if (L) {
    const pal = L.identity('loin', false).pal.map((c) => 'rgb(' + c.map((v) => Math.round(v * 255)).join(' ') + ')');
    blur.value = { '--c0': pal[1], '--c1': pal[2], '--c2': pal[3] };
  }
  const canvas = cv.value!;
  const eng = L && L.makeLava(canvas, L.identity('loin'));
  if (!L || !eng) { noGl.value = true; return; }
  // mouvement réduit : la cire coule lentement, sans réaction au défilement et sans grain qui scintille
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const ctrl = { gx: 0, gy: 0, hover: false, mx: 0, my: 0, sv: 0, heat: props.hot ? 1.4 : 0.85, calme: reduce.matches };
  let pace = props.hot ? 1.1 : 0.8, k = 1;
  const W = () => document.documentElement.clientWidth;
  const H = () => window.innerHeight;
  // en plein écran sur téléphone, le haut de l'écran est occupé par l'encoche : la lampe descend d'autant
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;height:env(safe-area-inset-top);visibility:hidden;pointer-events:none';
  document.body.appendChild(probe);
  // placement commun à getget.space : à droite et centrée sur ordinateur, en haut derrière le titre sur téléphone
  let suivi = scrollY;
  const aim = (t: number) => {
    const p = L.layout(W(), H(), eng.identity(), { t, sy: suivi, top: probe.offsetHeight });
    ctrl.gx = p.gx; ctrl.gy = p.gy; k = p.k;
  };
  let lastSy = scrollY, sv = 0;
  const t0 = performance.now();
  let last = t0, raf = 0;
  aim(0);
  eng.place(ctrl.gx, ctrl.gy);
  for (let i = 0; i < 360; i++) eng.step(1 / 60, ctrl);
  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    const sy = scrollY;
    if (dt > 0) sv += (Math.max(-4000, Math.min(4000, (sy - lastSy) / dt)) - sv) * Math.min(1, dt * 8);
    lastSy = sy;
    ctrl.calme = reduce.matches;
    ctrl.sv = ctrl.calme || Math.abs(sv) < 2 ? 0 : sv;
    suivi += (sy - suivi) * (ctrl.calme ? Math.min(1, dt * 1.5) : 1);
    const a = Math.min(1, dt * 0.8);
    ctrl.heat += ((props.hot ? 1.4 : 0.85) - ctrl.heat) * a;
    pace += ((props.hot ? 1.1 : 0.8) - pace) * a;
    aim((now - t0) / 1000);
    eng.step(dt * pace * (ctrl.calme ? L.LENT : 1), ctrl);
    eng.draw(W(), H(), k);
  };
  const loop = (now: number) => { frame(now); raf = requestAnimationFrame(loop); };
  const start = () => { if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  const still = () => { stop(); aim(0); eng.draw(W(), H(), k); };
  const onResize = () => { if (!raf) still(); };
  const onVis = () => (document.hidden ? stop() : start());
  const onScroll = () => document.body.classList.toggle('scrolled', scrollY > 120);
  addEventListener('resize', onResize);
  addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', onVis);
  onScroll();
  start();
  cleanup = () => {
    stop();
    probe.remove();
    removeEventListener('resize', onResize);
    removeEventListener('scroll', onScroll);
    document.removeEventListener('visibilitychange', onVis);
  };
});
onBeforeUnmount(() => { gone = true; cleanup(); });
</script>

<template>
  <div class="lamp" :class="{ nogl: noGl, hot }" :style="blur" aria-hidden="true">
    <canvas ref="cv"></canvas>
    <div class="still"></div>
  </div>
</template>

<style scoped>
.lamp { position: fixed; inset: 0; z-index: 0; pointer-events: none; animation: fade 2s ease-out .1s both; }
.lamp canvas { position: absolute; inset: 0; width: 100%; height: 100%; transition: opacity 1.2s ease; }
:global(body.scrolled .lamp canvas) { opacity: .72; }
.still { position: absolute; right: max(4vw, 40px); top: 50vh; width: 420px; height: 460px; transform: translateY(-50%); background: radial-gradient(closest-side at 45% 30%, var(--c0), transparent), radial-gradient(closest-side at 60% 70%, var(--c1), transparent), radial-gradient(closest-side at 40% 85%, var(--c2), transparent 80%); filter: blur(30px); opacity: .8; display: none; }
.nogl .still { display: block; }
@media (max-width: 759px) { .still { right: -40px; top: 150px; width: 280px; height: 300px; transform: none; } }
</style>
