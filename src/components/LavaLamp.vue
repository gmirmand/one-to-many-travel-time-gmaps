<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { makeLava } from '../lava';

// La lampe de getget.space, en fond. Elle tourne doucement au repos et chauffe
// pendant que Google calcule les trajets : la cire rougit et monte plus franchement.
const props = defineProps<{ hot: boolean }>();
const cv = ref<HTMLCanvasElement | null>(null);
const noGl = ref(false);
let cleanup = () => {};

onMounted(() => {
  const canvas = cv.value!;
  const eng = makeLava(canvas);
  if (!eng) { noGl.value = true; return; }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const ctrl = { gx: 0, gy: 0, hover: false, mx: 0, my: 0, sv: 0, heat: props.hot ? 1.4 : 0.85 };
  let pace = props.hot ? 1.1 : 0.8;
  const W = () => document.documentElement.clientWidth;
  const H = () => window.innerHeight;
  const small = () => W() < 760;
  // en plein écran sur téléphone, le haut de l'écran est occupé par l'encoche : la lampe descend d'autant
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;height:env(safe-area-inset-top);visibility:hidden;pointer-events:none';
  document.body.appendChild(probe);
  const safeTop = () => probe.offsetHeight;
  const scale = () => (small() ? 0.4 : Math.max(0.5, Math.min(0.95, W() / 1320, H() / 880)));
  // Sur ordinateur, la lampe occupe la droite et laisse la liste à gauche ;
  // sur téléphone, elle coiffe le haut de l'écran et s'en va quand on descend.
  const aim = (t: number) => {
    const w = W(), h = H();
    if (small()) {
      ctrl.gx = w - 78 + Math.sin(t * 0.05) * 10;
      ctrl.gy = 112 + safeTop() - Math.min(scrollY * 0.5, 260);
    } else {
      ctrl.gx = (w >= 1100 ? Math.min(w * 0.8, w / 2 + 540) : w * 0.82) + Math.sin(t * 0.05) * 40 * scale();
      ctrl.gy = h * 0.46 + Math.cos(t * 0.037) * 16 - Math.min(scrollY * 0.18, h * 0.2);
    }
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
    ctrl.sv = Math.abs(sv) < 2 ? 0 : sv;
    const k = Math.min(1, dt * 0.8);
    ctrl.heat += ((props.hot ? 1.4 : 0.85) - ctrl.heat) * k;
    pace += ((props.hot ? 1.1 : 0.8) - pace) * k;
    aim((now - t0) / 1000);
    eng.step(dt * pace, ctrl);
    eng.draw(W(), H(), scale());
  };
  const loop = (now: number) => { frame(now); raf = requestAnimationFrame(loop); };
  const start = () => { if (!raf && !reduce.matches && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  const still = () => { stop(); eng.draw(W(), H(), scale()); };
  const onReduce = () => (reduce.matches ? still() : start());
  const onResize = () => { if (!raf) still(); };
  const onVis = () => (document.hidden ? stop() : start());
  const onScroll = () => document.body.classList.toggle('scrolled', scrollY > 120);
  reduce.addEventListener('change', onReduce);
  addEventListener('resize', onResize);
  addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', onVis);
  onScroll();
  if (reduce.matches) still(); else start();
  cleanup = () => {
    stop();
    probe.remove();
    reduce.removeEventListener('change', onReduce);
    removeEventListener('resize', onResize);
    removeEventListener('scroll', onScroll);
    document.removeEventListener('visibilitychange', onVis);
  };
});
onBeforeUnmount(() => cleanup());
</script>

<template>
  <div class="lamp" :class="{ nogl: noGl, hot }" aria-hidden="true">
    <canvas ref="cv"></canvas>
    <div class="still"></div>
  </div>
</template>

<style scoped>
.lamp { position: fixed; inset: 0; z-index: 0; pointer-events: none; animation: fade 2s ease-out .1s both; }
.lamp canvas { position: absolute; inset: 0; width: 100%; height: 100%; transition: opacity 1.2s ease; }
:global(body.scrolled) .lamp canvas { opacity: .72; }
.still { position: absolute; right: 6vw; top: 40vh; width: 360px; height: 400px; transform: translateY(-50%); background: radial-gradient(closest-side at 45% 30%, #5e44d8, transparent), radial-gradient(closest-side at 60% 70%, #b23c86, transparent), radial-gradient(closest-side at 40% 85%, #c4622f, transparent 80%); filter: blur(30px); opacity: .8; display: none; }
.nogl .still { display: block; }
@media (max-width: 759px) { .still { right: -60px; top: 120px; width: 260px; height: 280px; } }
</style>
