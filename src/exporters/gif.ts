export function quantizeGifPixels(
  rgba: Uint8ClampedArray,
  transparent: boolean
): Uint8Array {
  const count = rgba.length >> 2;
  const out = new Uint8Array(count);
  for (let i = 0, j = 0; i < count; i++, j += 4) {
    let v = ((rgba[j] >> 5) << 5) | ((rgba[j + 1] >> 5) << 2) | (rgba[j + 2] >> 6);
    if (transparent) {
      v = rgba[j + 3] < 128 ? 0 : v || 1;
    }
    out[i] = v;
  }
  return out;
}

function lzwEncode(pixels: Uint8Array): number[] {
  const out: number[] = [];
  let bits = 0;
  let bitCount = 0;
  let codeSize = 9;
  let nextCode = 258;
  const dict = new Map<number, number>();

  const emit = (code: number, size: number) => {
    bits |= code << bitCount;
    bitCount += size;
    while (bitCount >= 8) {
      out.push(bits & 255);
      bits >>= 8;
      bitCount -= 8;
    }
  };

  emit(256, 9);
  let prefix = pixels[0];

  for (let i = 1; i < pixels.length; i++) {
    const c = pixels[i];
    const key = (prefix << 8) | c;
    const hit = dict.get(key);
    if (hit !== undefined) {
      prefix = hit;
      continue;
    }
    emit(prefix, codeSize);
    if (nextCode > (1 << codeSize) - 1 && codeSize < 12) {
      codeSize++;
    }
    if (nextCode < 4096) {
      dict.set(key, nextCode++);
    } else {
      emit(256, codeSize);
      dict.clear();
      nextCode = 258;
      codeSize = 9;
    }
    prefix = c;
  }

  emit(prefix, codeSize);
  if (nextCode > (1 << codeSize) - 1 && codeSize < 12) {
    codeSize++;
  }
  emit(257, codeSize);
  if (bitCount) {
    out.push(bits & 255);
  }
  return out;
}

export function encodeGifFrame(
  pixels: Uint8Array,
  size: number,
  delayCs: number,
  transparent: boolean
): Uint8Array {
  const lzw = lzwEncode(pixels);
  const out: number[] = [
    33,
    249,
    4,
    transparent ? 9 : 0,
    delayCs & 255,
    delayCs >> 8,
    0,
    0,
    44,
    0,
    0,
    0,
    0,
    size & 255,
    size >> 8,
    size & 255,
    size >> 8,
    0,
    8,
  ];
  for (let i = 0; i < lzw.length; i += 255) {
    const chunk = lzw.slice(i, i + 255);
    out.push(chunk.length);
    for (let j = 0; j < chunk.length; j++) {
      out.push(chunk[j]);
    }
  }
  out.push(0);
  return new Uint8Array(out);
}

export function encodeGif(frames: Uint8Array[], size: number): Blob {
  const header: number[] = [
    71,
    73,
    70,
    56,
    57,
    97,
    size & 255,
    size >> 8,
    size & 255,
    size >> 8,
    247,
    0,
    0,
  ];
  for (let i = 0; i < 256; i++) {
    header.push((((i >> 5) * 255) / 7) | 0, ((((i >> 2) & 7) * 255) / 7) | 0, (i & 3) * 85);
  }
  'NETSCAPE2.0'.split('').forEach((ch) => header.push(ch.charCodeAt(0)));
  header.splice(13 + 768, 0, 33, 255, 11);
  header.push(3, 1, 0, 0, 0);

  return new Blob(
    [new Uint8Array(header), ...(frames as BlobPart[]), new Uint8Array([59])],
    { type: 'image/gif' }
  );
}
