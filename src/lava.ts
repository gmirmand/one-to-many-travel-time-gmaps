// @ts-nocheck
// Moteur de la lampe à lave, repris tel quel de getget.space (même cire, même grain).
// Seul ajout : ctrl.heat, qui fait chauffer la cire pendant un calcul.
export function makeLava(cv) {
  let gl = null;
  try { gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, depth: false, stencil: false }); } catch (e) { gl = null; }
  if (!gl) return null;
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = [
    'precision highp float;',
    'uniform vec2 uRes;uniform float uScale;uniform vec4 uB[20];uniform int uN;uniform sampler2D uNoise;uniform vec2 uOff;',
    'const float TH=.42;',
    'vec3 pal(float t){',
    '  vec3 c0=vec3(.20,.30,.80),c1=vec3(.37,.26,.85),c2=vec3(.70,.24,.53),c3=vec3(.82,.39,.18);',
    '  t=clamp(t,0.,1.);',
    '  if(t<.42)return mix(c0,c1,t/.42);if(t<.74)return mix(c1,c2,(t-.42)/.32);return mix(c2,c3,(t-.74)/.26);}',
    'void main(){',
    '  vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uScale;',
    '  float f=0.;vec2 g=vec2(0.);vec3 col=vec3(0.);float ws=0.;',
    '  for(int i=0;i<20;i++){if(i>=uN)break;vec4 b=uB[i];vec2 d=p-b.xy;float R2=4.*b.z*b.z;float q=dot(d,d)/R2;',
    '    if(q<1.){float o=1.-q;float k=o*o*o;f+=k;g-=6.*o*o*d/R2;col+=pal(b.w)*k;ws+=k;}}',
    '  if(ws<1e-5){gl_FragColor=vec4(0.);return;}',
    '  col/=ws;',
    '  float sd=(f-TH)/(length(g)+1e-5);',
    '  float ins=smoothstep(-1.2,1.2,sd*uScale);',
    '  float halo=smoothstep(TH*.2,TH,f)*.3*(1.-ins);',
    '  float n=texture2D(uNoise,(gl_FragCoord.xy+uOff)/256.).r-.5;',
  '  vec3 c=clamp(col*(1.+n*.6)+n*.04,0.,1.);',
  '  gl_FragColor=vec4(c*(ins+halo),ins+halo);}'
  ].join('\n');
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
  const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return null;
  const pr = gl.createProgram();
  gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'a');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uRes = gl.getUniformLocation(pr, 'uRes'), uScale = gl.getUniformLocation(pr, 'uScale');
  const uB = gl.getUniformLocation(pr, 'uB'), uN = gl.getUniformLocation(pr, 'uN'), uOff = gl.getUniformLocation(pr, 'uOff');
// grain : une texture de bruit fixe, décalée à chaque image, nette au pixel près
const noise = new Uint8Array(256 * 256);
for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 256;
gl.activeTexture(gl.TEXTURE0);
gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 256, 256, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, noise);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
gl.uniform1i(gl.getUniformLocation(pr, 'uNoise'), 0);
  const data = new Float32Array(80);

  // --- Physique de la lampe -------------------------------------------------
  // La lampe est un volume ovale centré sur une ancre qui suit la souris.
  // En bas, une flaque chaude ; en haut, une petite flaque froide. Les gouttes
  // libres chauffent au contact du bas, gonflent, deviennent orangées et montent ;
  // en haut elles refroidissent, bleuissent et redescendent. Le fluide autour est
  // entraîné par l'ancre, donc quand la souris bouge, tout suit avec de l'inertie.
  const LW = 240, LH = 235;
  const A = { x: 0, y: 0, vx: 0, vy: 0 };
  const AW = 3.0, AZ = 0.9;
  const pools = [
    { ly: 165, x: 0, y: 0, vx: 0, vy: 0, w: 3.6, z: 0.9 },
  ];
  const R = [62, 54, 48, 42, 36];
  const HM = [0.8, 1.15, 0.95, 1.3, 1.05];
  // sensibilité de chaque goutte au défilement : elles ne réagissent pas toutes pareil,
  // donc la cire se cisaille, s'étire et se sépare quand on fait défiler
  const SV = [0.16, 0.34, 0.22, 0.42, 0.28];
  const F = R.map((r, i) => ({ r, hm: HM[i], x: 0, y: 0, vx: 0, vy: 0, T: 0.5 }));
  const M = { x: 0, y: 0, vx: 0, vy: 0, lx: 0, ly: 0, ok: false };
  let t = 0;
  const spring = (p, tx, ty, w, z, h) => {
    p.vx += (w * w * (tx - p.x) - 2 * z * w * p.vx) * h;
    p.vy += (w * w * (ty - p.y) - 2 * z * w * p.vy) * h;
    p.x += p.vx * h; p.y += p.vy * h;
  };
  const place = (gx, gy) => {
    A.x = gx; A.y = gy; A.vx = A.vy = 0;
    pools.forEach((p) => { p.x = gx; p.y = gy + p.ly; p.vx = p.vy = 0; });
    F.forEach((b, i) => {
      b.x = gx + Math.sin(i * 2.3) * 120; b.y = gy + 150 - i * 80;
      b.vx = b.vy = 0; b.T = 0.5 + 0.45 * Math.sin(i * 1.9);
    });
  };
  const sub = (h, ctrl) => {
    const heat = ctrl.heat || 1;
    t += h;
    spring(A, ctrl.gx, ctrl.gy, AW, AZ, h);
    pools.forEach((p, k) => spring(p, A.x + Math.sin(t * (0.21 + k * 0.07) + k) * 14, A.y + p.ly + Math.sin(t * 0.3 + k * 2) * 8, p.w, p.z, h));
    const bot = pools[0];
    for (let i = 0; i < F.length; i++) {
      const b = F[i];
      const lx = b.x - A.x, ly = b.y - A.y;
      // température
      if (Math.hypot(b.x - bot.x, b.y - bot.y) < 140 + b.r) b.T += 0.45 * h * b.hm * heat;
      if (ly > 110) b.T += 0.25 * h * b.hm * heat * Math.min(1, (ly - 110) / 90);
      if (ly < -90) b.T -= 0.4 * h * b.hm / heat * Math.min(1, (-90 - ly) / 90);
      b.T += (0.5 * heat - b.T) * 0.004 * h;
      b.T = Math.max(0.12, Math.min(1, b.T));
      // fluide entraîné par la lampe + poussée d'Archimède + dérive lente
      let ax = (A.vx - b.vx) * 1.5, ay = (A.vy - b.vy) * 1.5;
      ay -= (b.T - 0.5) * 230;
      ax += (Math.sin(t * 0.31 + i * 1.7) + 0.6 * Math.sin(t * 0.17 + i * 2.9)) * 14;
      // paroi souple de la lampe
      const e = Math.hypot(lx / LW, ly / LH);
      if (e > 0.82) {
        const nx = lx / (LW * LW), ny = ly / (LH * LH), nl = Math.hypot(nx, ny) || 1;
        const push = (e - 0.82) * 650;
        ax -= nx / nl * push; ay -= ny / nl * push;
      }
      // remous de la souris
      if (ctrl.hover) {
        const dx = b.x - M.x, dy = b.y - M.y;
        const wgt = Math.exp(-(dx * dx + dy * dy) / (2 * 120 * 120));
        ax += M.vx * wgt * 1.2; ay += M.vy * wgt * 1.2;
      }
      // défilement : la page entraîne la cire, chaque goutte avec son inertie
      if (ctrl.sv) {
        ay -= ctrl.sv * SV[i];
        ax += Math.sin(i * 2.4 + t * 0.7) * Math.abs(ctrl.sv) * 0.05;
        b.T += Math.min(Math.abs(ctrl.sv) * 0.00005, 0.08) * h * (b.T > 0.5 ? 1 : -1);
      }
      b.ax = ax; b.ay = ay;
    }
    // contacts : les gouttes se collent un peu (viscosité) sans se confondre
    const all = F.concat(pools.map((p) => ({ p, r: 105, pool: true })));
    for (let i = 0; i < F.length; i++) {
      const a = F[i];
      for (let j = i + 1; j < all.length; j++) {
        const o = all[j], ob = o.pool ? o.p : o;
        const dx = ob.x - a.x, dy = ob.y - a.y, d = Math.hypot(dx, dy) || 1;
        const sum = a.r + o.r;
        if (d < sum * 0.95) {
          const f = (sum * 0.95 - d) * 3;
          a.ax -= dx / d * f; a.ay -= dy / d * f;
          if (!o.pool) { o.ax += dx / d * f; o.ay += dy / d * f; }
        }
        if (!o.pool && d < sum * 1.25) {
          const c = (1 - d / (sum * 1.25)) * 0.8;
          const ex = (o.vx - a.vx) * c, ey = (o.vy - a.vy) * c;
          a.ax += ex; a.ay += ey; o.ax -= ex; o.ay -= ey;
        }
      }
    }
    for (let i = 0; i < F.length; i++) {
      const b = F[i];
      b.vx += b.ax * h; b.vy += b.ay * h;
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > 420) { b.vx *= 420 / sp; b.vy *= 420 / sp; }
      b.x += b.vx * h; b.y += b.vy * h;
    }
  };
  const step = (dt, ctrl) => {
    if (!M.ok) { M.lx = ctrl.mx; M.ly = ctrl.my; M.ok = true; }
    const ivx = dt > 0 ? (ctrl.mx - M.lx) / dt : 0, ivy = dt > 0 ? (ctrl.my - M.ly) / dt : 0;
    const a = Math.min(1, dt * 10);
    M.vx += ((ctrl.hover ? ivx : 0) - M.vx) * a; M.vy += ((ctrl.hover ? ivy : 0) - M.vy) * a;
    M.lx = ctrl.mx; M.ly = ctrl.my; M.x = ctrl.mx; M.y = ctrl.my;
    const n = Math.max(1, Math.ceil(dt * 120));
    for (let k = 0; k < n; k++) sub(dt / n, ctrl);
  };
  let cw = 0, ch = 0, scale = 1;
  const draw = (w, hgt, k, oy = 0) => {
    const s = Math.min(window.devicePixelRatio || 1, 1.5);
    if (w !== cw || hgt !== ch || s !== scale) {
      cw = w; ch = hgt; scale = s;
      cv.width = Math.max(1, Math.round(w * s)); cv.height = Math.max(1, Math.round(hgt * s));
      gl.viewport(0, 0, cv.width, cv.height);
    }
    let n = 0;
    const put = (x, y, r, T) => { data[n * 4] = A.x + (x - A.x) * k; data[n * 4 + 1] = A.y + (y - A.y) * k + oy; data[n * 4 + 2] = r * k; data[n * 4 + 3] = T; n++; };
    const bot = pools[0];
    const wob = Math.sin(t * 0.5) * 6;
    put(bot.x - 66 - wob, bot.y + 10 + Math.sin(t * 0.37) * 7, 70, 0.74);
    put(bot.x + Math.sin(t * 0.23) * 14, bot.y - 8 + Math.sin(t * 0.41 + 1) * 9, 78, 0.88);
    put(bot.x + 68 + wob, bot.y + 6 + Math.sin(t * 0.29 + 2) * 7, 66, 0.8);
    F.forEach((b) => {
      const re = b.r * (0.88 + 0.24 * b.T);
      put(b.x, b.y, re, b.T);
      // queue : une seconde boule traîne derrière la goutte quand elle bouge
      let tx = -b.vx * 0.32, ty = -b.vy * 0.32;
      const tl = Math.hypot(tx, ty), mx = re * 1.1;
      if (tl > mx) { tx *= mx / tl; ty *= mx / tl; }
      put(b.x + tx, b.y + ty, re * 0.78, b.T);
    });
    gl.uniform2f(uRes, cv.width, cv.height);
    gl.uniform1f(uScale, scale);
    gl.uniform4fv(uB, data);
    gl.uniform1i(uN, n);
  const g = Math.floor(t * 12);
  gl.uniform2f(uOff, (g * 97) % 256, (g * 61) % 256);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return { place, step, draw };
}
