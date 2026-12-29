// Daftar shot dan adegan untuk satu klip. S(x) = detik x di klip sumber; S() mengubahnya jadi detik di video jadi.
// Ini titik awal saja: ganti shot, kata, dan waktunya (lihat references/adegan.md). Contoh lengkap: contoh/adegan.js
const TAIL = 1.1;                                              // gambar terakhir ditahan sambil menggelap
const PAPER = '#e9e8e2', NIGHT = '#141314';

// ---------- ilustrasi: fn(g, t), t = detik di video jadi, lembar gambar 1920 x 1080 ----------
const G = {
  jalan(g, t) {
    paper(g); const a = S(4), fl = 800; line(g, `M260 ${fl}H1660`, io(seg(t, a - .1, .3)), { w: 10 });
    person(g, lerp(420, 1300, io(seg(t, a, 1.6))), fl - 8, 460, { w: 15, head: PAPER, mood: .8, run: (t - a) * 9, amp: .8 * seg(t, a, .15) * (1 - seg(t, a + 1.45, .15)) });
    caption(g, t, { y: 945, flat: 1, lines: [{ size: 104, words: [['jalan', S(4.2), 'k'], ['terus', S(4.6), 'sr']] }] });
  }
};

// ---------- shot ----------
const KIRI = { x: 560, side: 1, z: 1.22, soft: 1 };            // pembicara di kiri, teks di kanan
function buildShots() {
  return finish([
    cam(0, 2, { z: 1.3, push: .08, cap: { y: 760, lines: [{ size: 78, gap: 142, words: [['kata', S(.2), 'h'], ['pembuka', S(.5), 'h']] }, { size: 176, pop: 1, words: [['kunci', S(1), 'r']] }] } }),
    cam(2, 4, { ...KIRI, cap: { y: 440, x: 1400, max: 820, lines: [{ size: 78, gap: 150, words: [['pengantar', S(2.2), 'h']] }, { size: 160, words: [['angka', S(2.8), 'y']] }] } }),
    gfx(4, 6, 'jalan', { flash: .5 }),
    cam(6, 8, { z: 1.14, bw: 1 })
  ]);
}

// ---------- efek suara: [nama, detik, keras] ----------
function cues() { return [['impact', S(1), .5], ['klik', S(2.8), .5]]; }
