export type Failure = 'invalid' | 'unsupported' | 'tooLarge' | 'disk' | 'memory' | 'missing' | 'permission' | 'failed' | 'cancelled';

export class PhotoError extends Error {
  readonly kind: Failure;
  constructor(kind: Failure) {
    super(kind);
    this.kind = kind;
  }
}

export function classify(error: unknown, fallback: Failure = 'failed'): Failure {
  if (error instanceof PhotoError) return error.kind;
  const detail = String(error);
  if (/ENOSPC|no space|disk full/i.test(detail)) return 'disk';
  if (/out.?of.?memory|ENOMEM|allocate/i.test(detail)) return 'memory';
  if (/ENOENT|not found|No such file/i.test(detail)) return 'missing';
  if (/permission|EACCES/i.test(detail)) return 'permission';
  if (/unsupported|not supported/i.test(detail)) return 'unsupported';
  if (/decode|invalid image|corrupt/i.test(detail)) return 'invalid';
  return fallback;
}

export function validateSize(width: number, height: number, free: number) {
  if (![width, height].every(n => Number.isSafeInteger(n) && n > 0)) throw new PhotoError('invalid');
  if (width * height > 16_000_000 || Math.max(width, height) > 8192) throw new PhotoError('tooLarge');
  if (free < width * height * 9 + 8 * 1024 * 1024) throw new PhotoError('disk');
}

type Codec = 'jpeg' | 'webp' | 'png';
export const passes = [
  { flip: 'horizontal', codec: 'jpeg' },
  { flip: 'horizontal', codec: 'webp' },
  { flip: 'vertical', codec: 'png' },
  { flip: 'vertical', codec: 'png' },
] as const;

export type Engine<T> = {
  flip: (uri: string, axis: 'horizontal' | 'vertical') => Promise<T>;
  encode: (image: T, codec: Codec) => Promise<string>;
  release: (image: T) => void;
  remove: (uri: string) => void;
};

export async function runPipeline<T>(
  source: string, engine: Engine<T>, signal: AbortSignal, report: (percent: number) => void,
) {
  let current = source;
  const pending = new Set<string>();
  function check() {
    if (signal.aborted) throw new PhotoError('cancelled');
  }
  try {
    for (const [index, pass] of passes.entries()) {
      check();
      const image = await engine.flip(current, pass.flip);
      try {
        check();
        if (index < 3) report(Math.round((2 * index + 1) * 100 / 7));
        check();
        const next = await engine.encode(image, pass.codec);
        if (next === source || next === current) throw new PhotoError('failed');
        pending.add(next);
        if (current !== source) {
          engine.remove(current);
          pending.delete(current);
        }
        current = next;
        check();
        report(Math.round(Math.min(2 * index + 2, 7) * 100 / 7));
      } finally {
        engine.release(image);
      }
    }
    check();
    pending.delete(current);
    return current;
  } finally {
    pending.forEach(uri => engine.remove(uri));
  }
}

export async function publish(uri: string, legacy: boolean, permission: () => Promise<boolean>, save: (uri: string) => Promise<unknown>) {
  if (legacy && !(await permission())) throw new PhotoError('permission');
  await save(uri);
}
