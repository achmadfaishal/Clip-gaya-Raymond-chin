# clip

Skill untuk [Claude Code](https://code.claude.com) yang mengubah rekaman orang ngomong (podcast, wawancara, talking head) jadi klip pendek **16:9 2K** bergaya video esai.

Tinggal kasih videonya dan bilang "bikin clip dari bagian ini". Claude memilih kalimat, menunjukkan konsep, gambar diam, lalu preview, dan baru merender 2K sesudah kamu setuju.

## Yang dikerjakan

- Merakit kalimat dari beberapa menit yang berbeda jadi satu cerita
- Menggelapkan layar iklan di latar belakang
- Warna hangat-gelap dan shot hitam-putih
- Caption yang muncul mengikuti ucapan, dengan kata kunci berwarna sesuai nadanya
- Ilustrasi stick figure yang digambar lewat kode
- B-roll, efek suara yang jatuh pas di gerakannya, dan lagu latar
- Versi utama dan versi kecil untuk upload

## Yang dibutuhkan

- Claude Code
- Python 3.10 ke atas dan Google Chrome
- Transkrip dengan waktu per kata dalam bentuk JSON, misalnya dari faster-whisper atau ElevenLabs

Tidak perlu ffmpeg, Node, atau aplikasi edit video. Sudah diuji di Windows 11; Mac dan Linux belum.

## Pasang

Unduh atau clone repo ini ke folder skill Claude Code dengan nama `clip`:

- Windows: `%USERPROFILE%\.claude\skills\clip`
- Mac dan Linux: `~/.claude/skills/clip`

Lalu, dari folder itu:

```
pip install -r requirements.txt
```

Buka sesi Claude Code baru, lalu coba: *"bikin clip dari video ini"*.

## Isi

| Folder | Isi |
|---|---|
| `SKILL.md` | alur kerja, gaya, dan standar kualitas yang dibaca Claude |
| `references/adegan.md` | cara menulis shot, caption, ilustrasi, dan efek suara |
| `scripts/bahan.py` | merakit kalimat, merapikan b-roll, mengukur efek suara, versi upload |
| `scripts/clip.py` | mengukur, gambar diam, preview, render, pemeriksaan |
| `contoh/` | contoh jadi 38 detik dan templat kosong |

Repo ini tidak berisi video, lagu, atau rekaman siapa pun. Pakai bahan yang memang boleh kamu pakai, dan cantumkan sumbernya.

## Lisensi

[MIT](LICENSE). Bebas dipakai, diubah, dan dibagikan, asalkan teks lisensinya ikut disertakan.
