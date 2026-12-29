"""Siapkan bahan untuk clip.py: rakit potongan, rapikan b-roll, ukur efek suara, bikin versi upload. Butuh numpy, opencv-python, av.

  python bahan.py rakit  PROYEK                         rakit.json -> klip.mp4 + out/peta.json + out/rakit.jpg
  python bahan.py broll  FILE HASIL [--mulai 5 --selesai 8.3] [--balik]   bungkus ulang; --balik = diputar mundur
  python bahan.py sfx    PROYEK                         PROYEK/sfx/*.wav -> *.f32 + ukuran.json (bisa dipakai di cues)
  python bahan.py upload FILE HASIL [--crf 19]          versi kecil untuk diunggah, ukuran gambar dan fps tetap

rakit.json:
{"sumber": {"a": "D:/rekaman/podcast.mp4"},
 "transkrip": {"a": "D:/rekaman/podcast.json"},                        (boleh kosong)
 "bagian": [{"nama": "hook", "sumber": "a", "mulai": 61.36, "selesai": 62.90, "hening": 0.06}],
 "gelapkan": [{"sumber": "a", "mulai": 0, "selesai": 90, "sudut": [[1408,274],[1707,283],[1709,488],[1410,484]]}]}
Urutan "bagian" = urutan di video jadi. Waktu = detik di file sumbernya.
"""
import argparse, glob, json, os, sys
from fractions import Fraction
import av, cv2, numpy as np

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
SR = 48000
pecah = lambda r: Fraction(r.numerator, r.denominator)                 # PyAV baru punya jenis pecahan sendiri


def buka(path):
    if not os.path.isfile(path):
        raise SystemExit("file tidak ada: " + path)
    return av.open(path)


def baru_ada(path):
    if os.path.exists(path):
        raise SystemExit("sudah ada, tidak ditimpa: " + path)


def penulis(path, w, h, fps, crf, gop):
    o = av.open(path, "w", options={"movflags": "+faststart"})
    s = o.add_stream("libx264", rate=fps)
    c = s.codec_context
    c.width, c.height, c.pix_fmt = w - w % 2, h - h % 2, "yuv420p"
    c.options = {"preset": "fast", "crf": str(crf), "g": str(gop), "bf": "0"}
    c.colorspace = c.color_range = c.color_primaries = c.color_trc = 1
    return o, s


def frames(path, a, b, fps):
    """Satu gambar untuk tiap k di a..b-1, juga kalau frame rate sumbernya berubah-ubah. Hanya dua frame di memori."""
    c = buka(path)
    v = c.streams.video[0]
    v.thread_type = "AUTO"
    c.seek(max(0, int(float(a / fps - Fraction(1, 2)) / pecah(v.time_base))), stream=v)
    k, last, half = a, None, .5 / float(fps)
    for f in c.decode(v):
        while last is not None and k < b and f.time > k / fps + half:
            yield last
            k += 1
        if k >= b:
            return
        last = f
    while k < b and last is not None:                                   # sumbernya habis: tahan gambar terakhir
        yield last
        k += 1


def bunyi(path, a, b):
    """Suara detik a..b, stereo 48 kHz."""
    c = buka(path)
    if not c.streams.audio:
        raise SystemExit("tidak ada suara di " + path)
    s, r, n = c.streams.audio[0], av.AudioResampler("fltp", "stereo", SR), round((b - a) * SR)
    c.seek(max(0, int((a - .5) / pecah(s.time_base))), stream=s)
    part, t0 = [], None
    for f in c.decode(s):
        t0 = f.time if t0 is None else t0
        part += [x.to_ndarray() for x in r.resample(f)]
        if f.time > b + .2:
            break
    x, i = np.concatenate(part, 1), round((a - t0) * SR)
    x = np.pad(x, ((0, 0), (max(0, -i), 0)))[:, max(0, i):][:, :n]
    return np.pad(x, ((0, 0), (0, n - x.shape[1]))).astype(np.float32)


def bidang(sudut, w, h):
    """Topeng halus + warna layar mati, hanya seluas kotaknya."""
    q = np.array(sudut, np.float32)
    m = np.zeros((h, w), np.float32)
    cv2.fillPoly(m, [np.round(q * 16).astype(np.int32)], 1, cv2.LINE_AA, 4)
    m = cv2.GaussianBlur(m, (0, 0), .8)
    ys, xs = np.where(m > 0)
    box = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1))
    (x0, y0), (x1, y1) = q.min(0), q.max(0)
    yy, xx = np.mgrid[box]
    g = np.clip(1 - ((xx - x0) / max(1, x1 - x0) + (yy - y0) / max(1, y1 - y0)) / 1.6, 0, 1)[..., None]
    return box, m[box][..., None], (np.array([22, 20, 18]) + g * np.array([26, 24, 22])).astype(np.float32)


def kata(path):
    """Semua kata bertanda waktu dari JSON transkrip apa pun: text/word + start/start_time."""
    out = []

    def walk(x):
        if isinstance(x, list):
            for v in x:
                walk(v)
        elif isinstance(x, dict):
            t, s = x.get("start_time", x.get("start")), x.get("text", x.get("word"))
            if t is not None and isinstance(s, str) and not any(isinstance(v, list) for v in x.values()):
                if s.strip():
                    out.append((float(t), s.strip()))
            else:
                for v in x.values():
                    walk(v)
    with open(path, encoding="utf-8") as f:
        walk(json.load(f))
    return out


def rakit(a):
    R = json.load(open(os.path.join(a.proyek, "rakit.json"), encoding="utf-8"))
    src, out = R["sumber"], os.path.join(a.proyek, "klip.mp4")
    v = buka(src[R["bagian"][0]["sumber"]]).streams.video[0]
    fps, w, h = pecah(v.average_rate), v.codec_context.width, v.codec_context.height
    if round(fps) != fps and abs(float(fps) - round(fps)) > .1:
        print(f"PERHATIAN: frame rate sumber {float(fps):.3f}, tidak biasa")
    os.makedirs(os.path.join(a.proyek, "out"), exist_ok=True)
    gelap = [(g["sumber"], g.get("mulai", 0), g.get("selesai", 1e9), bidang(g["sudut"], w, h)) for g in R.get("gelapkan", [])]
    o, s = penulis(out, w, h, fps, 10, 12)
    au = o.add_stream("aac", rate=SR)
    au.codec_context.layout, au.codec_context.bit_rate = "stereo", 320000
    n, sound, peta, thumbs = 0, [], [], []
    for p in R["bagian"]:
        path, i, j, rest = src[p["sumber"]], round(p["mulai"] * fps), round(p["selesai"] * fps), round(p.get("hening", 0) * fps)
        if j <= i:
            raise SystemExit(f"bagian {p['nama']}: selesai harus sesudah mulai")
        for k, f in enumerate(frames(path, i, j + rest, fps)):
            if (f.width, f.height) != (w, h):
                raise SystemExit("semua sumber harus punya ukuran gambar yang sama")
            if k == 0:
                start = f.time                                          # suara mulai tepat di waktu frame pertama, bukan di detik yang dibulatkan
            x, now = f.to_ndarray(format="bgr24"), float((i + k) / fps)
            for key, t0, t1, (box, m, c) in gelap:
                if key == p["sumber"] and t0 <= now < t1:
                    x[box] = np.clip(x[box] * (1 - m) + c * m, 0, 255).astype(np.uint8)
            if k == (j - i) // 2:
                thumbs.append(cv2.resize(x, (480, round(480 * h / w))))
            for q in s.encode(av.VideoFrame.from_ndarray(x, format="bgr24").reformat(format="yuv420p", dst_colorspace="ITU709", dst_color_range="MPEG")):
                o.mux(q)
        t, m = float(n / fps), round(.006 * SR)
        y, g = bunyi(path, start, start + float((j - i) / fps)), np.linspace(0, 1, m)
        y[:, :m] *= g                                                   # 6 ms saja, supaya tidak ada bunyi klik
        y[:, -m:] *= g[::-1]
        n += j - i + rest
        length = round(float(n / fps) * SR) - sum(q.shape[1] for q in sound)
        sound.append(np.pad(y, ((0, 0), (0, max(0, length - y.shape[1]))))[:, :length])
        peta.append({"nama": p["nama"], "sumber": p["sumber"], "di_klip": round(t, 3), "di_sumber": round(float(i / fps), 3), "lama": round(float((j - i + rest) / fps), 3)})
    for q in s.encode():
        o.mux(q)
    sound = np.concatenate(sound, 1)
    for i in range(0, sound.shape[1], 1024):
        f = av.AudioFrame.from_ndarray(np.ascontiguousarray(sound[:, i:i + 1024]), format="fltp", layout="stereo")
        f.sample_rate, f.pts = SR, i
        for q in au.encode(f):
            o.mux(q)
    for q in au.encode():
        o.mux(q)
    o.close()
    json.dump(peta, open(os.path.join(a.proyek, "out", "peta.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    while len(thumbs) % 6:
        thumbs.append(np.zeros_like(thumbs[0]))
    cv2.imwrite(os.path.join(a.proyek, "out", "rakit.jpg"), np.vstack([np.hstack(thumbs[i:i + 6]) for i in range(0, len(thumbs), 6)]))
    print(f"klip.mp4: {len(peta)} bagian, {float(n / fps):.2f} s, {w}x{h}, {float(fps):.3f} fps")
    W = {k: kata(f) for k, f in R.get("transkrip", {}).items()}
    for p in peta:                                                      # detik tiap kata di klip yang sudah dirakit
        a0 = p["di_sumber"]
        print(f"{p['di_klip']:7.2f} {p['nama']}: " + " ".join(f"{x}@{p['di_klip'] + t - a0:.2f}" for t, x in W.get(p["sumber"], []) if a0 - .03 <= t < a0 + p["lama"] - .02))


def broll(a):
    baru_ada(a.hasil)
    c = buka(a.file)
    v = c.streams.video[0]
    if not a.balik and a.mulai is None and a.selesai is None and v.codec_context.name == "h264":      # cukup ganti bungkus
        o = av.open(a.hasil, "w", options={"movflags": "+faststart"})
        s = o.add_stream_from_template(v)
        for p in c.demux(v):
            if p.dts is not None:
                p.stream = s
                o.mux(p)
        o.close()
        print("dibungkus ulang tanpa mengubah gambar:", a.hasil)
        return
    fps = pecah(v.average_rate)
    i = round((a.mulai or 0) * fps)
    j = round(a.selesai * fps) if a.selesai else v.frames or round(c.duration / av.time_base * fps)
    w, h = v.codec_context.width // 2 * 2, v.codec_context.height // 2 * 2
    o, s = penulis(a.hasil, w, h, fps, 14, 12)
    step, n = max(1, round(fps)) if a.balik else j - i, 0               # mundur per detik, supaya memori tidak penuh
    for hi in range(j, i, -step):
        part = frames(a.file, max(i, hi - step), hi, fps)
        for f in reversed([x.reformat(w, h, "yuv420p") for x in part]) if a.balik else part:
            f = f.reformat(w, h, "yuv420p")
            q = av.VideoFrame.from_ndarray(f.to_ndarray(), format="yuv420p")
            q.pts, q.time_base = n, 1 / fps
            n += 1
            for p in s.encode(q):
                o.mux(p)
    for p in s.encode():
        o.mux(p)
    o.close()
    print(f"{a.hasil}: {n} frame, {float(n / fps):.2f} s" + (", diputar mundur" if a.balik else ""))


def sfx(a):
    """potong.json (boleh tidak ada): {"langkah": [0.34, 0.68]} = pakai detik itu saja dari langkah.wav"""
    F = os.path.join(a.proyek, "sfx")
    sr, cut = json.load(open(os.path.join(a.proyek, "info.json")))["sr"], os.path.join(F, "potong.json")
    cut, out = json.load(open(cut, encoding="utf-8")) if os.path.isfile(cut) else {}, {}
    for f in sorted(glob.glob(os.path.join(F, "*.wav"))):
        name, r = os.path.basename(f)[:-4], av.AudioResampler("flt", "stereo", sr)
        c = av.open(f)
        x = np.concatenate([q.to_ndarray().reshape(-1, 2) for g in [*c.decode(audio=0), None] for q in r.resample(g)]).copy()
        if name in cut:
            i, j = cut[name]
            x = x[round(i * sr):round(j * sr)].copy()
            k = min(round(.03 * sr), len(x) // 3)
            x[:k // 3] *= np.linspace(0, 1, k // 3)[:, None]
            x[-k:] *= np.linspace(1, 0, k)[:, None]
        e = np.convolve((x ** 2).mean(1), np.ones(sr // 200) / (sr // 200), "same")
        h = sr // 20
        m = max(float((x[i:i + h] ** 2).mean()) for i in range(0, max(1, len(x) - h), h // 4))
        x.astype("<f4").tofile(os.path.join(F, name + ".f32"))
        out[name] = {"puncak": round(int(e.argmax()) / sr, 3), "dur": round(len(x) / sr, 3), "rms50": round(float(10 * np.log10(m + 1e-12)), 1)}
        print(name, out[name])
    json.dump(out, open(os.path.join(F, "ukuran.json"), "w"), indent=1)


def upload(a):
    baru_ada(a.hasil)
    c = buka(a.file)
    v, s2 = c.streams.video[0], c.streams.audio[0]
    v.thread_type = "AUTO"
    o, s = penulis(a.hasil, v.codec_context.width, v.codec_context.height, pecah(v.average_rate), a.crf, 96)
    s.codec_context.options = {"preset": "fast", "crf": str(a.crf), "g": "96"}
    t = o.add_stream_from_template(s2)
    for p in c.demux(v, s2):
        if p.stream is s2 or p.stream.type == "audio":
            if p.dts is not None:
                p.stream = t
                o.mux(p)
        else:
            for f in p.decode():
                f.pict_type = 0
                for q in s.encode(f):
                    o.mux(q)
    for q in s.encode():
        o.mux(q)
    o.close()
    print(f"{a.hasil}: {os.path.getsize(a.file) / 1e6:.0f} MB -> {os.path.getsize(a.hasil) / 1e6:.0f} MB")


p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
sub = p.add_subparsers(dest="cmd", required=True)
for f in (rakit, sfx):
    q = sub.add_parser(f.__name__)
    q.set_defaults(run=f)
    q.add_argument("proyek", type=os.path.abspath)
q = sub.add_parser("broll")
q.set_defaults(run=broll)
q.add_argument("file")
q.add_argument("hasil")
q.add_argument("--mulai", type=float)
q.add_argument("--selesai", type=float)
q.add_argument("--balik", action="store_true")
q = sub.add_parser("upload")
q.set_defaults(run=upload)
q.add_argument("file")
q.add_argument("hasil")
q.add_argument("--crf", type=int, default=19)
if __name__ == "__main__":
    a = p.parse_args()
    a.run(a)
