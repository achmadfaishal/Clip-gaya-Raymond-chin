"""Voice (untouched, only cut) + song + synthesised effects -> out/campuran.f32.   Called by clip.py"""
import json, os, numpy as np
SR = 44100
rnd = np.random.default_rng(5)
db = lambda x: 10 ** (x / 20)
rms = lambda x: 10 * np.log10((x ** 2).mean() + 1e-12)
def noise(d, lo, hi, tilt=0):
    k = round(d * SR); f = np.fft.rfftfreq(k, 1 / SR); s = np.fft.rfft(rnd.standard_normal(k)); w = 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    x = np.fft.irfft(s * w * np.maximum(f, 50) ** tilt, k); return x / np.abs(x).max()
T = lambda d: np.arange(round(d * SR)) / SR
def sweep(d, f0, f1, k): t = T(d); return np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t * k)) / SR)
def smooth(x, a=.002, r=.01):
    n = len(x); i = np.arange(n) / SR; return x * np.minimum(1, i / a) * np.minimum(1, (n / SR - i) / r)
def impact(): t = T(.7); return sweep(.7, 120, 46, 22) * np.exp(-t * 6.5) + .35 * noise(.7, 60, 900) * np.exp(-t * 26)
def stempel(): t = T(.3); return .9 * sweep(.3, 210, 85, 45) * np.exp(-t * 17) + .5 * noise(.3, 250, 2600) * np.exp(-t * 48)
def pop(): t = T(.11); return sweep(.11, 880, 430, 38) * np.exp(-t * 34)
def klik(): t = T(.05); return .7 * noise(.05, 900, 5200) * np.exp(-t * 190) + .5 * np.sin(2 * np.pi * 1450 * t) * np.exp(-t * 120)
def ketik(): t = T(.06); return .8 * noise(.06, 700, 4200) * np.exp(-t * 130) + .5 * np.sin(2 * np.pi * 210 * t) * np.exp(-t * 80)
def kertas(): t = T(.34); return noise(.34, 1200, 7000) * np.sin(np.pi * t / .34) ** 1.5 * (.65 + .35 * np.abs(noise(.34, 8, 34)))
def geser(): t = T(.42); u = t / .42; return (noise(.42, 180, 700) * (1 - u) + noise(.42, 500, 2000) * u) * np.sin(np.pi * u) ** 2.2
def coret(): t = T(.24); return noise(.24, 1500, 6000) * np.sin(np.pi * t / .24) ** .8 * (.7 + .3 * np.sin(2 * np.pi * 46 * t))
def glitch(): t = T(.2); h = np.repeat(rnd.uniform(-1, 1, 400), 23)[:len(t)]; return h * (np.floor(t * 55) % 3 != 1) * np.exp(-t * 6)
def riser(): t = T(1.5); u = t / 1.5; return (noise(1.5, 200, 900) * (1 - u) + noise(1.5, 900, 4200) * u) * u ** 2.6
def many(times, one, gains):
    x = np.zeros(round((max(times) + .4) * SR))
    for a, g in zip(times, gains): y = smooth(one()); i = round(a * SR); x[i:i + len(y)] += y * g
    return x
def koin():
    inv = lambda y: (y / 4) ** (1 / 3) if y < .5 else 1 - (2 * (1 - y)) ** (1 / 3) / 2; at = [inv(k / 7.4) * .95 + .02 for k in range(1, 8)]; k = iter(range(9))
    def one(): f = 2700 * .955 ** next(k); t = T(.2); return sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * d) for m, a, d in ((1, .5, 26), (1.51, .3, 34), (2.37, .2, 45)))
    return many(at, one, [.8] * 7)
def hitung(): at = [(1 - (1 - i / 18) ** (1 / 3)) * 1.05 for i in range(18)]; return many(at, lambda: klik(), np.linspace(.45, 1, 18))
PEAK = dict(impact=-13.5, stempel=-11.5, pop=-15, klik=-17, ketik=-18, kertas=-18, geser=-19, coret=-17, glitch=-18, riser=-21, koin=-19, hitung=-20)

def mix(proj, say=print):
    """PEAK is written for a voice of -22.3 dB RMS and follows the real voice. The voice is never processed; if the mix would clip, everything goes down together."""
    global SR, rnd
    rnd = np.random.default_rng(5)
    O = os.path.join(proj, "out"); load = lambda p: json.load(open(p, encoding="utf-8"))
    conf, info, J = load(os.path.join(proj, "proyek.json")), load(os.path.join(proj, "info.json")), load(os.path.join(O, "cues.json"))
    SR, F = info["sr"], info["fps"]; N = round(J["dur"] * SR); t = np.arange(N) / SR; fd = round(.006 * SR)
    src = np.fromfile(os.path.join(O, "suara_asli.f32"), "<f4").reshape(-1, 2); voice = np.zeros((N, 2)); n = 0
    for a, b in J["keep"]:
        o, e, s = round(n / F * SR), round((n + b - a) / F * SR), round(a / F * SR); c = src[s:s + e - o].astype(float); k = len(c)
        env = np.minimum(1, np.minimum(np.arange(k), np.arange(k)[::-1]) / fd); voice[o:o + k] = c * env[:, None]; n += b - a
    end = n / F; v = rms(voice[:round(end * SR)])
    fx = np.zeros((N + SR * 3, 2))
    path = os.path.join(proj, "sfx", "ukuran.json"); REC = load(path) if os.path.isfile(path) else {}      # sounds made with earshot: [name, moment of its loudest point, dB against the voice]
    for name, at, g in J["cues"]:
        if name in REC:
            q = REC[name]; x = np.fromfile(os.path.join(proj, "sfx", name + ".f32"), "<f4").reshape(-1, 2).astype(float) * db(v + g - q["rms50"]); i = round((at - q["puncak"]) * SR); x = x[max(0, -i):]; i = max(0, i); x = x[:len(fx) - i]; fx[i:i + len(x)] += x; continue
        if name not in PEAK: raise SystemExit(f"efek suara tidak dikenal: {name}. Ada: {', '.join(PEAK)}")
        x = smooth(globals()[name]()); x = x / np.abs(x).max() * db(PEAK[name] + v + 22.3 + conf.get("sfx_db", 0)) * (.55 + .45 * g); i = round(max(0, at) * SR); fx[i:i + len(x)] += x[:len(fx) - i, None]
    fx = fx[:N]; music = np.zeros((N, 2)); text = "tanpa lagu"
    if conf.get("lagu"):
        song = np.fromfile(os.path.join(O, "lagu.f32"), "<f4").reshape(-1, 2)[:N].astype(float)
        if len(song) < N: say(f"PERHATIAN: lagu habis di {len(song) / SR:.1f} s, short-nya {J['dur']:.1f} s"); song = np.vstack([song, np.zeros((N - len(song), 2))])
        a, b = min(7, end * .2), min(60, end); level = conf.get("lagu_db", 8); up = conf.get("lagu_naik") or [[0, 0]]
        lift = np.interp(t, [p[0] for p in up], [p[1] for p in up]) + np.interp(t, [end - .15, end + .15], [0, 5])
        fade = np.minimum(1, t / .15) * np.clip((J["dur"] - t) / .5, 0, 1)
        music = song * (db(v - level - rms(song[round(a * SR):round(b * SR)])) * db(lift) * fade)[:, None]
        text = f"lagu {rms(music[round(a * SR):round(b * SR)]):.1f} dB ({level} dB di bawah suara)"
    m = voice + music + fx; top = np.abs(m).max()
    if top > .95: k = .95 / top; m *= k; voice = voice * k; fx = fx * k; music = music * k; say(f'semua diturunkan sama rata {20 * np.log10(k):.1f} dB supaya tidak pecah')
    say(f"bicara selesai {end:.2f} dari {J['dur']:.2f} s | suara {v:.1f} dB | {text} | puncak suara {np.abs(voice).max():.3f}, efek {np.abs(fx).max():.3f}, campuran {np.abs(m).max():.3f}")
    hot = sorted({round(h / SR, 1) for h in np.where(np.abs(m).max(1) > .985)[0]})
    if hot: say(f"PECAH di {hot[:12]} s: kecilkan lagu atau efek, jangan suaranya")
    r = m - voice; near = []
    for s in range(int(end)):
        q = slice(s * SR, (s + 1) * SR); gap = rms(voice[q]) - rms(r[q])
        if gap < 3 and rms(voice[q]) > v - 6: near.append(f"{s} s ({gap:.0f} dB) {[c[0] for c in J['cues'] if s - .5 <= c[1] < s + 1]}")
    if near: say("Suara hampir ketutup di: " + "; ".join(near))
    m.astype("<f4").tofile(os.path.join(O, "campuran.f32")); voice.astype("<f4").tofile(os.path.join(O, "suara_potong.f32"))
