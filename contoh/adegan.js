// "Salah terus, tapi nggak berhenti", 16:9, 2K. Contoh jadi: 23 shot, 38 detik. S(x) = detik x di klip yang sudah dirakit. Tiru tekniknya, bukan teks atau ceritanya.
const TAIL = 1.1;
const PAPER = '#e9e8e2', NIGHT = '#141314', GREY = '#8d897d';
const pop = (t, a, d = .32) => { const q = back(seg(t, a, d)); return q > 0 ? Math.max(.001, q) : 0; };
function silang(g, x, y, r, p, w = 14, col = C.red, rot = 0) { if (p <= 0) return; at(g, x, y, 1, rot, () => { line(g, `M${-r} ${-r}L${r} ${r}`, clamp(p * 2), { w, col }); line(g, `M${r} ${-r}L${-r} ${r}`, clamp(p * 2 - 1), { w, col }); }); }
function koin(g, x, y, k = 1) { at(g, x, y, k, 0, () => { line(g, 'M-58 -20V0A58 18 0 0 0 58 0V-20', 1, { w: 6, fill: '#d9b64a' }); line(g, 'M-58 -20A58 18 0 1 1 58 -20A58 18 0 1 1 -58 -20Z', 1, { w: 6, fill: '#efd06a' }); }); }

const G = {
  hitung(g, t) {                                                // red crosses fill the sheet around him
    paper(g); const a = S(1.54), c = [], r = rng(23); for (let y = 0; y < 5; y++) for (let x = 0; x < 11; x++) if (x < 4 || x > 6) c.push([210 + x * 150 + (r() - .5) * 22, 130 + y * 152 + (r() - .5) * 22, (r() - .5) * .3, r()]);
    c.sort((p, q) => p[3] - q[3]);
    view(g, 960, 540, lerp(1, 1.04, seg(t, a, 1.5)), () => {
      c.forEach(([x, y, rot], i) => silang(g, x, y, 40, seg(t, a - .05 + 1.12 * (i / c.length) ** .62, .13), 17, C.red, rot));
      line(g, 'M760 838H1160', io(seg(t, a - .1, .2)), { w: 10 }); person(g, 960, 832, 620, { w: 17, head: PAPER, mood: lerp(.1, -.8, seg(t, a, .9)), alpha: out3(seg(t, a - .08, .16)) });
    });
    caption(g, t, { y: 962, flat: 1, lines: [{ size: 104, words: [['salah gua', S(1.6), 'k'], ['enggak terhitung', S(1.78), 'sr']] }] });
  },
  manajer(g, t) {                                               // five managers, every one of them has been wrong
    dark(g, t); const a = S(5.35), fl = 820; view(g, 960, 540, lerp(1.05, 1, io(seg(t, a, 2.2))), () => {
      line(g, `M170 ${fl}H1750`, io(seg(t, a - .1, .28)), { w: 9, col: C.white });
      for (let i = 0; i < 5; i++) {
        const x = 340 + i * 310, q = pop(t, a + .02 + i * .07); if (!q) continue;
        at(g, x, fl - 6, q, 0, () => { person(g, 0, 0, 440, { w: 13, col: C.white, head: NIGHT, mood: lerp(.6, -.4, seg(t, S(6.42) + i * .05, .15)) }); line(g, 'M-13 -304H13L8 -280L19 -206L0 -184L-19 -206L-8 -280Z', 1, { w: 5, col: C.white, fill: C.red }); });
        silang(g, x, 270, 42, seg(t, S(6.42) + i * .05, .16), 16); silang(g, x - 104, 286, 30, seg(t, S(6.95) + i * .04, .14), 13); silang(g, x + 104, 286, 30, seg(t, S(7.12) + i * .04, .14), 13);
      }
    }); film(g, t, .7);
    caption(g, t, { y: 945, end: S(6.86), lines: [{ size: 92, words: [['semua hedge fund manager pernah', S(5.35), 'h'], ['salah', S(6.42), 'r']] }] });
    caption(g, t, { y: 945, lines: [{ size: 104, words: [['dan sering', S(6.88), 'h'], ['salah', S(7.2), 'r']] }] });
  },
  rolling(g, t) {                                               // holding the shutter up, just so the shop looks open
    paper(g); const a = S(12.33), fl = 822, x0 = 560, x1 = 1360, top = 330, h = lerp(352, 338, io(seg(t, S(13.4), .7))), hand = fl - 8 - h * 1.035 - 13, p = seg(t, a + .1, .62), yb = lerp(top + 40, hand, p >= 1 ? 1 : in3(p) * .35 + p * .65);
    view(g, 960, 540, lerp(1, 1.05, io(seg(t, a, 1.9))), () => {
      line(g, `M260 ${fl}H1660`, io(seg(t, a - .12, .26)), { w: 10 }); const q = out3(seg(t, a - .06, .2)); if (q <= 0) return; g.save(); g.globalAlpha *= q;
      line(g, rect(x0, top, x1 - x0, fl - top, 0), 1, { w: 12, fill: '#cbc7ba' }); g.save(); g.beginPath(); g.rect(x0 + 6, top, x1 - x0 - 12, yb - top); g.clip(); g.fillStyle = '#f4f3ee'; g.fillRect(x0, top, x1 - x0, yb - top); g.fillStyle = '#a9a598'; for (let y = yb - 40; y > top - 40; y -= 40) g.fillRect(x0, y, x1 - x0, 6); g.restore();
      line(g, rect(x0 - 8, yb - 13, x1 - x0 + 16, 26, 8), 1, { w: 9, fill: '#77746b' });
      const n = 8, w = (x1 - x0 + 120) / n; for (let i = 0; i < n; i++) { const x = x0 - 60 + i * w; line(g, `M${x} 216H${x + w}V318A${w / 2} 46 0 0 1 ${x} 318Z`, 1, { w: 8, fill: i % 2 ? '#fbfaf6' : C.red }); }
      line(g, rect(790, 104, 340, 112, 12), 1, { w: 10, fill: '#fbfaf6' }); say(g, 'restoran', 960, 160, 58, 'k'); g.restore();
      person(g, 960, fl - 8, h, { w: 14, head: '#cbc7ba', mood: lerp(.2, -.9, seg(t, S(13.2), .3)), arm: [2.2, 3.1, .22, .24], alpha: q });
      const s = seg(t, S(13.5), .2); for (const [x, y, u] of [[842, 620, -1], [1078, 620, 1], [860, 566, -1], [1060, 566, 1]]) line(g, `M${x} ${y}q${u * 12} -16 ${u * 30} -18`, s, { w: 7, col: '#3a78c2' });
    });
    caption(g, t, { y: 960, flat: 1, lines: [{ size: 104, words: [['oh ini', S(13.42), 'k'], ['harus buka', S(13.66), 'sr']] }] });
  },
  gengsi(g, t) {                                                // the crown goes, the word is struck out
    dark(g, t); const a = S(14.2), fl = 815, off = S(15.6), f = seg(t, off, .55), k = pop(t, S(14.66), .34); view(g, 960, 540, lerp(1.06, 1, io(seg(t, a, 1.6))), () => {
      line(g, `M430 ${fl}H1490`, io(seg(t, a - .1, .26)), { w: 9, col: C.white });
      if (k && f < 1) { const v = g.createRadialGradient(960, 300, 0, 960, 300, 420); v.addColorStop(0, `rgba(240,200,60,${.24 * clamp(k) * (1 - f)})`); v.addColorStop(1, 'rgba(240,200,60,0)'); g.fillStyle = v; g.fillRect(400, 0, 1120, 760); }
      person(g, 960, fl - 6, 520, { w: 15, col: C.white, head: NIGHT, mood: f > 0 ? lerp(-.2, 1, f) : -.2, alpha: out3(seg(t, a - .06, .16)) });
      if (k) at(g, 960 + 1150 * f, 292 - 330 * f + 1050 * f * f, k, f * 3.4, () => line(g, 'M-92 0L-104 -104L-50 -56L0 -128L50 -56L104 -104L92 0Z', 1, { w: 10, col: C.white, fill: '#d9b64a' }));
      for (let i = 0; i < 7; i++) { const q = Math.PI * (1.12 + i * .1267), s = seg(t, S(14.78) + i * .02, .16) * (1 - seg(t, off - .14, .14)), cx = 960 + Math.cos(q) * 210, cy = 262 + Math.sin(q) * 190; if (s > 0) line(g, `M${cx} ${cy}L${cx + Math.cos(q) * 54} ${cy + Math.sin(q) * 54}`, s, { w: 9, col: C.yellow }); }
    }); film(g, t, .7);
    const z = 116, w1 = wide(g, 'karena ada', 'h', z), w2 = wide(g, 'gengsi', 'r', z), x = 960 - (w1 + w2 + z * .24) / 2 + w1 + z * .24; caption(g, t, { y: 940, lines: [{ size: z, words: [['karena ada', S(14.2), 'h'], ['gengsi', S(14.7), 'r']] }] }); line(g, `M${x + 2} 944H${x + w2 + 16}`, io(seg(t, off, .2)), { w: 15, col: C.white });
  },
  lapak(g, t) {                                                 // the first business: a table, a cup of straws, a pile of coins
    paper(g); const a = S(19.42), fl = 822, up = out3(seg(t, a - .06, .2)); view(g, 960, 540, lerp(1.06, 1, io(seg(t, a, 1.2))), () => {
      line(g, `M300 ${fl}H1620`, io(seg(t, a - .12, .26)), { w: 10 }); person(g, 960, fl - 6, 590, { w: 16, head: PAPER, mood: 1, alpha: up }); g.save(); g.globalAlpha *= up;
      line(g, `M600 566V${fl - 4}M1320 566V${fl - 4}`, 1, { w: 14 }); line(g, rect(540, 520, 840, 44, 8), 1, { w: 11, fill: '#c98a5a' }); g.restore();
      const k = pop(t, a + .04); if (k) at(g, 1210, 516, k, 0, () => { ['#e0508f', '#3a9fd0', '#efb321', '#7db928', '#e0508f', '#3a9fd0'].forEach((c, i) => { const u = i - 2.5; line(g, `M${u * 15} -90L${u * 34} ${-268 + Math.abs(u) * 14}`, 1, { w: 25 }); line(g, `M${u * 15} -90L${u * 34} ${-268 + Math.abs(u) * 14}`, 1, { w: 13, col: c }); }); line(g, 'M-68 -150H68L52 -4H-52Z', 1, { w: 10, fill: '#fbfaf6' }); });
      for (let i = 0; i < 7; i++) { const s = seg(t, S(19.75) + i * .105, .16); if (s > 0) { g.save(); g.globalAlpha *= clamp(s * 4); koin(g, 720, 512 - i * 24 - (1 - s * s) * 170); g.restore(); } }
    });
    caption(g, t, { y: 960, flat: 1, lines: [{ size: 100, words: [['tingkatin', S(20.0), 'k'], ['penghasilan', S(20.41), 'sr']] }] });
  },
  kalender(g, t) {                                              // ten years of pages turn over
    paper(g); const a = S(24.7), T = i => S(24.82) + (i - 1) * .1, n = Math.min(10, 1 + Math.max(0, Math.floor((t - S(24.82)) / .1 + 1e-6))), u = n > 1 && t > T(n - 1) ? seg(t, T(n - 1), .1) : 1, more = t > S(25.84), x = 960, y0 = 214, w = 620, h = 600;
    const page = (s, k) => { g.save(); g.translate(x, y0 + 132); g.scale(1, k); line(g, rect(-w / 2, 0, w, h - 132, 0), 1, { w: 11, fill: '#fbfaf6' }); say(g, s, 0, (h - 132) / 2 + 4, 350, 'k'); g.restore(); };
    view(g, 960, 540, lerp(1, 1.05, seg(t, a, 1.6)), () => { const q = pop(t, a - .1, .3); if (!q) return; at(g, 960, 520, q * (1 + .07 * (1 - outX(seg(t, S(25.84), .4))) * (more ? 1 : 0)), 0, () => { g.translate(-960, -520);
      page(more ? '10+' : String(n), 1); if (u < 1) page(String(n - 1), Math.max(.02, Math.cos(u * Math.PI / 2)));
      line(g, rect(x - w / 2, y0, w, 132, 0), 1, { w: 11, fill: C.red }); say(g, 'tahun', x, y0 + 68, 78, 'b'); for (const s of [-190, 190]) line(g, `M${x + s} ${y0 - 34}V${y0 + 30}`, 1, { w: 20 });
    }); });
    caption(g, t, { y: 960, flat: 1, lines: [{ size: 104, words: [['satu dekade', S(25.1), 'k'], ['lebih', S(25.84), 'sr']] }] });
  },
  jalan(g, t) {                                                 // the road is full of crosses: one stops, one keeps going
    paper(g); const a = S(31.67), fl = 742, v = 380, st = S(33.36), d = t < st ? 0 : t - st, X = 1120, xa = 640 - v * d, ph = (t - a) * 8.6, amp = seg(t, a, .12), still = seg(t, st, .16);
    line(g, `M0 ${fl}H1920`, io(seg(t, a - .1, .2)), { w: 11 }); const sh = (t - a) * v; for (let i = 0; i < 14; i++) { const x = 250 + i * 215 - sh; if (x > -60 && x < 1980) silang(g, x, fl + 62, 28, seg(t, a - .08 + Math.min(i, 9) * .03, .14), 13); }
    if (xa > -200) person(g, xa, fl - 8, 440, { w: 15, col: still > 0 ? GREY : C.ink, head: PAPER, mood: lerp(-.1, -1, still), ...(still < 1 ? { run: Math.min(ph, (st - a) * 8.6), amp: .72 * amp * (1 - still) } : {}) });
    const j = X + 260 * io(seg(t, S(33.8), .5)); person(g, j, fl - 8, 470, { w: 17, col: C.ink, head: PAPER, mood: lerp(.1, 1, seg(t, S(33.8), .2)), run: ph, amp: .78 * amp }); for (let i = 0; i < 3; i++) line(g, `M${j - 170 - i * 30} ${fl - 330 + i * 90}h-${130 - i * 22}`, seg(t, S(33.8) + i * .04, .16), { w: 9, col: C.red });
    caption(g, t, { y: 945, flat: 1, end: S(33.76), lines: [{ size: 100, words: [['abis salah, dia', S(32.26), 'k'], ['berhenti?', S(33.36), 'sr']] }] }); caption(g, t, { y: 945, flat: 1, lines: [{ size: 124, words: [['ya', S(33.8), 'k'], ['enggak', S(33.96), 'sr']] }] });
  }
};

const KN = { x: 560, side: 1, z: 1.22, soft: 1 };               // speaker on the left, words on the right (the shelf falls into the dark)
function buildShots() {
  const w = (s, x, st = 'h') => [s, S(x), st], right = (y, lines) => ({ y, x: 1400, max: 820, lines }), two = (y, small, big, size = 160, o = {}) => ({ y, lines: [{ size: 78, gap: 60 + size * .47, words: small }, { size, ...o, words: big }] });
  return finish([
    cam(0, 1.54, { z: 1.32, push: .08, cap: { y: 700, lines: [{ size: 80, gap: 148, words: [w('gua', .04)] }, { size: 196, gap: 148, pop: 1, words: [w('salah', .23, 'r')] }, { size: 80, words: [w('di market,', .55), w('banyak', 1.09)] }] } }),
    gfx(1.54, 2.92, 'hitung', { flash: .5 }),
    br(2.92, 3.79, 'grafik', 6, { z: 1.62, px: .34, py: .47, low: 470, gain: 1.15, cap: two(800, [w('banyak', 2.96), w('yang', 3.24)], [w('hilang', 3.36, 'r')], 176) }),
    cam(3.79, 5.35, { ...KN, bw: 1, cap: right(420, [{ size: 78, gap: 104, words: [w('Ray Dalio', 3.82)] }, { size: 78, gap: 146, words: [w('pernah', 4.11), w('hampir', 4.23)] }, { size: 132, box: S(4.28), words: [w('bangkrut', 4.52, 'b')] }]) }),
    gfx(5.35, 7.625, 'manajer', { blurin: 1 }),
    br(7.625, 9.35, 'pusing', 1.2, { low: 600, gain: .62, cap: two(800, [w('buka', 7.83), w('bisnis', 8.08), w('juga', 8.33), w('ada', 8.47)], [w('resiko', 8.62, 'r')], 176) }),
    br(9.35, 10.6, 'resto', 1.5, { low: 600, gain: 1.3, cap: two(800, [w('gua', 9.66), w('bikin', 9.77)], [w('restoran Korea', 10.26, 'y')], 150) }),
    br(10.6, 12.33, 'papan', .9, { low: 620, naik: 110, cap: { y: 965, lines: [{ size: 136, words: [w('enggak apa-apa', 11.42, 'g')] }] } }),
    gfx(12.33, 14.2, 'rolling', { blurin: 1 }), gfx(14.2, 16.08, 'gengsi', { blurin: 1 }),
    cam(16.08, 17.54, { ...KN, flash: .5, cap: right(400, [{ size: 78, gap: 104, words: [w('kecil-kecil,', 16.12)] }, { size: 78, gap: 158, words: [w('gua', 16.68), w('mulai', 16.79)] }, { size: 176, words: [w('2 juta', 17.02, 'y')] }]) }),
    br(17.54, 19.42, 'koin', 1.0, { low: 600, gain: 1.05, cap: two(800, [w('enggak', 17.59), w('ada', 17.78), w('yang', 17.94), w('terlalu', 18.12)], [w('kecil', 18.66, 'y')], 176) }),
    gfx(19.42, 20.72, 'lapak', { blurin: 1 }),
    br(20.72, 21.6, 'sedotan', .72, { low: 620, gain: .85, cap: two(810, [w('jualan', 20.75)], [w('sedotan', 21.05, 'y')], 176) }),
    cam(21.6, 22.92, { z: 1.34, cap: two(790, [w('jangan', 21.81), w('takut', 21.99), w('buat', 22.46)], [w('mulai', 22.57, 'g')], 186, { pop: 1 }) }),
    br(22.92, 24.7, 'lembur', 4, { low: 600, gain: 1.1, cap: two(800, [w('bisa', 23.28), w('sampai', 23.47), w('sini', 23.68), w('karena', 23.83)], [w('udah lama', 24.18, 'y')], 160) }),
    gfx(24.7, 26.27, 'kalender', { blurin: 1 }),
    cam(26.27, 27.5, { z: 1.12, cap: two(800, [w('udah', 26.32), w('tua', 26.47), w('gua', 26.65)], [w('di market', 26.91, 'b')], 160) }),
    cam(27.5, 29.54, { ...KN, bw: 1, cap: right(420, [{ size: 88, gap: 118, words: [w('Druckenmiller', 27.58)] }, { size: 78, gap: 142, words: [w('itu', 28.69), w('sering', 28.87)] }, { size: 160, words: [w('salah', 29.11, 'r')] }]) }),
    br(29.54, 31.67, 'grafik', 17, { z: 2, px: .52, py: .42, low: 470, gain: 1.15, cap: two(800, [w('keputusan', 30.18), w('investasi', 30.74), w('yang', 31.0)], [w('salah', 31.16, 'r')], 176) }),
    gfx(31.67, 34.3, 'jalan', { flash: .5 }),
    br(34.3, 35.38, 'lari', 3, { dip: 0, low: 620, cap: two(800, [w('itu', 34.32), w('yang', 34.46), w('bisa', 34.62)], [w('bedain orang', 34.76, 'b')], 150) }),
    cam(35.38, 36.625, { ...KN, z: 1.26, flash: .5, push: .1, cap: right(330, [{ size: 78, gap: 150, words: [w('yang', 35.36)] }, { size: 168, gap: 150, words: [w('survive', 35.44, 'g')] }, { size: 78, gap: 150, words: [w('di', 35.72), w('market', 35.92), w('sama', 36.13)] }, { size: 168, words: [w('enggak', 36.3, 'r')] }]) })
  ].map(s => 'g' in s || s.v ? s : { gain: 1.08, ...s }));
}
function cues() {                                               // [sound, moment, dB against the voice (recorded) or strength (drawn)]
  const c = [], put = (...x) => c.push(...x); let last = 0;
  for (let i = 0; i < 40; i++) { const x = S(1.54) - .05 + 1.12 * (i / 40) ** .62 + .07; if (x - last >= .085) { put(['coret' + (c.length % 3 + 1), x, -8]); last = x; } }
  put(['impact', S(.23), .5], ['impact', S(3.36), .6], ['stempel', S(4.52), .8]);
  for (let i = 0; i < 5; i++) put(['pop', S(5.37) + i * .07 + .06, .15]);
  for (let i = 0; i < 5; i += 2) put(['coret' + (i / 2 + 1), S(6.42) + i * .05 + .08, -8]);
  put(['coret2', S(6.95) + .1, -9], ['coret3', S(7.12) + .12, -9], ['impact', S(8.92), .4], ['papan', S(11.2), -3], ['gulung', S(12.62), -4], ['tahan', S(13.05), -3]);
  put(['pop', S(14.72), .7], ['mahkota', S(15.62), -5], ['coret1', S(15.7), -9], ['stempel', S(17.04), .5], ['segenggam', S(18.68), -5]);
  for (let i = 0; i < 7; i++) put(['koin' + (i % 3 + 1), S(19.75) + i * .105 + .16, -9.5 + i * .4]);
  put(['sedotan', S(20.84), -4], ['impact', S(22.57), .4], ['ketik', S(24.35), -7]);
  for (let i = 1; i < 10; i++) put(['lembar' + (i % 3 + 1), S(24.82) + i * .1 + .02, -8]);
  put(['stempel', S(25.86), .8], ['impact', S(29.13), .45], ['impact', S(31.2), .45]);
  for (let k = 1; k < 9; k++) { const x = S(31.67) + k * Math.PI / 8.6; if (x < S(34.25)) put(['langkah' + (k % 3 + 1), x, -6]); }
  put(['tahan', S(33.38), -4], ['lanjut', S(33.98), -7], ['ombak', S(35.2), -8], ['impact', S(35.44), .6], ['stempel', S(36.3), .7]);
  return c;
}
