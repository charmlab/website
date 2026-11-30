/* Research & Teaching coin, rendered in real 3D (three.js, bundled into coin3d.js).
   A metal cylinder with a reeded rim and embossed faces, lit by a small studio environment.
   Hover pauses it where it is (with a glint of light passing over it); click opens the side
   facing you. Source: libs/custom/coin3d.src.js -> build with esbuild (see the header of coin3d.js). */
import {
  WebGLRenderer, Scene, PerspectiveCamera, CylinderGeometry, Mesh, MeshStandardMaterial,
  CanvasTexture, DirectionalLight, PointLight, HemisphereLight, PMREMGenerator, EquirectangularReflectionMapping,
  SRGBColorSpace, ACESFilmicToneMapping, RepeatWrapping, Group, MathUtils
} from 'three';

const ICONS = {
  research: ['M9.5 3h5M10.5 3v6L5.6 17.4A2.4 2.4 0 0 0 7.7 21h8.6a2.4 2.4 0 0 0 2.1-3.6L13.5 9V3', 'M7.4 15.5h9.2'],
  teaching: ['M2.5 9.2 12 5l9.5 4.2L12 13.4z', 'M6.5 11.2v4c0 1.5 2.5 2.8 5.5 2.8s5.5-1.3 5.5-2.8v-4M21.5 9.2v4.6']
};

// Each face is drawn once as a height field (relief = white), then turned into three textures:
// colour (gold), a normal map with real bevels (crisp at any size, unlike a bump map), and a
// roughness map that makes the relief frosted and the field mirror-bright, like a proof coin.
function faceCanvases(side, font) {
  const N = 1024, c = N / 2;
  const hc = document.createElement('canvas'); hc.width = hc.height = N;
  const h = hc.getContext('2d');
  h.fillStyle = '#000'; h.fillRect(0, 0, N, N);
  const ring = (r, w, style) => { h.beginPath(); h.arc(c, c, r, 0, Math.PI * 2); h.lineWidth = w; h.strokeStyle = style; h.stroke(); };
  ring(c - 24, 48, '#fff');                       // raised outer lip
  ring(c - 92, 5, '#9a9a9a');                     // fine raised inner ring
  for (let i = 0; i < 96; i++) {                  // a row of beads inside the lip
    const a = (i / 96) * Math.PI * 2;
    h.beginPath(); h.arc(c + Math.cos(a) * (c - 66), c + Math.sin(a) * (c - 66), 6.5, 0, Math.PI * 2); h.fillStyle = '#d8d8d8'; h.fill();
  }
  h.save(); h.translate(c - 104, c - 250); h.scale(8.7, 8.7);
  h.lineCap = 'round'; h.lineJoin = 'round'; h.lineWidth = 1.6; h.strokeStyle = '#fff';
  ICONS[side].forEach(d => h.stroke(new Path2D(d)));
  h.restore();
  h.fillStyle = '#fff'; h.font = '700 104px ' + font; h.textAlign = 'center'; h.textBaseline = 'middle';
  if ('letterSpacing' in h) h.letterSpacing = '12px';
  h.fillText(side.toUpperCase(), c + 6, c + 118);

  const ec = document.createElement('canvas'); ec.width = ec.height = N;
  const eg = ec.getContext('2d');
  eg.fillStyle = '#000'; eg.fillRect(0, 0, N, N);
  eg.save(); eg.translate(c - 104, c - 250); eg.scale(8.7, 8.7);
  eg.lineCap = 'round'; eg.lineJoin = 'round'; eg.lineWidth = 1.6; eg.strokeStyle = '#fff';
  ICONS[side].forEach(d => eg.stroke(new Path2D(d)));
  eg.restore();
  eg.fillStyle = '#fff'; eg.font = h.font; eg.textAlign = 'center'; eg.textBaseline = 'middle';
  if ('letterSpacing' in eg) eg.letterSpacing = '12px';
  eg.fillText(side.toUpperCase(), c + 6, c + 118);
  const ed = eg.getImageData(0, 0, N, N).data, enamel = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) enamel[i] = ed[i * 4] / 255;
  const src = h.getImageData(0, 0, N, N).data;
  let H = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) H[i] = src[i * 4] / 255;
  const mask = H.slice();                          // sharp relief mask, for the roughness and colour maps
  H = blur(blur(H, N, 4), N, 3);                   // soften edges into bevels
  const AO = blur(blur(mask, N, 10), N, 8);        // soft contact shadow around the relief

  const nc = document.createElement('canvas'), rc = document.createElement('canvas'), cc = document.createElement('canvas');
  nc.width = nc.height = rc.width = rc.height = cc.width = cc.height = N;
  const nI = nc.getContext('2d').createImageData(N, N), rI = rc.getContext('2d').createImageData(N, N), cI = cc.getContext('2d').createImageData(N, N);
  const S = 4.5;                                   // relief strength (gentle: the crisp detail lives in the colour)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, o = i * 4;
    const l = H[i - (x > 0 ? 1 : 0)], r = H[i + (x < N - 1 ? 1 : 0)], u = H[i - (y > 0 ? N : 0)], d = H[i + (y < N - 1 ? N : 0)];
    let nx = (l - r) * S, ny = (d - u) * S, nz = 1; const k = 1 / Math.hypot(nx, ny, nz);
    nI.data[o] = (nx * k * 0.5 + 0.5) * 255; nI.data[o + 1] = (ny * k * 0.5 + 0.5) * 255; nI.data[o + 2] = (nz * k * 0.5 + 0.5) * 255; nI.data[o + 3] = 255;
    const m = mask[i];
    // lettering, icon and inner ring are filled with dark enamel (non-metal); everything else is satin gold
    const e = enamel[i];
    const rough = 0.46 + 0.16 * m - 0.12 * e;
    rI.data[o] = 255; rI.data[o + 1] = rough * 255; rI.data[o + 2] = (0.78 * (1 - e)) * 255; rI.data[o + 3] = 255;   // g = roughness, b = metalness
    const lit = Math.max(-1, Math.min(1, ((l - r) * 0.7 + (u - d) * 0.7) * 6));
    const ao = Math.max(0, AO[i] - m) * 0.9;
    const t = 1 + 0.32 * lit - 0.4 * ao + 0.04 * m;
    const gr = Math.min(255, 228 * t), gg = Math.min(255, 182 * t), gb = Math.min(255, 92 * t);
    cI.data[o] = gr + (30 - gr) * e; cI.data[o + 1] = gg + (25 - gg) * e; cI.data[o + 2] = gb + (20 - gb) * e; cI.data[o + 3] = 255;
  }
  nc.getContext('2d').putImageData(nI, 0, 0); rc.getContext('2d').putImageData(rI, 0, 0); cc.getContext('2d').putImageData(cI, 0, 0);
  return [cc, nc, rc];
}

function blur(a, N, r) {                            // separable box blur
  const t = new Float32Array(N * N), o = new Float32Array(N * N), w = 2 * r + 1;
  for (let y = 0; y < N; y++) { let s = 0; const row = y * N;
    for (let x = -r; x <= r; x++) s += a[row + Math.min(N - 1, Math.max(0, x))];
    for (let x = 0; x < N; x++) { t[row + x] = s / w; s += a[row + Math.min(N - 1, x + r + 1)] - a[row + Math.max(0, x - r)]; } }
  for (let x = 0; x < N; x++) { let s = 0;
    for (let y = -r; y <= r; y++) s += t[Math.min(N - 1, Math.max(0, y)) * N + x];
    for (let y = 0; y < N; y++) { o[y * N + x] = s / w; s += t[Math.min(N - 1, y + r + 1) * N + x] - t[Math.max(0, y - r) * N + x]; } }
  return o;
}

function rimCanvas() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 8;
  const g = cv.getContext('2d');
  for (let x = 0; x < 512; x += 4) { g.fillStyle = '#ffffff'; g.fillRect(x, 0, 2, 8); g.fillStyle = '#404040'; g.fillRect(x + 2, 0, 2, 8); }
  return cv;
}

function studio() {   // a small photo studio for the metal to reflect: dark room, big soft boxes, warm floor bounce
  const W = 1024, Hh = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = Hh;
  const g = cv.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, Hh);
  sky.addColorStop(0, '#d9d4ca'); sky.addColorStop(0.42, '#8f887c'); sky.addColorStop(0.5, '#6a6458'); sky.addColorStop(0.62, '#a88c5c'); sky.addColorStop(1, '#5e4d34');
  g.fillStyle = sky; g.fillRect(0, 0, W, Hh);
  const box = (x, y, w, h, a) => { const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, `rgba(255,250,240,0)`); gr.addColorStop(0.2, `rgba(255,250,240,${a})`); gr.addColorStop(0.8, `rgba(255,250,240,${a})`); gr.addColorStop(1, `rgba(255,250,240,0)`); g.fillStyle = gr; g.fillRect(x, y, w, h); };
  box(120, 70, 190, 240, 1); box(650, 50, 120, 300, 0.85); box(400, 10, 260, 60, 0.7); box(880, 120, 90, 160, 0.5);
  return cv;
}

export function initCoin(coin) {
  const stage = coin.querySelector('.rt-stage');
  const shadow = coin.querySelector('.rt-shadow');
  const links = { research: coin.querySelector('[data-side="research"]'), teaching: coin.querySelector('[data-side="teaching"]') };
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer;
  try { renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); }
  catch (e) { coin.classList.add('rt-no3d'); return; }
  renderer.setPixelRatio(Math.min((window.devicePixelRatio || 1) * 1.5, 3));   // supersampled: crisp edges and lettering
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  stage.appendChild(canvas);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const envTex = new CanvasTexture(studio()); envTex.mapping = EquirectangularReflectionMapping; envTex.colorSpace = SRGBColorSpace;
  scene.environment = pmrem.fromEquirectangular(envTex).texture;

  const camera = new PerspectiveCamera(24.5, 1, 0.1, 20);   // the coin fills ~91% of the square, so it lines up with the text
  camera.position.set(0, 0, 5.2);

  const font = getComputedStyle(document.body).fontFamily || 'Raleway, sans-serif';
  const mats = ['research', 'teaching'].map(side => {
    const [col, nrm, rgh] = faceCanvases(side, font);
    const tex = (cv, srgb) => { const t = new CanvasTexture(cv); if (srgb) t.colorSpace = SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; return t; };
    const orm = tex(rgh);
    return new MeshStandardMaterial({ map: tex(col, true), normalMap: tex(nrm), roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, envMapIntensity: 1.1 });
  });
  const rimTex = new CanvasTexture(rimCanvas()); rimTex.wrapS = rimTex.wrapT = RepeatWrapping; rimTex.repeat.set(1.4, 1);
  const rimMat = new MeshStandardMaterial({ color: 0xe0b55c, metalness: 0.9, roughness: 0.42, bumpMap: rimTex, bumpScale: 1.6, envMapIntensity: 1.2 });

  const geo = new CylinderGeometry(1, 1, 0.15, 128, 1);
  geo.rotateX(Math.PI / 2);                       // caps face the camera
  const mesh = new Mesh(geo, [rimMat, mats[0], mats[1]]);
  // orient the face artwork: top cap = research (upright), bottom cap = teaching (upright once turned round)

  const tilt = new Group(); tilt.add(mesh); tilt.rotation.x = -0.14;   // a slight forward tilt shows the rim's depth
  scene.add(tilt);

  scene.add(new HemisphereLight(0xfff4dc, 0x6b5530, 1.1));   // keeps the gold warm when a face turns away from the key light
  const key = new DirectionalLight(0xfff3dc, 2.0); key.position.set(-3, 3, 4); scene.add(key);
  const glint = new PointLight(0xffffff, 0, 6, 1.5); glint.position.set(-2.5, 0.6, 2.2); scene.add(glint);

  function resize() {
    const s = stage.clientWidth; renderer.setSize(s, s, false); canvas.style.width = canvas.style.height = s + 'px';
  }
  resize();
  if ('ResizeObserver' in window) new ResizeObserver(() => { resize(); if (!running) draw(); }).observe(stage); else window.addEventListener('resize', resize);

  const SPEED = MathUtils.degToRad(36);   // a full turn every 10 s
  let angle = 0, paused = false, hover = false, target = null, last = performance.now(), hoverT = 0, running = true;

  function sideFacing() { return Math.cos(angle) >= 0 ? 'research' : 'teaching'; }
  function nearest(side) { const base = side === 'research' ? 0 : Math.PI; return base + 2 * Math.PI * Math.round((angle - base) / (2 * Math.PI)); }

  function draw() {
    mesh.rotation.y = angle;
    const c = Math.abs(Math.cos(angle));
    shadow.style.transform = 'scaleX(' + Math.max(c, 0.14).toFixed(3) + ')';
    shadow.style.opacity = (0.5 + 0.5 * c).toFixed(3);
    renderer.render(scene, camera);
  }
  function tick(now) {
    if (!running) return;
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    if (target !== null) {
      angle += (target - angle) * Math.min(1, dt * 7);
      if (Math.abs(target - angle) < 0.002) angle = target;
    } else if (!paused) angle += SPEED * dt;
    if (hover) {            // the "blink": a point of light sweeps across the coin
      hoverT += dt;
      const p = (hoverT % 1.8) / 1.8;
      glint.position.x = -2.5 + 5 * p; glint.intensity = Math.sin(Math.PI * Math.min(p / 0.6, 1)) * 14;
    } else glint.intensity = 0;
    draw();
    requestAnimationFrame(tick);
  }

  function track(side) {
    try { if (typeof window.gtag === 'function') window.gtag('event', 'click_coin', { side, transport_type: 'beacon' }); } catch (e) {}
  }
  function burst(href) {
    const r = stage.getBoundingClientRect(), d = r.width * 0.78;
    const x = r.left + (r.width - d) / 2, y = r.top + (r.height - d) / 2;
    const el = document.createElement('div'); el.className = 'rt-burst';
    el.style.cssText = `left:${x}px;top:${y}px;width:${d}px;height:${d}px`;
    document.body.appendChild(el);
    const dx = innerWidth / 2 - (x + d / 2), dy = innerHeight / 2 - (y + d / 2);
    const scale = 2.1 * Math.hypot(innerWidth, innerHeight) / d;
    const a = el.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 0 },
      { transform: 'translate(0,0) scale(1)', opacity: 1, offset: 0.1 },
      { transform: `translate(${dx}px,${dy}px) scale(${scale})`, opacity: 1 }
    ], { duration: 620, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' });
    a.onfinish = () => { location.href = href; };
  }
  function go(side, newTab) {
    const href = links[side].getAttribute('href');
    track(side);
    if (newTab) { window.open(href, '_blank', 'noopener'); return; }
    if (reduce) { location.href = href; return; }
    target = nearest(side); paused = true;
    setTimeout(() => burst(href), Math.min(380, Math.abs(target - angle) * 330));
  }

  stage.addEventListener('click', e => { e.preventDefault(); go(sideFacing(), e.metaKey || e.ctrlKey || e.shiftKey); });
  stage.addEventListener('auxclick', e => { if (e.button === 1) { e.preventDefault(); go(sideFacing(), true); } });
  stage.addEventListener('mouseenter', () => { hover = true; paused = true; hoverT = 0; });
  stage.addEventListener('mouseleave', () => { hover = false; if (!coin.contains(document.activeElement)) { paused = false; target = null; } });
  Object.keys(links).forEach(side => {
    links[side].addEventListener('focus', () => { paused = true; target = nearest(side); });
    links[side].addEventListener('blur', () => { setTimeout(() => { if (!coin.contains(document.activeElement) && !hover) { paused = false; target = null; } }, 0); });
    links[side].addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go(side, false); });
  });
  addEventListener('pageshow', () => { document.querySelectorAll('.rt-burst').forEach(n => n.remove()); target = null; paused = false; });

  // only spend frames while the coin is on screen
  new IntersectionObserver(es => {
    const vis = es[0].isIntersecting;
    if (vis && !running && !reduce) { running = true; last = performance.now(); requestAnimationFrame(tick); }
    if (!vis) running = false;
  }).observe(coin);

  coin.classList.add('rt-ready');
  if (reduce) { running = false; draw(); } else requestAnimationFrame(tick);
}
