// Drawing kit: time map, easing, text, line art, backgrounds, shot helpers. 1920 x 1080 sheet, 2560 x 1440 output (?kecil=1: 1280 x 720).
let EDL = null;
function S(x) {                                                // moment of the source clip (s) -> time in the finished short
  const F = EDL.fps, f = x * F; let n = 0;
  for (const [a, b] of EDL.keep) { if (f < a) return n / F; if (f <= b) return (n + f - a) / F; n += b - a; }
  return n / F;
}
// shots: cam = speaker (z size, bw, soft, flash, dip, leak, card, cap), gfx = illustrated scene from G; finish() stretches the last one over the tail
const br = (a, b, v, from, o = {}) => ({ a: S(a), b: S(b), src: a, v, from, name: 'broll-' + v, ...o });
const cam = (a, b, o = {}) => ({ a: S(a), b: S(b), src: a, ...o }), gfx = (a, b, k, o = {}) => ({ a: S(a), b: S(b), g: G[k], name: k, ...o });
function finish(list) { const z = list[list.length - 1]; z.b = EDL.frames / EDL.fps + TAIL; z.last = 1; for (const s of list) if ('g' in s && !s.g) throw new Error('adegan tidak ada: ' + s.name); return list; }
const W = 1920, H = 1080, SC = new URLSearchParams(location.search).get('kecil') ? 2 / 3 : 4 / 3, OW = W * SC, OH = H * SC;      // drawing sheet, scale, output size (2K)
const layer = fn => { const c = canvas(OW, OH), q = c.getContext('2d'); q.scale(SC, SC); fn(q); return c; };
const C = { red: '#ed282c', yellow: '#f0e807', lime: '#a3dc22', ink: '#1b1a1c', white: '#f7fafa' };
const SANS = 'Arial,sans-serif', SERIF = '"Times New Roman",serif', MONO = '"Courier New",monospace';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, d) => clamp((t - a) / d);
const out3 = x => 1 - (1 - x) ** 3, outX = x => x >= 1 ? 1 : 1 - 2 ** (-10 * x), io = x => x < .5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2, in3 = x => x ** 3;
const back = x => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2;
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
// eased keyframes: [[time, value], ...]; value may be an array
function kf(t, keys, ease = io) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) {
    const [a, x] = keys[i - 1], [b, y] = keys[i], p = ease((t - a) / (b - a));
    return Array.isArray(x) ? x.map((v, k) => lerp(v, y[k], p)) : lerp(x, y, p);
  }
  return keys[keys.length - 1][1];
}
const canvas = (w, h) => new OffscreenCanvas(w, h);

// ---------- text ----------
const STYLE = {
  b: { w: 700, ls: -.035, cap: 1, thick: .022 }, h: { w: 700, ls: -.03, thick: .008 }, l: { w: 400, ls: -.02, cap: 1, col: '#e4f3f5' },
  r: { w: 700, ls: -.035, cap: 1, thick: .022, col: C.red }, g: { w: 700, ls: -.035, cap: 1, thick: .022, col: C.lime }, u: { w: 700, ls: -.035, cap: 1, thick: .022, col: '#86bdff' },
  y: { w: 700, ls: -.035, cap: 1, thick: .022, col: C.yellow }, yi: { w: 700, ls: -.035, cap: 1, it: 1, thick: .022, col: C.yellow }, bi: { w: 700, ls: -.035, cap: 1, it: 1, thick: .022 },
  s: { w: 400, ls: -.03, it: 1, font: SERIF, col: C.lime, cap: 1, thick: .006 }, si: { w: 400, ls: -.01, it: 1, font: SERIF, col: C.ink }, sr: { w: 400, ls: -.01, it: 1, font: SERIF, col: C.red },
  k: { w: 700, ls: -.035, cap: 1, thick: .022, col: C.ink }, m: { w: 700, ls: -.02, font: MONO, col: '#2b2320', thick: .03 }
};
function face(g, st, size) { g.font = `${st.it ? 'italic ' : ''}${st.w} ${size}px ${st.font || SANS}`; g.letterSpacing = (st.ls * size).toFixed(2) + 'px'; }
const show = (st, s) => st.cap ? s.toUpperCase() : s;
function wide(g, s, style, size) { const st = STYLE[style]; g.save(); face(g, st, size); const w = g.measureText(show(st, s)).width - st.ls * size; g.restore(); return w; }
function say(g, s, x, y, size, style, o = {}) {              // y = middle of the capitals
  const st = STYLE[style], A = g.globalAlpha * clamp(o.alpha ?? 1); if (A <= 0) return;
  if (st.thick && A < .995 && !o.solid) {                     // half transparent: flatten outline + fill first
    const w = wide(g, s, style, size), pad = size * .5 + 40, m = g.getTransform(), k = Math.min(2 * SC, Math.max(.5, Math.hypot(m.a, m.b))), c = canvas(Math.ceil((w + pad * 2) * k), Math.ceil((size * 1.5 + pad * 2) * k)), q = c.getContext('2d'); q.scale(k, k);
    say(q, s, pad, pad + size * .75, size, style, { ...o, alpha: 1, blur: 0, left: 1, solid: 1 }); g.save(); g.globalAlpha = A; if (o.blur > .3) g.filter = `blur(${(o.blur * SC).toFixed(1)}px)`; g.drawImage(c, (o.left ? x : x - w / 2) - pad, y - pad - size * .75, c.width / k, c.height / k); g.restore(); return w;
  } g.save(); face(g, st, size); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  if (o.alpha !== undefined) g.globalAlpha *= clamp(o.alpha);
  if (o.blur > .3) g.filter = `blur(${(o.blur * SC).toFixed(1)}px)`;
  if (o.shadow) { g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 26 * SC; g.shadowOffsetY = 5 * SC; }
  const t = show(st, s), w = g.measureText(t).width - st.ls * size, x0 = o.left ? x : x - w / 2, y0 = y + size * .358;
  g.fillStyle = g.strokeStyle = o.col || st.col || C.white; g.lineJoin = 'round'; g.lineWidth = size * (st.thick || 0);
  if (st.thick) g.strokeText(t, x0, y0);
  g.shadowColor = 'transparent'; g.fillText(t, x0, y0); g.restore(); return w;
}
const MAXW = 1500;
// caption: { y, lines: [{ size, gap, box, words: [[text, time, style], ...] }], end }
function caption(g, t, c) {
  const leave = c.end ? 1 - seg(t, c.end - .14, .14) : 1; if (leave <= 0) return;
  let y = c.y;
  for (const L of c.lines) {
    const measure = z => { let x = 0; const at = L.words.map(([s, , st]) => { const a = x; x += wide(g, s, st, z) + z * .24; return a; }); return [at, x - z * .24]; };
    let size = L.size, [at, w] = measure(size); const room = (c.max || MAXW) - (L.box !== undefined ? size * .5 : 0);
    if (w > room) { size *= room / w; [at, w] = measure(size); }
    const x0 = (c.x || W / 2) - w / 2, padX = size * .2, padY = size * .57;
    if (L.box !== undefined) {                                // red bar grows under the words, left to right
      const p = io(seg(t, L.box, .34));
      if (p > 0) { g.save(); g.globalAlpha *= leave; g.fillStyle = C.red; g.fillRect(x0 - padX, y - padY, (w + padX * 2) * p, padY * 2); g.restore(); }
    }
    L.words.forEach(([s, when, st], i) => {
      const p = out3(seg(t, when - .03, .2)); if (p <= 0) return;
      const mid = x0 + at[i], k = L.pop ? lerp(1.22, 1, outX(seg(t, when - .03, .4))) : 1;
      g.save(); if (L.pop) { const cx = mid + wide(g, s, st, size) / 2; g.translate(cx, y); g.scale(k, k); g.translate(-cx, -y); }
      say(g, s, mid, y + (1 - p) * size * .28, size, st, { left: 1, alpha: p * leave, blur: (1 - p) * 9, shadow: !c.flat && L.box === undefined }); g.restore();
    });
    y += L.gap || size * 1.08;
  }
}

// ---------- line art ----------
const NS = document.createElementNS('http://www.w3.org/2000/svg', 'path'), CACHE = new Map();
function shape(d) { let c = CACHE.get(d); if (!c) { NS.setAttribute('d', d); c = { p: new Path2D(d), n: NS.getTotalLength() }; CACHE.set(d, c); } return c; }
function line(g, d, p = 1, o = {}) {                          // stroke drawn up to fraction p
  if (p <= 0) return; const s = shape(d); if (p < 1 && s.n * p < (o.w || 9) * 1.5) return; g.save(); g.lineCap = o.cap || 'round'; g.lineJoin = 'round'; g.lineWidth = o.w || 9; g.strokeStyle = o.col || C.ink;
  if (o.alpha !== undefined) g.globalAlpha *= o.alpha;
  if (o.fill && p >= .6) { g.save(); g.globalAlpha *= seg(p, .6, .4); g.fillStyle = o.fill; g.fill(s.p); g.restore(); }
  if (o.dash) g.setLineDash(o.dash); else if (p < 1) g.setLineDash([s.n * p, s.n + 20]);
  g.stroke(s.p); g.restore();
}
const circ = (x, y, r) => `M${x} ${y - r}A${r} ${r} 0 1 1 ${x - .01} ${y - r}Z`;
const rect = (x, y, w, h, r = 0) => r ? `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z` : `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
function at(g, x, y, k, r, fn) { g.save(); g.translate(x, y); if (r) g.rotate(r); if (k !== 1) g.scale(k, k); fn(); g.restore(); }

// person, feet at (0,0), 1 unit = full height. o.run = phase, o.hat, o.mood (-1 sad .. 1 happy)
function person(g, x, y, h, o = {}) {
  const col = o.col || C.ink, w = (o.w || 9) / h; g.save(); g.translate(x, y); g.scale(h, h); if (o.lean) g.rotate(o.lean);
  g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; if (o.alpha !== undefined) g.globalAlpha *= o.alpha;
  const hipY = -.43, neck = -.72, limb = (sx, sy, a, l1, b, l2) => { const kx = sx + Math.sin(a) * l1, ky = sy + Math.cos(a) * l1; g.beginPath(); g.moveTo(sx, sy); g.lineTo(kx, ky); g.lineTo(kx + Math.sin(b) * l2, ky + Math.cos(b) * l2); g.stroke(); };
  if (o.run !== undefined) {
    const f = o.run, amp = o.amp ?? 1; g.translate(0, -Math.abs(Math.sin(f)) * .035 * amp); g.rotate(.13 * amp);
    for (const s of [0, Math.PI]) {
      const a = .8 * amp * Math.sin(f + s), bend = (.18 + 1.05 * Math.max(0, Math.cos(f + s))) * amp; limb(0, hipY, a, .215, a - bend, .215);
      const u = -.75 * amp * Math.sin(f + s); limb(0, neck + .05, u, .16, u + 1.25 * amp, .15);
    }
  } else { const r = o.up ? 2.5 : .28; limb(0, hipY, .16, .215, .1, .215); limb(0, hipY, -.16, .215, -.1, .215); const [a1, a2, l1, l2] = o.arm || [r, r * .8, .16, .15]; for (const s of [1, -1]) limb(0, neck + .05, s * a1, l1, s * a2, l2); }
  g.beginPath(); g.moveTo(0, neck); g.lineTo(0, hipY); g.stroke();
  g.beginPath(); g.arc(0, -.86, .13, 0, 7); if (o.head) { g.fillStyle = o.head; g.fill(); } g.stroke();
  if (o.mood !== undefined) {
    g.fillStyle = col; for (const e of [-.045, .045]) { g.beginPath(); g.arc(e, -.885, .014, 0, 7); g.fill(); }
    g.lineWidth = w * .75; g.beginPath(); g.moveTo(-.05, -.815 - .012 * o.mood); g.quadraticCurveTo(0, -.815 + .045 * o.mood, .05, -.815 - .012 * o.mood); g.stroke();
  }
  if (o.cap) { g.fillStyle = C.red; g.beginPath(); g.arc(0, -.885, .13, Math.PI, 0); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(.1, -.885); g.lineTo(.23, -.885); g.stroke(); }
  if (o.hat) { g.save(); g.translate(0, -.985 - (1 - o.hat) * .5); g.globalAlpha *= clamp(o.hat * 2); g.fillStyle = o.hatFill || C.ink; g.beginPath(); g.moveTo(-.2, -.02); g.lineTo(0, -.1); g.lineTo(.2, -.02); g.lineTo(0, .06); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(.2, -.02); g.lineTo(.2, .1); g.stroke(); g.restore(); }
  g.restore();
}

// ---------- backgrounds ----------
const TILE = {};
function tile(name, base, spread, seed) {
  if (TILE[name]) return TILE[name]; const c = canvas(512, 512), g = c.getContext('2d'), im = g.createImageData(512, 512), r = rng(seed);
  for (let i = 0; i < im.data.length; i += 4) { const n = (r() - .5) * spread; im.data[i] = base[0] + n; im.data[i + 1] = base[1] + n; im.data[i + 2] = base[2] + n; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); return TILE[name] = c;
}
function once(name, draw) { if (!TILE[name]) { TILE[name] = layer(draw); } return TILE[name]; }
function vignette(g, k, r0 = 420, cy = H / 2) { const v = g.createRadialGradient(W / 2, cy, r0, W / 2, cy, 1240); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${k})`); g.fillStyle = v; g.fillRect(0, 0, W, H); }
function paper(g) {
  g.drawImage(once('kertas', q => {
    q.fillStyle = q.createPattern(tile('p', [220, 219, 213], 13, 5), 'repeat'); q.fillRect(0, 0, W, H); q.strokeStyle = 'rgba(0,0,0,.045)'; q.lineWidth = 1;
    for (let x = 30; x < W; x += 60) { q.beginPath(); q.moveTo(x + .5, 0); q.lineTo(x + .5, H); q.stroke(); } for (let y = 30; y < H; y += 60) { q.beginPath(); q.moveTo(0, y + .5); q.lineTo(W, y + .5); q.stroke(); }
    const r = rng(8); for (let i = 0; i < 46; i++) { q.fillStyle = `rgba(0,0,0,${.12 + r() * .25})`; q.beginPath(); q.arc(r() * W, r() * H, .8 + r() * 2.2, 0, 7); q.fill(); }
    vignette(q, .36, 560, 520);
  }), 0, 0, W, H);
}
function dark(g, t) {
  g.drawImage(once('gelap', q => {
    q.fillStyle = q.createPattern(tile('d', [15, 14, 15], 9, 9), 'repeat'); q.fillRect(0, 0, W, H); const r = rng(77);
    for (let i = 0; i < 9; i++) { const x = r() * W, y = r() * H, R = 260 + r() * 380, v = q.createRadialGradient(x, y, 0, x, y, R); v.addColorStop(0, 'rgba(140,122,112,.10)'); v.addColorStop(1, 'rgba(140,122,112,0)'); q.fillStyle = v; q.fillRect(0, 0, W, H); }
    vignette(q, .7, 480, 520);
  }), 0, 0, W, H);
}
function film(g, t, k = 1) {                                  // old-film dust and thin vertical scratches, 12 per second
  const r = rng(900 + Math.floor(t * 12) * 7); g.save(); g.fillStyle = '#fff';
  if (r() < .5) { g.globalAlpha = (.05 + r() * .1) * k; g.fillRect(r() * W, 0, 1 + r() * 1.5, H); }
  for (let i = 0; i < 16; i++) { g.globalAlpha = r() * .3 * k; g.beginPath(); g.arc(r() * W, r() * H, .6 + r() * 1.7, 0, 7); g.fill(); }
  g.restore();
}
function view(g, cx, cy, z, fn) { g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-cx, -cy); fn(); g.restore(); }   // look at world point (cx, cy)
function stamp(g, s, x, y, size, rot, p, big = 1.9) {                    // rubber stamp landing
  if (p <= 0) return; const k = lerp(big, 1, outX(p)); g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); g.globalAlpha *= clamp(p * 5);
  const w = wide(g, s, 'b', size) + size * .6, h = size * 1.42; g.fillStyle = C.red; g.fillRect(-w / 2, -h / 2, w, h); g.strokeStyle = '#fff'; g.lineWidth = size * .04; g.strokeRect(-w / 2 + size * .1, -h / 2 + size * .1, w - size * .2, h - size * .2);
  say(g, s, 0, 0, size, 'b'); g.restore();
}
function boxed(g, s, x, y, size, p) {                         // word on a red bar that wipes in
  if (p <= 0) return; const w = wide(g, s, 'b', size) + size * .44, h = size * 1.2; g.save(); g.beginPath(); g.rect(x - w / 2, y - h / 2, w * io(p), h); g.clip(); g.fillStyle = C.red; g.fillRect(x - w / 2, y - h / 2, w, h); say(g, s, x, y, size, 'b'); g.restore();
}
