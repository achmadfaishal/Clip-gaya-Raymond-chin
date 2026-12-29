// Read an ordinary (non-fragmented) MP4: sample tables of the H.264 and AAC tracks. `read(at, n)` returns an ArrayBuffer.
async function openMP4(read, size) {
  let at = 0, moov = null;
  while (at < size) {
    const h = new DataView(await read(at, 16)), type = String.fromCharCode(...new Uint8Array(h.buffer, 4, 4));
    let n = h.getUint32(0); if (n === 1) n = Number(h.getBigUint64(8)); if (!n) n = size - at;
    if (type === 'moov') moov = await read(at, n);
    at += n;
  }
  const d = new DataView(moov), name = o => String.fromCharCode(...new Uint8Array(moov, o + 4, 4));
  const kids = (from, to) => { const r = []; for (let o = from; o + 8 <= to; o += d.getUint32(o)) { r.push({ t: name(o), at: o + 8, end: o + d.getUint32(o) }); if (d.getUint32(o) < 8) break; } return r; };
  const go = (b, ...path) => path.reduce((x, t) => x && kids(x.at, x.end).find(k => k.t === t), b);
  const tracks = {}; if (!moov) throw new Error('bukan MP4 biasa: moov tidak ada'); if (go({ at: 8, end: moov.byteLength }, 'mvex')) throw new Error('MP4 terfragmentasi belum didukung');
  for (const trak of kids(8, moov.byteLength).filter(k => k.t === 'trak')) {
    const mdia = go(trak, 'mdia'), mdhd = go(mdia, 'mdhd'), hd = go(mdia, 'hdlr'), stbl = go(mdia, 'minf', 'stbl');
    const kind = name(hd.at + 4), T = { scale: d.getUint32(mdhd.at + (d.getUint8(mdhd.at) ? 20 : 12)), samples: [] };
    const tab = t => { const b = go(stbl, t); return b && b.at + 4; };
    const ts = [], cts = []; let o = tab('stts'), t = 0;
    for (let i = 0, n = d.getUint32(o); i < n; i++) for (let k = 0, c = d.getUint32(o + 4 + i * 8), dl = d.getUint32(o + 8 + i * 8); k < c; k++) { ts.push(t); t += dl; }
    if ((o = tab('ctts'))) for (let i = 0, n = d.getUint32(o); i < n; i++) for (let k = 0, c = d.getUint32(o + 4 + i * 8); k < c; k++) cts.push(d.getInt32(o + 8 + i * 8));
    const sz = tab('stsz'), one = d.getUint32(sz), count = d.getUint32(sz + 4), size = i => one || d.getUint32(sz + 8 + i * 4);
    const co = go(stbl, 'stco') ? { at: tab('stco'), w: 4 } : { at: tab('co64'), w: 8 }, chunks = d.getUint32(co.at);
    const off = i => co.w === 4 ? d.getUint32(co.at + 4 + i * 4) : Number(d.getBigUint64(co.at + 4 + i * 8));
    const sc = tab('stsc'), rows = d.getUint32(sc); let s = 0;
    for (let r = 0; r < rows; r++) {
      const first = d.getUint32(sc + 4 + r * 12), per = d.getUint32(sc + 8 + r * 12), next = r + 1 < rows ? d.getUint32(sc + 16 + r * 12) : chunks + 1;
      for (let c = first; c < next; c++) { let p = off(c - 1); for (let k = 0; k < per && s < count; k++, s++) { T.samples.push({ at: p, n: size(s), dts: ts[s], pts: ts[s] + (cts[s] || 0), key: true }); p += size(s); } }
    }
    const ss = tab('stss');
    if (ss) { const keys = new Set(); for (let i = 0, n = d.getUint32(ss); i < n; i++) keys.add(d.getUint32(ss + 4 + i * 4) - 1); T.samples.forEach((x, i) => x.key = keys.has(i)); }
    const elst = go(trak, 'edts', 'elst');
    if (elst) { T.edits = []; for (let i = 0, n = d.getUint32(elst.at + 4); i < n; i++) T.edits.push([d.getUint32(elst.at + 8 + i * 12), d.getInt32(elst.at + 12 + i * 12)]); }
    const entry = kids(go(stbl, 'stsd').at + 8, go(stbl, 'stsd').end)[0]; T.codec = entry.t;
    if (kind === 'vide') { const a = kids(entry.at + 78, entry.end).find(k => k.t === 'avcC'), th = go(trak, 'tkhd'); if (!a) throw new Error('codec video ' + entry.t + ' belum didukung, harus H.264'); T.width = d.getUint16(entry.at + 24); T.height = d.getUint16(entry.at + 26); T.rotated = d.getInt32(th.at + (d.getUint8(th.at) ? 52 : 40)) !== 65536; T.config = new Uint8Array(moov.slice(a.at, a.end)); tracks.video = T; }
    if (kind === 'soun') {
      const e = kids(entry.at + 28, entry.end).find(k => k.t === 'esds'); T.rate = d.getUint32(entry.at + 24) / 65536; tracks.audio = T; if (!e) continue; let p = e.at + 4;
      const len = () => { let v = 0, b; do { b = d.getUint8(p++); v = v << 7 | b & 127; } while (b & 128); return v; };
      p++; len(); p += 3; p++; len(); p += 13; p++; const n = len(); T.config = new Uint8Array(moov.slice(p, p + n));
      T.channels = d.getUint16(entry.at + 16); T.rate = d.getUint32(entry.at + 24) / 65536; tracks.audio = T;
    }
  }
  return tracks;
}
