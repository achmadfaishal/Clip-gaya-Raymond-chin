---
name: clip
description: Mengubah rekaman orang ngomong (podcast, wawancara, talking head) jadi klip pendek 16:9 2K bergaya video esai yang siap upload - pilih dan rakit kalimat dari beberapa menit berbeda, matiin layar iklan di latar, warna hangat-gelap, caption dengan kata kunci berwarna, ilustrasi stick figure di kertas, b-roll, efek suara yang pas sama gerakan, sampai jadi MP4. Pakai skill ini setiap kali pengguna memberi video orang ngomong dan minta "bikin clip", "clip lagi", "jadiin klip", "potong bagian ini", "gabungin dari menit segini ke menit segini", "saran b-roll buat klip ini", atau minta revisi klip yang dibuat dengan skill ini (teks, warna, lagu, efek suara, urutan kalimat), walaupun nama skill-nya tidak disebut. Bukan untuk iklan produk atau animasi 3D.
---

# Clip

Hasilnya MP4 16:9 2K (2560x1440). Python menyiapkan bahan dan suara, Chrome tanpa jendela menggambar tiap frame. Tidak perlu ffmpeg atau Node. Mesinnya sudah jadi; yang ditulis baru untuk tiap klip cuma tiga file di folder proyek: `rakit.json` (kalimat yang dipakai), `proyek.json` (b-roll, lagu), dan `adegan.js` (shot, teks, ilustrasi, efek suara).

Kalau ada `LOKAL.md` di folder skill ini, baca dulu: isinya perintah Python yang benar untuk komputer itu. Kalau tidak ada, pakai `python` dan pasang paketnya dengan `pip install -r requirements.txt` sesudah pengguna setuju.

Ngobrol dengan bahasa yang dipakai pengguna. Teks di layar mengikuti bahasa yang diucapkan.

## Tanya dulu, baru render

Render dan unduhan memakan waktu dan kuota pengguna, dan konsep yang salah berarti semuanya diulang. Jadi ada empat titik berhenti, dan di tiap titik tunggu jawabannya:

1. **Konsep.** Tabel `detik | kalimat | yang kelihatan`, durasi, kalimat yang sengaja dibuang, dan b-roll yang mau diunduh (nama, sumber, ukuran).
2. **Gambar diam** semua adegan dalam satu lembar bernomor.
3. **Preview** 720p lengkap dengan suara.
4. **Render 2K.**

## Alur

`S` = folder `scripts` skill ini, `P` = folder proyek klip.

| # | Perintah | Hasil |
|---|---|---|
| 1 | transkrip dengan waktu per kata (alat apa pun yang menghasilkan JSON) | bahan memilih kalimat |
| 2 | tulis `P/rakit.json`, lalu `python S/bahan.py rakit P` | `klip.mp4`, detik baru tiap kata, `out/rakit.jpg` |
| 3 | `python S/clip.py baru P --klip P/klip.mp4`, lalu `ukur P` dan `potong P` | ukuran, posisi wajah, `edl.json` |
| 4 | `python S/bahan.py broll FILE P/broll/nama.mp4` untuk tiap b-roll, daftarkan di `proyek.json` | b-roll yang bisa dibaca mesin |
| 5 | tulis `P/adegan.js` | **baca `references/adegan.md` dulu** |
| 6 | `python S/clip.py lembar P cek 0.3,1.2,...` | gambar diam; perbaiki sampai bersih |
| 7 | `python S/clip.py lembar P diam 1.3,2.8,... --label "Hook|Silang merah|..."` | lembar bernomor untuk pengguna |
| 8 | isi `cues()`, `suara P`, `imbang P` | campuran suara, daftar efek yang ketutup |
| 9 | `python S/clip.py render P preview --kecil`, lalu `cek P preview_v1.mp4` | preview |
| 10 | `python S/clip.py render P hasil`, `cek P hasil_v1.mp4`, `python S/bahan.py upload ...` | versi utama dan versi upload |

Di langkah 2, 3, 6, dan 9, buka dan lihat gambarnya (`rakit.jpg`, `wajah.jpg`, lembar, `potongan.jpg`). Pemeriksaan otomatis tidak tahu kalau teks menabrak benda.

Kalau hanya suaranya yang berubah (lagu, volume, efek), pakai `gabung`: gambarnya dipakai ulang, selesai dalam hitungan detik. Pakai `--kecil` kalau render terakhirnya juga `--kecil`.

## Memilih dan merakit kalimat

Kalimat boleh diambil dari menit yang berjauhan dan urutannya boleh dibalik, asalkan maksud pembicaranya tidak berubah. Jangan menyambung potongan sampai orang itu seolah bilang hal yang tidak dia bilang.

- Urutan yang enak: pernyataan mengejutkan, bukti, cerita, langkah kecil, lalu kalimat penutup yang paling kuat. Sekitar 30 sampai 60 detik.
- Taruh titik potong di lembah suara. Waktu dari transkrip bisa meleset 0,1 detik lebih, jadi cek keras suaranya di sekitar titik potong kalau kata sebelum atau sesudahnya nyambung.
- `hening` menambah jeda setelah satu bagian; 0,04 sampai 0,16 detik cukup untuk bernapas.
- Sesudah dirakit, transkrip ulang `klip.mp4` dan bandingkan. Itu cara tercepat menemukan kata yang kepotong.
- Layar atau tablet iklan di latar: beri empat sudutnya di `gelapkan`. Kalau kamera ganti, sudutnya juga ganti. Kalau layarnya ketutup orang, tutup shot itu dengan b-roll atau ilustrasi.

## Gaya

- **Pembicara:** hangat-gelap, bawah layar jatuh ke hitam. Hitam-putih untuk kalimat berat. Selang-seling: dekat di tengah, lalu pembicara di kiri dengan teks di kanan.
- **Ilustrasi:** kertas terang dengan stick figure bergaris tebal dan aksen merah, atau latar gelap bergaris putih. Gambarnya menerjemahkan kalimat (gengsi = mahkota yang dilempar), bukan hiasan.
- **B-roll:** satu sampai dua detik tiap potong, digelapkan, dipotong supaya logo dan tulisan kecil tidak ikut.
- **Ritme:** ganti gambar tiap 1 sampai 2,5 detik. Sesudah dua atau tiga gambar, kembali ke wajah.
- **Warna kata kunci mengikuti nadanya:** buruk merah, baik limau, angka atau hal netral yang penting kuning. Hanya kata kuncinya yang berwarna; pengantarnya putih, atau hitam di atas kertas.

Ini bukan gaya iklan produk: tanpa objek 3D mengilap, bokeh, atau huruf 3D.

## Standar sebelum dikirim

- Tidak ada yang buram, dobel, bertumpuk, saling menembus, atau kepotong tepi layar.
- Teks tidak menyentuh benda atau garis, dan selalu punya animasi masuk yang kelihatan.
- Tidak ada getar. Gerak pakai easing dan bervariasi: tumbuh, tergambar, jatuh, dibalik, dicoret.
- Lihat juga frame di tengah gerakan, bukan hanya saat diam.
- Fps keluar dua kali fps sumber (24 jadi 48, 30 jadi 60).
- Efek suara jatuh tepat saat benda mendarat. Whoosh paling banyak dua atau tiga per klip.
- Lagu 8 dB di bawah suara kalau pengguna tidak menyebut angka. Suara pembicara tidak di-EQ atau dikompres.
- Claude tidak bisa mendengar. Bilang terus terang bahwa suara hanya diukur, dan minta pengguna mendengarkan.

## Izin dan hak cipta

- Minta izin sebelum mengunduh apa pun, dan sebutkan nama, sumber, serta ukurannya. Pakai b-roll berlisensi bebas (Pexels, Pixabay, Mixkit).
- Rekaman orang lain: ingatkan pengguna untuk mencantumkan sumber, dan bahwa klaim hak cipta tetap mungkin.
- Jangan mengunggah ke mana pun kecuali diminta.

## Batasan

- Klip dan b-roll harus H.264. `bahan.py` merapikan bungkus MP4 yang terpecah-pecah (sering dari Pexels).
- Semua sumber dalam satu `rakit.json` harus berukuran sama.
- Skill ini tidak mentranskrip. Tanpa transkrip, jangan mengarang kata yang diucapkan.
- Pencari wajah memakai warna kulit. Kalau `wajah.jpg` meleset, isi `wajah_area` atau `wajah` di `proyek.json`.
- Diuji di Windows 11 dengan rekaman 1920x1080 24 fps. Mac dan Linux belum diuji.
