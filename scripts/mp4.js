// Minimal MP4 writer for one H.264 track and one AAC track.
function muxMP4({ video, audio }) {
  const u8 = (...a) => new Uint8Array(a);
  const u16 = v => u8(v >>> 8 & 255, v & 255);
  const u32 = v => u8(v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255);
  const str = s => new TextEncoder().encode(s);
  const zero = n => new Uint8Array(n);
  const cat = (...a) => {
    const out = new Uint8Array(a.reduce((n, x) => n + x.length, 0));
    let o = 0; for (const x of a) { out.set(x, o); o += x.length; } return out;
  };
  const box = (type, ...body) => { const b = cat(...body); return cat(u32(b.length + 8), str(type), b); };
  const full = (type, ver, flags, ...body) => box(type, u8(ver, flags >> 16 & 255, flags >> 8 & 255, flags & 255), ...body);
  const matrix = cat(u32(0x10000), u32(0), u32(0), u32(0), u32(0x10000), u32(0), u32(0), u32(0), u32(0x40000000));
  const movieTS = 1000, movieDur = Math.round(video.samples.length / video.fps * movieTS);

  const esds = () => {
    const desc = (tag, ...body) => { const b = cat(...body); return cat(u8(tag, b.length), b); };
    return full('esds', 0, 0, desc(3, u16(1), u8(0),
      desc(4, u8(0x40, 0x15, 0, 0, 0), u32(audio.bitrate), u32(audio.bitrate), desc(5, audio.config)),
      desc(6, u8(2))));
  };

  const cs = video.colorSpace || {};
  const prim = { bt709: 1, bt470bg: 5, smpte170m: 6 }[cs.primaries] ?? 1;
  const trc = { bt709: 1, smpte170m: 6, 'iec61966-2-1': 13 }[cs.transfer] ?? 1;
  const mat = { bt709: 1, bt470bg: 5, smpte170m: 6 }[cs.matrix] ?? 1;

  const vEntry = () => box('avc1', zero(6), u16(1), zero(16), u16(video.width), u16(video.height),
    u32(0x480000), u32(0x480000), u32(0), u16(1), zero(32), u16(24), u16(0xffff),
    box('avcC', video.config), box('colr', str('nclx'), u16(prim), u16(trc), u16(mat), u8(cs.fullRange ? 128 : 0)));
  const aEntry = () => box('mp4a', zero(6), u16(1), zero(8), u16(2), u16(16), u32(0), u32(audio.rate * 65536), esds());

  function trak(id, t, isVideo, offset) {
    const delta = isVideo ? 1500 : 1024;
    const timescale = isVideo ? video.fps * 1500 : audio.rate;
    const n = t.samples.length;
    const keys = t.samples.map((s, i) => s.key ? i + 1 : 0).filter(Boolean);
    const stbl = box('stbl',
      full('stsd', 0, 0, u32(1), isVideo ? vEntry() : aEntry()),
      full('stts', 0, 0, u32(1), u32(n), u32(delta)),
      ...(isVideo ? [full('stss', 0, 0, u32(keys.length), ...keys.map(u32))] : []),
      full('stsc', 0, 0, u32(1), u32(1), u32(n), u32(1)),
      full('stsz', 0, 0, u32(0), u32(n), ...t.samples.map(s => u32(s.data.length))),
      full('stco', 0, 0, u32(1), u32(offset)));
    const tkhd = full('tkhd', 0, 7, u32(0), u32(0), u32(id), u32(0), u32(movieDur), zero(8), u16(0), u16(0),
      u16(isVideo ? 0 : 0x100), u16(0), matrix, u32(isVideo ? video.width * 65536 : 0), u32(isVideo ? video.height * 65536 : 0));
    const edts = isVideo ? [] : [box('edts', full('elst', 0, 0, u32(1), u32(movieDur), u32(audio.priming), u32(0x10000)))];
    const mdia = box('mdia',
      full('mdhd', 0, 0, u32(0), u32(0), u32(timescale), u32(n * delta), u16(0x55c4), u16(0)),
      full('hdlr', 0, 0, u32(0), str(isVideo ? 'vide' : 'soun'), zero(12), str((isVideo ? 'Video' : 'Audio') + '\0')),
      box('minf',
        isVideo ? full('vmhd', 0, 1, zero(8)) : full('smhd', 0, 0, zero(4)),
        box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))),
        stbl));
    return box('trak', tkhd, ...edts, mdia);
  }

  const vData = cat(...video.samples.map(s => s.data));
  const aData = cat(...audio.samples.map(s => s.data));
  const ftyp = box('ftyp', str('isom'), u32(512), str('isomiso2avc1mp41'));
  const moov = (vo, ao) => box('moov',
    full('mvhd', 0, 0, u32(0), u32(0), u32(movieTS), u32(movieDur), u32(0x10000), u16(0x100), zero(10), matrix, zero(24), u32(3)),
    trak(1, video, true, vo), trak(2, audio, false, ao));
  const base = ftyp.length + moov(0, 0).length + 8;
  return cat(ftyp, moov(base, base + vData.length), box('mdat', vData, aData));
}
