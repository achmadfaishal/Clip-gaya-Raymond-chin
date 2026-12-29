"""Klip talking head 16:9 2K. Tanpa ffmpeg atau Node: Python + Chrome tanpa jendela (GPU menggambar, CPU meng-encode).

  python clip.py baru    PROYEK --klip FILE [--lagu FILE] [--lagu-mulai 13]     folder proyek baru
  python clip.py ukur    PROYEK                       ukuran klip, suara, jeda, wajah, lagu
  python clip.py naskah  PROYEK TRANSKRIP.json        kata + detik mulainya
  python clip.py potong  PROYEK                       proyek.json -> edl.json (bagian yang dipakai)
  python clip.py lembar  PROYEK NAMA t1,t2,... [--asli] [--label "a|b|c"] [--w 640] [--kolom 4]   gambar diam -> out/NAMA.jpg
  python clip.py suara   PROYEK                       efek + campuran -> out/campuran.f32
  python clip.py imbang  PROYEK                       keras tiap efek dibanding suara pada saat itu
  python clip.py render  PROYEK NAMA [--kecil]        suara, gambar dalam 3 bagian, MP4 (tidak menimpa: _v1, _v2, ...). --kecil = preview 720p
  python clip.py gabung  PROYEK NAMA [--kecil]        ganti suara saja, gambarnya dipakai ulang (beberapa detik)
  python clip.py cek     PROYEK FILE.mp4              pemeriksaan + lembar kontak
"""
import argparse, json, math, os, shutil, sys, time
from concurrent.futures import ThreadPoolExecutor
import numpy as np
import campur, srv

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
HERE = os.path.dirname(os.path.abspath(__file__))
EXTRA = ""                                                          # "&kecil=1" while a preview is made
load = lambda *p: json.load(open(os.path.join(*p), encoding="utf-8"))


def save(data, *p):
    with open(os.path.join(*p), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)


def page(proj, name, query, timeout, **k):
    ok, lines = srv.run(proj, name, query + EXTRA, timeout, **k)
    if not ok:
        raise SystemExit(f"GAGAL di {name}?{query}")
    return lines


def baru(a):
    os.makedirs(os.path.join(a.proyek, "out"), exist_ok=True)
    path = os.path.join(a.proyek, "proyek.json")
    if os.path.exists(path):
        raise SystemExit("proyek.json sudah ada, tidak ditimpa")
    for f in filter(None, (a.klip, a.lagu)):
        if not os.path.isfile(f):
            raise SystemExit("file tidak ada: " + f)
    save({"klip": os.path.abspath(a.klip), "lagu": os.path.abspath(a.lagu) if a.lagu else None, "lagu_mulai": a.lagu_mulai, "lagu_db": 8, "lagu_naik": [], "sfx_db": 0,
          "mulai": 0, "selesai": None, "jeda_min": .26, "buang": [], "jangan_potong": [], "fps_keluar": None, "wajah_area": None, "wajah": None, "broll": {}}, path)
    shutil.copy(os.path.join(HERE, os.pardir, "contoh", "adegan_kosong.js"), os.path.join(a.proyek, "adegan.js"))
    print("proyek siap:", a.proyek)


def pauses(proj, info):
    x = np.fromfile(os.path.join(proj, "out", "suara_asli.f32"), "<f4").reshape(-1, 2).mean(1)
    w = info["sr"] // 100
    e = 10 * np.log10((x[:len(x) // w * w].reshape(-1, w) ** 2).mean(1) + 1e-12)
    loud = 10 * np.log10((x ** 2).mean() + 1e-12)
    q, out, i = e < loud - 21.5, [], 0
    while i < len(q):
        j = i
        while j < len(q) and q[j]:
            j += 1
        if j - i >= 12:
            out.append([round(i * w / info["sr"], 2), round(j * w / info["sr"], 2)])
        i = max(j, i + 1)
    return out, loud


def face(proj, conf, info):
    """Largest skin-coloured blob every quarter second. Wrong light or skin tone? Put {"x":..,"y":..,"w":..} (source pixels) in proyek.json "wajah"."""
    import cv2
    if conf.get("wajah"):
        return [], conf["wajah"], None
    W, H = info["w"], info["h"]; k = 640 / max(W, H); w, h = round(W * k), round(H * k)
    x0, y0, x1, y1 = conf.get("wajah_area") or ([.336, .055, .664, .555] if W >= H else [.12, .05, .88, .6])
    X0, Y0, X1, Y1 = round(x0 * w), round(y0 * h), round(x1 * w), round(y1 * h)
    v, r, n, step, pic = cv2.VideoCapture(conf["klip"]), [], 0, max(1, round(info["fps"] / 4)), []
    while v.grab():
        if n % step == 0:
            full = cv2.resize(v.retrieve()[1], (w, h), interpolation=cv2.INTER_AREA)
            y = cv2.cvtColor(full[Y0:Y1, X0:X1], cv2.COLOR_BGR2YCrCb)
            m = ((y[..., 0] > 95) & (y[..., 1] > 142) & (y[..., 2] < 122)).astype(np.uint8)
            for op in (cv2.MORPH_CLOSE, cv2.MORPH_OPEN):
                m = cv2.morphologyEx(m, op, np.ones((9, 9), np.uint8))
            c, _, st, ce = cv2.connectedComponentsWithStats(m)
            if c > 1:
                i = 1 + int(st[1:, 4].argmax())
                r.append([round(n / info["fps"], 3), round((ce[i][0] + X0) / k), round((ce[i][1] + Y0) / k), int(st[i][2] / k), int(st[i][3] / k)])
            if n % (step * 20) == 0 and len(pic) < 8:
                if c > 1:
                    cv2.circle(full, (round(ce[i][0] + X0), round(ce[i][1] + Y0)), 9, (0, 255, 0), 3)
                cv2.rectangle(full, (X0, Y0), (X1, Y1), (0, 160, 255), 1)
                pic.append(full)
        n += 1
    if pic:
        while len(pic) < 8:
            pic.append(np.zeros_like(pic[0]))
        cv2.imwrite(os.path.join(proj, "out", "wajah.jpg"), np.vstack([np.hstack(pic[:4]), np.hstack(pic[4:])]))
    if not r:
        return [], {"x": W // 2, "y": round(H * .35), "w": W // 6}, 0
    mid = np.median(np.array(r)[:, 1:4], 0)
    return r, {"x": int(mid[0]), "y": int(mid[1]), "w": int(mid[2])}, len(r) / math.ceil(n / step)


def ukur(a):
    conf = load(a.proyek, "proyek.json")
    page(a.proyek, "ukur.html", "mode=klip", 120)
    info = load(a.proyek, "out", "klip.json")
    f = info["fps"]
    info["out"] = conf.get("fps_keluar") or (round(f) * 2 if f < 31 else round(f))        # whole multiple: no judder
    with ThreadPoolExecutor() as ex:
        song = ex.submit(page, a.proyek, "ukur.html", f"mode=lagu&from={conf['lagu_mulai']}&sr={info['sr']}", 60) if conf.get("lagu") else None
        track, mid, share = face(a.proyek, conf, info)
        if song:
            song.result()
    info.update(faceX=mid["x"], faceY=mid["y"], faceW=mid["w"])
    save(info, a.proyek, "info.json")
    save(track, a.proyek, "wajah.json")
    out, loud = pauses(a.proyek, info)
    save(out, a.proyek, "jeda.json")
    print(f"hasil dirender {info['out']} fps | suara {loud:.1f} dB | wajah {mid}" + ("" if share is None else f", ketemu di {share:.0%} cuplikan (lihat out/wajah.jpg)"))
    print("jeda:", " ".join(f"{x:.2f}-{y:.2f}" for x, y in out))


def naskah(a):
    words = []

    def walk(x):
        if isinstance(x, dict):
            t0 = x.get("start_time", x.get("start"))
            text = x.get("text", x.get("word"))
            if t0 is not None and isinstance(text, str) and not any(isinstance(v, list) for v in x.values()):
                if text.strip():
                    words.append((float(t0), text.strip()))
                return
            for v in x.values():
                walk(v)
        elif isinstance(x, list):
            for v in x:
                walk(v)
    walk(load(a.transkrip))
    row = []
    for t, w in words:
        row.append(f"{w}@{t:.2f}")
        if w[-1] in ".?!" or len(row) >= 14:
            print(" ".join(row))
            row = []
    print(" ".join(row))


def potong(a):
    conf, info, quiet = load(a.proyek, "proyek.json"), load(a.proyek, "info.json"), load(a.proyek, "jeda.json")
    F, total = info["fps"], info["frames"]
    first, last = math.ceil(conf["mulai"] * F - 1e-6), min(total, math.floor((conf["selesai"] or 1e9) * F))
    drop = [[0, first], [last, total]] + [[math.ceil(x * F - 1e-6), math.floor(y * F + 1e-6)] for x, y in conf["buang"]]
    for x, y in quiet:                                              # a short breath stays on both sides of a cut
        if (x > .02 and y - x < conf["jeda_min"] - 1e-6) or any(x - .1 <= t <= y + .1 for t in conf["jangan_potong"]):
            continue
        drop.append([0 if x <= .02 else math.ceil((x + .07) * F), total if y >= info["dur"] - .05 else math.floor((y - .05) * F)])
    keep, at = [], 0
    for x, y in sorted(drop):
        if x > at:
            keep.append([at, x])
        at = max(at, y)
    if at < total:
        keep.append([at, total])
    n = sum(y - x for x, y in keep)
    save({"fps": F, "keep": keep, "frames": n}, a.proyek, "edl.json")
    print(f"{len(keep)} bagian, {n / F:.2f} s dipakai, {(last - first - n) / F:.2f} s dibuang")
    print(" ".join(f"{x / F:.2f}-{y / F:.2f}" for x, y in keep))
    short = [f"{x / F:.2f}" for x, y in keep if y - x < .35 * F]
    if short:
        print("bagian sangat pendek (cek, mungkin memotong kata):", " ".join(short))


def lembar(a):
    at = a.waktu.split(",")
    half = [at] if len(at) <= 8 else [at[:math.ceil(len(at) / 2 / a.kolom) * a.kolom], at[math.ceil(len(at) / 2 / a.kolom) * a.kolom:]]
    half = [h for h in half if h]
    names = [a.nama if len(half) == 1 else f"{a.nama}{i + 1}" for i in range(len(half))]
    with ThreadPoolExecutor() as ex:
        list(ex.map(lambda p: page(a.proyek, "short.html", f"mode=sheet&cols={a.kolom}&w={a.w}&name={p[0]}&at={','.join(p[1])}" + ("&src=1" if a.asli else "") + ("&polos=1" if a.label else ""), 30 + 4 * len(p[1])), zip(names, half)))
    if a.label:
        berlabel(a, at, names, half)
    print("out/" + ".jpg, out/".join([a.nama] if a.label else names) + ".jpg")


def berlabel(a, at, names, half):
    """One clean sheet for the client: every still numbered, with its moment and a short caption underneath."""
    from PIL import Image, ImageDraw, ImageFont
    text, h, cells = a.label.split("|"), round(a.w * 9 / 16), []
    for name, part in zip(names, half):
        with Image.open(os.path.join(a.proyek, "out", name + ".jpg")) as im:
            cells += [im.crop((i % a.kolom * a.w, i // a.kolom * h, (i % a.kolom + 1) * a.w, (i // a.kolom + 1) * h)) for i in range(len(part))]
    bar, gap = max(24, a.w // 14), 12
    try:
        font = ImageFont.truetype("arialbd.ttf", bar * 11 // 20)
    except OSError:
        font = ImageFont.load_default(bar * 11 // 20)
    sheet = Image.new("RGB", (a.kolom * (a.w + gap) + gap, math.ceil(len(cells) / a.kolom) * (h + bar + gap) + gap), (24, 24, 26))
    d = ImageDraw.Draw(sheet)
    for i, im in enumerate(cells):
        x, y, s = gap + i % a.kolom * (a.w + gap), gap + i // a.kolom * (h + bar + gap), float(at[i])
        sheet.paste(im, (x, y))
        d.text((x + 4, y + h + 6), f"{i + 1}. {int(s // 60)}:{int(s % 60):02d} {text[i] if i < len(text) else ''}", font=font, fill=(235, 235, 235))
    sheet.save(os.path.join(a.proyek, "out", a.nama + ".jpg"), quality=90)


def suara(a):
    page(a.proyek, "short.html", "mode=cues", 60)
    campur.mix(a.proyek)


def imbang(a):
    info, J = load(a.proyek, "info.json"), load(a.proyek, "out", "cues.json")
    v, m = (np.fromfile(os.path.join(a.proyek, "out", f), "<f4").reshape(-1, 2) for f in ("suara_potong.f32", "campuran.f32"))
    level = lambda x: 10 * np.log10((x ** 2).mean() + 1e-12)
    for name, at, _ in sorted(J["cues"], key=lambda c: c[1]):
        s = slice(max(0, int((at - .05) * info["sr"])), int((at + .08) * info["sr"]))
        e, w = level((m - v)[s]), level(v[s])
        print(f"{at:6.2f} {name:12} efek {e:6.1f} | suara {w:6.1f} | beda {e - w:+5.1f} dB" + ("   mungkin ketutup suara" if e - w < -12 else ""))


def free(proj, name):
    base = name[:-4] if name.lower().endswith(".mp4") else name
    i = 1
    while os.path.exists(os.path.join(proj, "out", f"{base}_v{i}.mp4")):
        i += 1
    return f"{base}_v{i}.mp4"


def gabung(a):
    suara(a)
    name = free(a.proyek, a.nama)
    page(a.proyek, "short.html", f"mode=join&n={a.bagian}&name={name}", 120)
    return name


def render(a):
    suara(a)
    dur, info, t0 = load(a.proyek, "out", "cues.json")["dur"], load(a.proyek, "info.json"), time.time()
    limit = int(120 + dur * info["out"] / a.bagian / 1.5)              # slowest seen here is about 17 frames per second per part
    with ThreadPoolExecutor() as ex:
        list(ex.map(lambda i: page(a.proyek, "short.html", f"mode=part&i={i}&n={a.bagian}", limit), range(a.bagian)))
    name = free(a.proyek, a.nama)
    page(a.proyek, "short.html", f"mode=join&n={a.bagian}&name={name}", 120)
    print(f"render {time.time() - t0:.0f} s -> {os.path.join(a.proyek, 'out', name)}")


def cek(a):
    import cv2
    path = os.path.join(a.proyek, "out", os.path.basename(a.file))
    info, J = load(a.proyek, "info.json"), load(a.proyek, "out", "cues.json")
    F = info["out"]
    cuts = [s[0] for s in J["shots"]]
    want = {math.ceil(c * F - 1e-6) + round(d * F / 48): None for c in cuts for d in (2, 5, 8)}

    def picture():
        v, n, prev, still = cv2.VideoCapture(path), 0, None, 0
        black, stuck, jump, every, near = [], [], [], [], []
        while v.grab():
            f = v.retrieve()[1]
            s = cv2.resize(f, (240, 135), interpolation=cv2.INTER_AREA).astype(np.float32).mean(2)
            if s.mean() < 2:
                black.append(round(n / F, 2))
            if prev is not None:
                d = np.abs(s - prev).mean()
                still = still + 1 if d < .02 else 0
                if still == round(.8 * F):
                    stuck.append(round(n / F, 2))
                if d > 9 and min(abs(n / F - c) for c in cuts) > .13:
                    jump.append(round(n / F, 2))
            prev = s
            if n % F == F // 2:
                every.append(cv2.resize(f, (320, 180), interpolation=cv2.INTER_AREA))
            if n in want:
                g = cv2.resize(f, (300, 169), interpolation=cv2.INTER_AREA)
                cv2.putText(g, f"{n / F:.2f}", (4, 16), 0, .5, (0, 255, 0), 1)
                near.append(g)
            n += 1
        for name, pics, cols in (("lembar", every, 8), ("potongan", near, 9)):
            while len(pics) % cols:
                pics.append(np.zeros_like(pics[0]))
            cv2.imwrite(os.path.join(a.proyek, "out", name + ".jpg"), np.vstack([np.hstack(pics[i:i + cols]) for i in range(0, len(pics), cols)]))
        group = lambda x: [f"{p[0]:.2f}-{p[-1]:.2f}" for p in np.split(np.array(x), np.where(np.diff(x) > .15)[0] + 1)] if x else []
        print(f"gambar {v.get(3):.0f}x{v.get(4):.0f}, {v.get(5):.2f} fps, {n} frame (seharusnya {round(J['dur'] * F)})")
        print("hitam:", group(black), "| diam > 0,8 s:", stuck, "| gerak besar di luar potongan (pastikan memang disengaja):", group(jump))
    with ThreadPoolExecutor() as ex:
        jobs = [ex.submit(picture), ex.submit(page, a.proyek, "cek_suara.html", f"name={os.path.basename(path)}&sr={info['sr']}", 90)]
        [j.result() for j in jobs]
    print(f"{os.path.getsize(path) / 1e6:.0f} MB | buka out/lembar.jpg (tiap detik) dan out/potongan.jpg (sesudah tiap potongan)")


p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
sub = p.add_subparsers(dest="cmd", required=True)
for f, extra in ((baru, ()), (ukur, ()), (naskah, ("transkrip",)), (potong, ()), (lembar, ("nama", "waktu")), (suara, ()), (imbang, ()), (render, ("nama",)), (gabung, ("nama",)), (cek, ("file",))):
    q = sub.add_parser(f.__name__)
    q.set_defaults(run=f)
    q.add_argument("proyek", type=os.path.abspath)
    for e in extra:
        q.add_argument(e)
    if f is baru:
        q.add_argument("--klip", required=True)
        q.add_argument("--lagu")
        q.add_argument("--lagu-mulai", type=float, default=0)
    if f is lembar:
        q.add_argument("--asli", action="store_true")
        q.add_argument("--w", type=int, default=640)
        q.add_argument("--label")
        q.add_argument("--kolom", type=int, default=4)
    if f in (render, gabung):
        q.add_argument("--bagian", type=int, default=3)
        q.add_argument("--kecil", action="store_true")
if __name__ == "__main__":
    a = p.parse_args()
    EXTRA = "&kecil=1" if getattr(a, "kecil", False) else ""
    a.run(a)
