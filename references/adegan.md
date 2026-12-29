# Menulis adegan.js

Contoh jadi: `contoh/adegan.js` (23 shot, 7 ilustrasi). Baca adegan yang mirip kebutuhanmu, tiru tekniknya, lalu buat gambar baru yang cocok dengan kalimat klip ini.

Isi: [Waktu](#waktu) · [Shot](#shot) · [Caption](#caption) · [Alat gambar](#alat-gambar) · [Adegan contoh](#adegan-contoh) · [Efek suara](#efek-suara) · [proyek.json](#proyekjson) · [Jebakan](#jebakan)

## Waktu

`S(x)` mengubah detik `klip.mp4` jadi detik di video jadi. Pakai untuk semua yang mengikuti ucapan, supaya sinkron walau potongannya berubah. Ambil `x` dari keluaran `bahan.py rakit` atau `clip.py naskah`. Di dalam adegan, `t` sudah detik video jadi, dan `seg(t, S(8.6), .3)` = kemajuan 0..1 selama 0,3 detik.

File harus punya `TAIL`, `G`, `buildShots()`, dan `cues()`.

## Shot

`return finish([...])`, berurutan dan sambung: akhir satu shot = awal shot berikutnya. Lembar gambarnya 1920x1080; keluarannya diperbesar sendiri ke 2K.

**`cam(a, b, {...})` pembicara**

- `z` besar gambar: 1.04-1.14 lebar, 1.24-1.34 dekat · `push` dorongan pelan, sekitar .05-.1
- `x: 560, side: 1` pembicara di kiri, sisi kanan digelapkan untuk teks (`x: 1400` di caption). `side: -1` kebalikannya, kalau ruang di gambar aslinya cukup
- `bw: 1` hitam-putih · `soft: 1` mendarat dari blur · `flash: .5` kilat putih, bagus sesudah ilustrasi · `dip: 1` lewat hitam · `gain` terang

**`br(a, b, 'nama', dari, {...})` b-roll**, `dari` = detik mulai di file b-roll

- `z`, `px`, `py` = zoom dan titik yang dilihat (0..1). Pakai untuk membuang logo dan tulisan kecil
- `gain` terang · `low` = mulai dari y berapa gambarnya jatuh ke hitam (kecil = lebih gelap di bawah teks) · `naik` = geser gambar ke atas sekian px, kalau bendanya mepet teks
- Satu frame b-roll dipakai tiap frame sumber, jadi b-roll 50 fps otomatis jadi setengah lambat

**`gfx(a, b, 'nama', {...})` ilustrasi** `G.nama`. Bisa `blurin: 1`, `flash`, `glitch`.

## Caption

```js
cap: { y: 800, lines: [
  { size: 78, gap: 142, words: [['buka', S(7.83), 'h'], ['bisnis', S(8.08), 'h']] },
  { size: 176, words: [['resiko', S(8.62), 'r']] }
] }
```

- `y` = tengah baris pertama, `x` = tengah kolom, `max` = lebar maksimal, `gap` = jarak ke baris berikutnya (kecil ke besar: 60 + 0,47 x ukuran besar).
- `box: S(4.28)` kotak merah menyapu mulai detik itu; mulai sedikit sebelum katanya · `pop: 1` mendarat dari besar · `end` kapan hilang · `flat: 1` tanpa bayangan, untuk kertas.
- Di pembicara dan b-roll, baris kecil di y 700-810. Di ilustrasi, satu baris di y 940-965 dan lantai gambarnya di y sekitar 815.
- Tulis kata pentingnya saja. Tiap kata muncul saat diucapkan.

| Gaya | Rupa | Untuk |
|---|---|---|
| `h` | putih kecil | kata pengantar |
| `r` / `g` / `y` | merah / limau / kuning, tebal kapital | kata kunci: buruk / baik / angka dan hal netral |
| `b` | putih tebal kapital | kata besar yang netral, atau di dalam `box` |
| `k` lalu `sr` | hitam tebal lalu serif merah miring | di atas kertas: pengantar lalu kata kunci |
| `si` | serif hitam miring | kertas, tanpa penekanan |

Jangan `r` di dalam `box`. Limau dan kuning tidak terbaca di atas kertas.

## Alat gambar

Semua di `scripts/gambar.js`.

- Latar: `paper(g)` terang, `dark(g, t)` gelap (akhiri dengan `film(g, t, .7)`).
- `line(g, path, p, {w, col, fill})` garis yang tergambar sampai bagian `p`; `circ`, `rect` membuat path.
- `person(g, x, y, tinggi, {w, col, head, mood, run, amp, up, arm, alpha})` kaki di (x, y). `mood` -1 sedih sampai 1 senang. `run` = fase langkah, `amp` = lebar langkah. `head` = warna isi kepala, samakan dengan latar. `arm: [sudut1, sudut2, panjang1, panjang2]` untuk pose tangan, misalnya menahan benda.
- `say(g, teks, x, y, ukuran, gaya, {alpha, col, left})`, `wide(...)` lebar teks, `stamp(...)` stempel, `boxed(...)` kata di kotak merah.
- `at(g, x, y, skala, putar, fn)` pindah titik asal, `view(g, cx, cy, zoom, fn)` kamera, `kf(t, [[waktu, nilai], ...])` keyframe.
- Easing: `io` halus dua sisi, `out3` / `outX` mendarat, `in3` jatuh, `back` sedikit lewat. `rng(angka)` acak yang selalu sama.

## Adegan contoh

| Adegan | Kalimatnya | Teknik |
|---|---|---|
| `hitung` | salah gua enggak terhitung | silang bertambah makin cepat sampai kertas penuh |
| `manajer` | semua pernah salah, dan sering | orang muncul bergantian, tanda bertambah di dua ketukan ucapan |
| `rolling` | harus buka | pintu gulung turun lalu ditahan, muka berubah |
| `gengsi` | karena ada gengsi, enggak | mahkota terlempar, kata dicoret |
| `lapak` | tingkatin penghasilan | koin jatuh bertumpuk, gelas muncul |
| `kalender` | satu dekade lebih | lembar dibalik 1 sampai 10 |
| `jalan` | berhenti? ya enggak | dunia bergeser, satu orang berhenti dan tertinggal |

## Efek suara

`cues()` mengembalikan `[nama, detik, keras]`. Taruh di saat benda **mendarat**, bukan saat mulai bergerak, dan pakai angka yang sama dengan animasinya.

**Bawaan** (disintesis, keras 0..1): `impact` kata besar mendarat · `stempel` cap atau kotak · `pop` benda muncul · `klik` · `ketik` · `kertas` · `geser` · `coret` · `koin` · `hitung` · `riser` · `glitch`.

**Rekaman atau buatan sendiri:** taruh WAV di `P/sfx/`, jalankan `python S/bahan.py sfx P`, lalu pakai nama filenya. Kerasnya dalam dB terhadap suara pembicara:

- benda utama (rolling door, papan, sedotan, koin segenggam) -3 sampai -5
- yang berulang cepat (goresan, koin satu-satu, lembar kalender) -8 sampai -10
- suasana (ombak) -8, whoosh -5 sampai -7

`potong.json` di folder yang sama memilih detik tertentu dari tiap WAV (contoh di `contoh/potong.json`). `contoh/sfx_earshot.json` adalah daftar efek contoh ini untuk alat earshot; alat lain juga bisa.

Sesudah `suara P`, jalankan `imbang P`. Efek yang bedanya di bawah -12 dB biasanya ketutup suara: naikkan, atau hapus kalau tidak penting.

## proyek.json

| Isi | Arti |
|---|---|
| `broll` | `{"nama": "alamat/file.mp4"}`, namanya dipakai di `br()` |
| `jeda_min` | jeda minimal yang dibuang otomatis. Isi 9 kalau jedanya sudah diatur di `rakit.json` |
| `buang`, `jangan_potong` | bagian yang dibuang, dan jeda yang sengaja dipertahankan |
| `lagu`, `lagu_mulai`, `lagu_db` | file lagu, mulai dari detik berapa, berapa dB di bawah suara |
| `lagu_naik` | `[[0,5],[4.5,5],[6.5,0]]` = +5 dB sampai 4,5 detik lalu turun |
| `sfx_db` | geser semua efek bawaan |
| `wajah_area`, `wajah` | bantu pencari wajah: `[x0,y0,x1,y1]` dalam 0..1, atau `{"x","y","w"}` dalam piksel |

## Jebakan

Semuanya pernah terjadi:

- Teks menabrak tulisan kecil di b-roll layar komputer: zoom dan geser (`z`, `px`, `py`), turunkan `low`.
- Benda di b-roll mepet teks: pakai `naik`, atau cukup satu baris teks lebih ke bawah.
- Garis coret kena kata sebelahnya: hitung awal katanya dengan `wide()`.
- Benda yang dilempar melintasi hiasan atau teks: hilangkan hiasannya dulu, atau lempar lebih jauh.
- Satu bagian benda membesar tapi bagian lain tidak (lembar dan kepala kalender): skalakan semuanya bersama.
- Di dalam `at()` pakai koordinat relatif, bukan koordinat layar.
- Kata yang sama jangan tampil dua kali di layar yang sama.
- Dua teks di tempat yang sama: yang lama selesai memudar dulu (`end`), baru yang baru masuk.
- Jangan ada adegan kosong lebih dari 0,2 detik di awalnya.
