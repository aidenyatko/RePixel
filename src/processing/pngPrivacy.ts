type Range = { start: number; end: number };
type Reader = (offset: number, length: number) => Promise<Uint8Array>;

const signature = [137, 80, 78, 71, 13, 10, 26, 10];
const colorLengths = new Map([['sRGB', 1], ['gAMA', 4], ['cHRM', 32], ['cICP', 4]]);

function invalid(): never {
  throw new Error('invalid image structure');
}

// Only scan the native encoder's static PNG output. The decoder handles the original input.
export async function pngRanges(size: number, read: Reader): Promise<Range[]> {
  if (!Number.isSafeInteger(size) || size < 57 || size > 128 * 1024 * 1024) invalid();
  const magic = await read(0, 8);
  if (signature.some((byte, index) => magic[index] !== byte)) invalid();

  const ranges = [{ start: 0, end: 8 }];
  let offset = 8;
  let data = 0;
  let chunks = 0;
  while (offset + 12 <= size) {
    if (++chunks > 32768) invalid();
    const header = await read(offset, 8);
    if (header.length !== 8) invalid();
    const length = new DataView(header.buffer, header.byteOffset, 4).getUint32(0);
    const type = String.fromCharCode(...header.subarray(4));
    const end = offset + 12 + length;
    if (end > size || !/^[a-zA-Z]{2}[A-Z][a-zA-Z]$/.test(type)) invalid();
    if ((offset === 8) !== (type === 'IHDR')) invalid();
    if (type === 'IHDR' && length !== 13) invalid();
    if (type === 'IDAT') data += length;
    if (type === 'IEND' && (!data || length !== 0 || end !== size)) invalid();

    const critical = /^[A-Z]/.test(type);
    if (critical && !['IHDR', 'PLTE', 'IDAT', 'IEND'].includes(type)) invalid();
    if (critical || type === 'tRNS' || colorLengths.get(type) === length) {
      const last = ranges[ranges.length - 1];
      if (last.end === offset) last.end = end;
      else ranges.push({ start: offset, end });
    }
    if (type === 'IEND') return ranges;
    offset = end;
  }
  return invalid();
}
