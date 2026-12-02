const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(bytes: Uint8Array): number {
  let c = -1;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  }
  return (c ^ -1) >>> 0;
}

function makeChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) {
    out[4 + i] = type.charCodeAt(i);
  }
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

function concatBytes(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, x) => sum + x.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

function makeBytes(len: number, writer: (view: DataView) => void): Uint8Array {
  const buf = new Uint8Array(len);
  writer(new DataView(buf.buffer));
  return buf;
}

export function encodeApng(pngFrames: Uint8Array[], fps: number): Blob {
  const out: Uint8Array[] = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
  ];
  let seq = 0;
  let ihdr: Uint8Array | null = null;

  pngFrames.forEach((frameBytes, i) => {
    const view = new DataView(
      frameBytes.buffer,
      frameBytes.byteOffset,
      frameBytes.length
    );
    const idatChunks: Uint8Array[] = [];
    let pos = 8;

    while (pos < frameBytes.length) {
      const len = view.getUint32(pos);
      const type = String.fromCharCode(
        frameBytes[pos + 4],
        frameBytes[pos + 5],
        frameBytes[pos + 6],
        frameBytes[pos + 7]
      );
      const data = frameBytes.subarray(pos + 8, pos + 8 + len);
      if (type === 'IHDR' && !ihdr) {
        ihdr = data;
        out.push(
          makeChunk('IHDR', data),
          makeChunk(
            'acTL',
            makeBytes(8, (x) => {
              x.setUint32(0, pngFrames.length);
              x.setUint32(4, 0);
            })
          )
        );
      }
      if (type === 'IDAT') {
        idatChunks.push(data);
      }
      pos += 12 + len;
    }

    if (!ihdr) {
      throw new Error('Invalid PNG frame: missing IHDR');
    }

    const hv = new DataView(ihdr.buffer, ihdr.byteOffset);
    out.push(
      makeChunk(
        'fcTL',
        makeBytes(26, (x) => {
          x.setUint32(0, seq++);
          x.setUint32(4, hv.getUint32(0));
          x.setUint32(8, hv.getUint32(4));
          x.setUint16(20, 1);
          x.setUint16(22, fps);
        })
      )
    );

    const data = concatBytes(idatChunks);
    out.push(
      i
        ? makeChunk(
            'fdAT',
            concatBytes([
              makeBytes(4, (x) => x.setUint32(0, seq++)),
              data,
            ])
          )
        : makeChunk('IDAT', data)
    );
  });

  out.push(makeChunk('IEND', new Uint8Array(0)));
  return new Blob(out as BlobPart[], { type: 'image/png' });
}
