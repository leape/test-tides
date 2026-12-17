// Animation concept for the Tides start screen: an abstract, organic wave that mirrors
// the day's mood through colour and motion. SVG only, no libraries.

const SVG_NS = 'http://www.w3.org/2000/svg';
const TAU = Math.PI * 2;
const SPRING = 'linear(0, .13 8%, .38 20%, .7 37%, .91 53%, 1.035 72%, 1.025 83%, 1 100%)';

// ---------- Palettes (no red tones by design) ----------
const PALETTES = {
  neutral: { label: 'neutral', layer: '#8cc2c6', stops: ['#e3f2f2', '#9fcdd0', '#5e9a9f'] },
  calm:    { label: 'ausgeglichen', layer: '#9fd1b8', stops: ['#e8f6ee', '#a8d8bf', '#5f9e80'] },
  bright:  { label: 'voller Energie', layer: '#f2c08a', stops: ['#fff0dc', '#f5c48c', '#d98f4e'] },
  tired:   { label: 'eher müde', layer: '#a9b3d6', stops: ['#eceffa', '#b4bde0', '#7480b0'] },
  low:     { label: 'eher gedrückt', layer: '#a7b6c2', stops: ['#eef2f5', '#b3c1cc', '#73879a'] },
};

// ---------- Tunable base values (sliders) ----------
const DEFAULTS = {
  speedBase: 0.9,      // motion speed at low energy
  speedRange: 1.6,     // added speed at full energy
  ampBase: 0.06,       // wave amplitude at low energy
  ampRange: 0.12,      // added amplitude at full energy
  unrestScale: 1,      // how strongly stress roughens the edge
  dimScale: 1,         // how strongly pain/low mood mutes colours
  layers: 3,           // halo layers around the core
  spread: 0.16,        // radius step between layers
  points: 64,          // points per outline
  lean: 0.12,          // bulge towards a tapped bubble
  absorb: 0.22,        // kick when a tag is absorbed
  transitionMs: 1200,  // mood transition time
};
const SLIDERS = [
  ['speedBase', 'Grundtempo', 0, 3, 0.05],
  ['speedRange', 'Tempo durch Energie', 0, 4, 0.05],
  ['ampBase', 'Grundausschlag', 0, 0.2, 0.005],
  ['ampRange', 'Ausschlag durch Energie', 0, 0.25, 0.005],
  ['unrestScale', 'Unruhe (Stress)', 0, 2, 0.05],
  ['dimScale', 'Dämpfung (Schmerz)', 0, 2, 0.05],
  ['layers', 'Schichten', 1, 5, 1],
  ['spread', 'Schichtabstand', 0.05, 0.3, 0.01],
  ['points', 'Punkte je Kontur', 24, 120, 4],
  ['lean', 'Wölben zur Bubble', 0, 0.3, 0.01],
  ['absorb', 'Impuls beim Aufnehmen', 0, 0.5, 0.01],
  ['transitionMs', 'Übergang (ms)', 200, 4000, 100],
];

// ---------- Modules and their effect on the day state ----------
// Effects: palette (optional), energy/unrest/dim deltas.
const MODULES = [
  { id: 'sleep', label: 'Schlaf', color: '#a9b3d6', question: 'Wie hast du geschlafen?', angle: -130, options: [
    ['gut', { palette: 'calm', energy: 0.15 }], ['okay', {}], ['schlecht', { palette: 'tired', energy: -0.3 }],
    ['früh wach', { palette: 'tired', energy: -0.15 }], ['Nickerchen', { energy: 0.05 }] ] },
  { id: 'mood', label: 'Stimmung', color: '#9fd1b8', question: 'Wie ist deine Stimmung?', angle: -50, options: [
    ['gut', { palette: 'calm', energy: 0.1 }], ['ausgeglichen', { palette: 'calm' }], ['gedrückt', { palette: 'low', energy: -0.2, dim: 0.1 }],
    ['gereizt', { unrest: 0.3 }], ['angespannt', { unrest: 0.35, energy: -0.05 }] ] },
  { id: 'energy', label: 'Energie', color: '#f2c08a', question: 'Wie viel Energie hast du?', angle: 10, options: [
    ['voller Energie', { palette: 'bright', energy: 0.4 }], ['normal', {}], ['müde', { palette: 'tired', energy: -0.25 }],
    ['erschöpft', { palette: 'tired', energy: -0.4, dim: 0.05 }] ] },
  { id: 'pain', label: 'Schmerzen', color: '#d8b9a8', question: 'Was tut weh?', angle: 170, options: [
    ['Kopf', { dim: 0.15 }], ['Nacken', { dim: 0.1, unrest: 0.05 }], ['Rücken', { dim: 0.12 }], ['Bauch', { dim: 0.12 }] ] },
  { id: 'digest', label: 'Verdauung', name: 'Verdauung & Ernährung', color: '#e3cf9a', question: 'Wie geht\'s deinem Bauch?', angle: 130, options: [
    ['gut', { palette: 'calm' }], ['Blähungen', { dim: 0.08 }], ['Übelkeit', { dim: 0.12 }], ['Verstopfung', { dim: 0.06 }], ['Durchfall', { dim: 0.1 }] ] },
  { id: 'move', label: 'Bewegung', color: '#b9d39a', question: 'Hast du dich bewegt?', angle: 50, options: [
    ['Spaziergang', { palette: 'calm', energy: 0.15 }], ['Sport', { palette: 'bright', energy: 0.3 }], ['Ruhetag', { energy: -0.05 }] ] },
];

const PRESETS = [
  ['Neutral', { palette: 'neutral', energy: 0.45, unrest: 0.05, dim: 0 }],
  ['Ausgeglichen', { palette: 'calm', energy: 0.5, unrest: 0.05, dim: 0 }],
  ['Voller Energie', { palette: 'bright', energy: 0.9, unrest: 0.1, dim: 0 }],
  ['Müde', { palette: 'tired', energy: 0.15, unrest: 0.05, dim: 0.05 }],
  ['Gestresst', { palette: 'neutral', energy: 0.6, unrest: 0.55, dim: 0 }],
  ['Schmerzen', { palette: 'neutral', energy: 0.35, unrest: 0.15, dim: 0.35 }],
  ['Gedrückt', { palette: 'low', energy: 0.2, unrest: 0.05, dim: 0.2 }],
];

// ---------- DOM ----------
const $ = (id) => document.getElementById(id);
const svg = $('wave');
const layersG = $('layers');
const ringsG = $('rings');
const corePath = $('corePath');
const stops = [$('stop0'), $('stop1'), $('stop2')];
const stage = $('stage');
const bubblesEl = $('bubbles');
const fan = $('fan');
const speech = $('speech');
const motionSelect = $('motion');
const mediaReduce = window.matchMedia('(prefers-reduced-motion: reduce)');

const R = 80; // core radius in SVG units
let base = { ...DEFAULTS };
let customPalettes = structuredClone(PALETTES);

// Day state: target (from entries/presets) and current (interpolated)
let target = { ...PRESETS[0][1] };
const current = { energy: target.energy, unrest: target.unrest, dim: target.dim, colors: paletteRgb(target.palette) };
const entries = [];

// Spring for absorb/ripple impulses, and lean towards a bubble
const impulse = { x: 0, v: 0 };
const leanState = { angle: 0, strength: 0, target: 0 };

// ---------- Colour helpers ----------
function hexToRgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgbToHex([r, g, b]) { return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`; }
function paletteRgb(name) { const p = customPalettes[name]; return [p.layer, ...p.stops].map(hexToRgb); }
function mix(a, b, k) { return a.map((v, i) => v + (b[i] - v) * k); }
function muted(rgb, amount) { const grey = (rgb[0] + rgb[1] + rgb[2]) / 3; return mix(rgb, [grey, grey, grey * 1.02], amount); }

// ---------- Shape ----------
function radiusAt(theta, layer, t, amp, unrest) {
  const ph = layer * 1.7;
  const wave = 0.55 * Math.sin(3 * theta + 0.9 * t + ph)
    + 0.3 * Math.sin(5 * theta - 1.3 * t + 2 * ph)
    + 0.15 * Math.sin(2 * theta + 0.5 * t + ph);
  const rough = 0.6 * Math.sin(9 * theta + 3.1 * t + ph) + 0.4 * Math.sin(13 * theta - 2.3 * t);
  const layerAmp = amp * (1 + layer * 0.35);
  let r = 1 + layerAmp * wave + unrest * 0.06 * rough;
  if (leanState.strength > 0.001) {
    const c = Math.max(0, Math.cos(theta - leanState.angle));
    r += leanState.strength * c * c * c;
  }
  r += impulse.x * (0.6 + 0.4 * Math.sin(6 * theta + 6 * t));
  return r;
}

function pathFor(layer, scale, t, amp, unrest, n) {
  const pts = [];
  for (let i = 0; i < n; i += 1) {
    const th = (i / n) * TAU;
    const rr = R * scale * radiusAt(th, layer, t, amp, unrest);
    pts.push([rr * Math.cos(th), rr * Math.sin(th)]);
  }
  // Closed Catmull-Rom → cubic Bézier
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i += 1) {
    const p0 = pts[(i - 1 + n) % n]; const p1 = pts[i]; const p2 = pts[(i + 1) % n]; const p3 = pts[(i + 2) % n];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6; const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6; const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += `C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return `${d}Z`;
}

let layerEls = [];
function buildLayers() {
  layersG.replaceChildren();
  layerEls = [];
  for (let i = base.layers; i >= 1; i -= 1) {
    const p = document.createElementNS(SVG_NS, 'path');
    p.dataset.layer = String(i);
    layersG.append(p);
    layerEls.push(p);
  }
}

// ---------- Loop ----------
let time = 0;
let last = performance.now();
let raf = 0;
let frames = 0;
let fpsAt = last;

// Motion levels: 'full' (everything), 'reduced' (slow, gentle, no jumps or flights), 'off' (static, colour only).
// 'system' maps prefers-reduced-motion to 'reduced', not to 'off': calm motion stays, abrupt motion goes.
function motionLevel() {
  const v = motionSelect.value;
  if (v !== 'system') return v;
  return mediaReduce.matches ? 'reduced' : 'full';
}
function reduced() { return motionLevel() !== 'full'; }
const MOTION_FACTOR = { full: { speed: 1, amp: 1, unrest: 1 }, reduced: { speed: 0.35, amp: 0.55, unrest: 0.4 }, off: { speed: 0, amp: 0.4, unrest: 0 } };

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const level = motionLevel();
  const still = level !== 'full';
  const f = MOTION_FACTOR[level];

  // Interpolate day state
  const k = 1 - Math.exp(-dt / (base.transitionMs / 4000));
  current.energy += (target.energy - current.energy) * k;
  current.unrest += (target.unrest - current.unrest) * k;
  current.dim += (target.dim - current.dim) * k;
  const goal = paletteRgb(target.palette);
  current.colors = current.colors.map((c, i) => mix(c, goal[i], k));

  // Motion
  const speed = base.speedBase + base.speedRange * current.energy;
  time += dt * speed * f.speed;
  const amp = (base.ampBase + base.ampRange * current.energy) * f.amp;
  const unrest = Math.min(0.6, current.unrest * base.unrestScale) * f.unrest;
  const dim = Math.min(0.4, current.dim * base.dimScale);

  // Springs
  if (level === 'reduced') {
    // No springy kicks, but a slow, half-strength lean towards the tapped bubble
    impulse.x = 0; impulse.v = 0;
    leanState.strength += (leanState.target * 0.5 - leanState.strength) * (1 - Math.exp(-dt / 0.6));
  } else if (still) { impulse.x = 0; impulse.v = 0; leanState.strength = 0; } else {
    const a = -120 * impulse.x - 9 * impulse.v;
    impulse.v += a * dt; impulse.x += impulse.v * dt;
    leanState.strength += (leanState.target - leanState.strength) * (1 - Math.exp(-dt / 0.12));
  }

  // Paint
  const [layerRgb, s0, s1, s2] = current.colors.map((c) => muted(c, dim));
  const layerHex = rgbToHex(layerRgb);
  layerEls.forEach((el) => {
    const i = Number(el.dataset.layer);
    el.setAttribute('d', pathFor(i, 1 + i * base.spread, time, amp, unrest, base.points));
    el.setAttribute('fill', layerHex);
    el.setAttribute('opacity', String(Math.max(0.08, 0.5 - i * 0.13)));
  });
  corePath.setAttribute('d', pathFor(0, 0.82, time, amp * 0.8, unrest * 0.7, base.points));
  stops[0].setAttribute('stop-color', rgbToHex(s0));
  stops[1].setAttribute('stop-color', rgbToHex(s1));
  stops[2].setAttribute('stop-color', rgbToHex(s2));

  frames += 1;
  if (now - fpsAt > 1000) {
    $('fps').textContent = `${Math.round((frames * 1000) / (now - fpsAt))} fps · Bewegung: ${level === 'full' ? 'voll' : level === 'reduced' ? 'reduziert' : 'aus'}`;
    frames = 0; fpsAt = now;
  }
  raf = requestAnimationFrame(frame);
}

function start() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
function stop() { cancelAnimationFrame(raf); raf = 0; }
document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));

// ---------- Day state ----------
function describe() {
  const p = customPalettes[target.palette].label;
  const tempo = target.energy > 0.65 ? 'lebhaft' : target.energy < 0.3 ? 'ruhig' : 'gelassen';
  const extra = [target.unrest > 0.35 ? 'angespannt' : '', target.dim > 0.15 ? 'gedämpft' : ''].filter(Boolean).join(', ');
  svg.setAttribute('aria-label', `Heute: ${p}, ${tempo}${extra ? `, ${extra}` : ''}`);
}

function setTarget(next) { target = { ...target, ...next }; describe(); }

function recompute() {
  if (!entries.length) { setTarget(PRESETS[0][1]); return; }
  let energy = 0.45; let unrest = 0.05; let dim = 0; let palette = 'neutral';
  entries.forEach((effect, i) => {
    const w = (i + 1) / entries.length; // newer entries weigh more
    energy += (effect.energy || 0) * w;
    unrest += (effect.unrest || 0) * w;
    dim += (effect.dim || 0) * w;
    if (effect.palette) palette = effect.palette;
  });
  setTarget({ palette, energy: clamp(energy, 0, 1), unrest: clamp(unrest, 0, 0.6), dim: clamp(dim, 0, 0.4) });
}
function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

// ---------- Reactions ----------
function ripple(color) {
  const level = motionLevel();
  if (level === 'off') return;
  const c = document.createElementNS(SVG_NS, 'circle');
  c.setAttribute('r', String(R * 0.9));
  c.setAttribute('fill', 'none');
  c.setAttribute('stroke', color);
  c.setAttribute('stroke-width', '3');
  c.style.transformBox = 'fill-box';
  c.style.transformOrigin = 'center';
  ringsG.append(c);
  const frames = level === 'reduced'
    ? [{ transform: 'scale(1)', opacity: 0 }, { transform: 'scale(1.05)', opacity: 0.35, offset: 0.4 }, { transform: 'scale(1.1)', opacity: 0 }]
    : [{ transform: 'scale(1)', opacity: 0.6 }, { transform: 'scale(1.9)', opacity: 0 }];
  c.animate(frames, { duration: level === 'reduced' ? 1400 : 900, easing: 'cubic-bezier(.42,0,.58,1)' })
    .finished.then(() => c.remove());
}

function kick(strength) { if (!reduced()) impulse.v += strength * 6; }

svg.addEventListener('click', () => { kick(base.absorb * 0.5); ripple(rgbToHex(current.colors[0])); });

// ---------- Speech bubble ----------
let speechTimer = 0;
function say(text, revertAfter) {
  clearTimeout(speechTimer);
  speech.classList.add('swap');
  setTimeout(() => { speech.textContent = text; speech.classList.remove('swap'); }, reduced() ? 0 : 160);
  if (revertAfter) speechTimer = setTimeout(() => say(openModule ? openModule.question : greeting()), revertAfter);
}
function greeting() {
  const h = new Date().getHours();
  return h < 11 ? 'Guten Morgen! Wie geht\'s dir?' : h < 18 ? 'Hey! Wie geht\'s dir heute?' : 'Guten Abend! Wie war dein Tag?';
}

// ---------- Bubbles and fan ----------
let openModule = null;
const bubbleEls = new Map();

function polar(angleDeg, radiusPct) {
  const a = (angleDeg * Math.PI) / 180;
  return [50 + radiusPct * Math.cos(a), 50 + radiusPct * Math.sin(a)];
}

// Deterministic small offset per module so the ring looks organic but stays tidy
function jitter(id, range) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return (((h >>> 0) % 1000) / 1000 - 0.5) * 2 * range;
}

function buildBubbles() {
  const n = MODULES.length;
  const step = 360 / n;
  MODULES.forEach((m, i) => {
    // Evenly spaced around the wave, starting at the top, with a small per-module offset
    m.angle = -90 + i * step + jitter(m.id, step * 0.1);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = motionLevel() === 'full' ? 'bubble pulse' : 'bubble';
    b.textContent = m.label;
    if (m.name) b.setAttribute('aria-label', m.name);
    b.style.setProperty('--dot', m.color);
    // Irregular pulse per pill: own duration, delay and size, stable across reloads
    b.style.setProperty('--pulse-dur', `${(2.8 + jitter(`${m.id}d`, 0.7)).toFixed(2)}s`);
    b.style.setProperty('--pulse-delay', `${(0.8 + jitter(`${m.id}t`, 0.8)).toFixed(2)}s`);
    b.style.setProperty('--pulse-scale', (1.065 + jitter(`${m.id}s`, 0.025)).toFixed(3));
    b.setAttribute('aria-expanded', 'false');
    const a = (m.angle * Math.PI) / 180;
    const x = 50 + (34 + jitter(`${m.id}x`, 2)) * Math.cos(a);
    const y = 50 + (42 + jitter(`${m.id}y`, 2.5)) * Math.sin(a);
    b.style.left = `${x}%`; b.style.top = `${y}%`;
    b.addEventListener('click', (e) => { e.stopPropagation(); toggleModule(m); });
    bubblesEl.append(b);
    bubbleEls.set(m.id, b);
  });
}

function toggleModule(m) {
  if (openModule && openModule.id === m.id) { closeModule(); return; }
  openModule = m;
  bubbleEls.forEach((el, id) => {
    el.classList.remove('pulse');
    el.classList.toggle('active', id === m.id);
    el.classList.toggle('dimmed', id !== m.id);
    el.setAttribute('aria-expanded', String(id === m.id));
  });
  leanState.angle = (m.angle * Math.PI) / 180;
  leanState.target = base.lean;
  say(m.question);
  showFan(m);
}

function closeModule(keepText = false) {
  openModule = null;
  bubbleEls.forEach((el) => { el.classList.remove('active', 'dimmed'); el.setAttribute('aria-expanded', 'false'); });
  leanState.target = 0;
  fan.hidden = true;
  fan.replaceChildren();
  showScrim(false);
  if (!keepText) say(greeting());
}

// Option list: aligned, wrapping chips below the stage over a dimmed background
function showFan(m) {
  fan.replaceChildren();
  fan.hidden = false;
  showScrim(true);
  m.options.forEach(([label, effect], i) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.textContent = label;
    wireChip(chip, m, label, effect);
    fan.append(chip);
    const delay = reduced() ? 0 : 30 * i;
    setTimeout(() => chip.classList.add('in'), delay);
  });
  fan.querySelector('.chip')?.focus({ preventScroll: true });
}

const scrim = $('scrim');
function showScrim(on) {
  document.body.classList.toggle('focus', on);
  if (on) {
    scrim.hidden = false;
    requestAnimationFrame(() => scrim.classList.add('in'));
  } else {
    scrim.classList.remove('in');
    setTimeout(() => { if (!scrim.classList.contains('in')) scrim.hidden = true; }, reduced() ? 0 : 280);
  }
}
scrim.addEventListener('click', () => closeModule());

function wireChip(chip, m, label, effect) {
  let startX = 0; let startY = 0; let dragging = false;
  chip.addEventListener('pointerdown', (e) => {
    startX = e.clientX; startY = e.clientY; dragging = false;
    chip.setPointerCapture(e.pointerId);
  });
  chip.addEventListener('pointermove', (e) => {
    if (!chip.hasPointerCapture(e.pointerId)) return;
    const dx = e.clientX - startX; const dy = e.clientY - startY;
    if (!dragging && Math.hypot(dx, dy) > 8) { dragging = true; chip.classList.add('dragging'); }
    if (dragging) chip.style.translate = `${dx}px ${dy}px`;
  });
  chip.addEventListener('pointerup', (e) => {
    if (!dragging) return;
    e.preventDefault();
    chip.classList.remove('dragging');
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2; const cy = rect.top + rect.height / 2;
    if (Math.hypot(e.clientX - cx, e.clientY - cy) < rect.width * 0.4) {
      chip.style.translate = '';
      absorb(chip, m, label, effect, true);
    } else {
      chip.animate([{ translate: chip.style.translate }, { translate: '0px 0px' }], { duration: 280, easing: SPRING });
      chip.style.translate = '';
    }
    dragging = false;
    chip.dataset.dragged = '1';
  });
  chip.addEventListener('click', (e) => {
    e.stopPropagation();
    if (chip.dataset.dragged) { delete chip.dataset.dragged; return; }
    absorb(chip, m, label, effect, false);
  });
}

function absorb(chip, m, label, effect, fromDrag) {
  const done = () => {
    entries.push(effect);
    recompute();
    kick(base.absorb);
    ripple(m.color);
    addDot(m.color);
    say('Festgehalten.', 1400);
    bubbleEls.get(m.id).classList.remove('pulse');
    // Close the list after a choice so the wave reaction is visible
    if (openModule && openModule.id === m.id) setTimeout(() => closeModule(true), reduced() ? 0 : 450);
  };
  if (reduced() || fromDrag) { chip.remove(); done(); return; }
  const from = chip.getBoundingClientRect();
  const to = svg.getBoundingClientRect();
  const flyer = chip.cloneNode(true);
  flyer.className = 'chip in flyer';
  flyer.style.left = `${from.left + from.width / 2}px`;
  flyer.style.top = `${from.top + from.height / 2}px`;
  document.body.append(flyer);
  chip.style.visibility = 'hidden';
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  flyer.animate([
    { translate: '0 0', scale: 1, opacity: 1 },
    { translate: `${dx * 0.55}px ${dy * 0.55 - 30}px`, scale: 0.9, opacity: 1, offset: 0.6 },
    { translate: `${dx}px ${dy}px`, scale: 0.3, opacity: 0 },
  ], { duration: 520, easing: 'cubic-bezier(.42,0,.58,1)' }).finished.then(() => { flyer.remove(); chip.remove(); done(); });
}

function addDot(color) {
  const i = document.createElement('i');
  i.style.background = color;
  $('dots').append(i);
  $('count').textContent = `${entries.length} ${entries.length === 1 ? 'Eintrag' : 'Einträge'}`;
}

document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && openModule) closeModule(); });
stage.addEventListener('click', (e) => { if (e.target === stage && openModule) closeModule(); });

// ---------- Presets and sliders ----------
function buildPresets() {
  const wrap = $('presets');
  PRESETS.forEach(([label, state], i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.setAttribute('aria-pressed', String(i === 0));
    b.addEventListener('click', () => {
      wrap.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', 'true');
      entries.length = 0;
      $('dots').replaceChildren();
      $('count').textContent = '0 Einträge';
      setTarget(state);
      renderColorInputs();
    });
    wrap.append(b);
  });
}

function buildSliders() {
  const wrap = $('sliders');
  wrap.replaceChildren();
  SLIDERS.forEach(([key, label, min, max, step]) => {
    const row = document.createElement('label');
    row.className = 'slider';
    const span = document.createElement('span'); span.textContent = label;
    const input = document.createElement('input');
    Object.assign(input, { type: 'range', min, max, step, value: base[key] });
    const out = document.createElement('output'); out.textContent = String(base[key]);
    input.addEventListener('input', () => {
      base[key] = Number(input.value);
      out.textContent = input.value;
      if (key === 'layers') buildLayers();
    });
    row.append(span, input, out);
    wrap.append(row);
  });
  const colors = document.createElement('div');
  colors.id = 'colors';
  wrap.append(colors);
  renderColorInputs();
}

function renderColorInputs() {
  const wrap = $('colors');
  if (!wrap) return;
  wrap.replaceChildren();
  const name = target.palette;
  const title = document.createElement('p');
  title.className = 'muted';
  title.textContent = `Farben „${customPalettes[name].label}“`;
  wrap.append(title);
  const row = document.createElement('div');
  row.className = 'row';
  const fields = [['layer', 'Schichten'], [0, 'Kern hell'], [1, 'Kern mitte'], [2, 'Kern dunkel']];
  fields.forEach(([key, label]) => {
    const l = document.createElement('label');
    l.className = 'check';
    const input = document.createElement('input');
    input.type = 'color';
    input.value = key === 'layer' ? customPalettes[name].layer : customPalettes[name].stops[key];
    input.addEventListener('input', () => {
      if (key === 'layer') customPalettes[name].layer = input.value; else customPalettes[name].stops[key] = input.value;
    });
    l.append(input, document.createTextNode(label));
    row.append(l);
  });
  wrap.append(row);
}

$('reset').addEventListener('click', () => {
  base = { ...DEFAULTS };
  customPalettes = structuredClone(PALETTES);
  buildLayers();
  buildSliders();
});

$('copy').addEventListener('click', async () => {
  const text = JSON.stringify({ base, palettes: customPalettes }, null, 2);
  try {
    await navigator.clipboard.writeText(text);
    $('copy').textContent = 'Kopiert';
    setTimeout(() => { $('copy').textContent = 'Werte kopieren'; }, 1500);
  } catch {
    const f = $('fallback'); f.hidden = false; f.value = text; f.select();
  }
});

// Tell the tester when the system setting freezes the motion
function updateMotionNote() { $('motionNote').hidden = !(mediaReduce.matches && motionSelect.value === 'system'); }
motionSelect.addEventListener('change', updateMotionNote);
mediaReduce.addEventListener('change', updateMotionNote);
updateMotionNote();

// ---------- Init ----------
buildLayers();
buildBubbles();
buildPresets();
buildSliders();
describe();
speech.textContent = greeting();
start();
