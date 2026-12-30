import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { classify, validateSize, runPipeline, publish } from '../src/processing/core.ts';
import { deviceLanguage, supported } from '../src/i18n/locale.ts';

function fixture() {
  const files = new Set(['my-png-example.jpg']);
  const trace = [];
  const progress = [];
  const controller = new AbortController();
  let count = 0;
  let live = 0;
  const engine = {
    async flip(uri, axis) {
      assert.ok(files.has(uri));
      trace.push(axis);
      live++;
      return { uri };
    },
    async encode(image, codec) {
      assert.equal(live, 1);
      assert.ok(files.has(image.uri));
      trace.push(codec);
      const uri = ++count + '.' + codec;
      files.add(uri);
      return uri;
    },
    release() { live--; },
    remove(uri) { assert.ok(files.delete(uri)); },
  };
  const run = () => runPipeline('my-png-example.jpg', engine, controller.signal, n => progress.push(n));
  return { files, trace, progress, controller, engine, run, live: () => live };
}

test('run and publish in order, regardless of misleading input name', async () => {
  const job = fixture();
  const result = await job.run();
  assert.deepEqual(job.trace, ['horizontal','jpeg','horizontal','webp','vertical','png','vertical','png']);
  assert.deepEqual(job.progress, [14,29,43,57,71,86,100]);
  assert.deepEqual([...job.files], ['my-png-example.jpg','4.png']);
  assert.equal(job.live(), 0);
  const gallery = [];
  await publish(result, false, () => assert.fail(), async uri => gallery.push(uri));
  assert.deepEqual(gallery, ['4.png']);
});

for (const method of ['flip','encode']) {
  for (const n of [1,2,3,4]) {
    for (const cause of ['cancel', 'error']) {
      test(cause + ' during ' + method + ' ' + n, async () => {
        const job = fixture();
        const original = job.engine[method];
        let index = 0;
        job.engine[method] = async (...args) => {
          if (++index === n) {
            if (cause === 'error') throw new Error('ENOSPC');
            job.controller.abort();
          }
          return original(...args);
        };
        await assert.rejects(job.run(), e => classify(e) === (cause === 'error' ? 'disk' : 'cancelled'));
        assert.deepEqual([...job.files], ['my-png-example.jpg']);
        assert.equal(job.live(), 0);
        assert.ok(!job.progress.includes(100));
      });
    }
  }
}

test('refused permission prevents publication', async () => {
  await assert.rejects(publish('image', true, async () => false, () => assert.fail()), {kind:'permission'});
});
test('legacy grant publishes once', async () => {
  let count = 0;
  await publish('image', true, async () => true, async () => ++count);
  assert.equal(count, 1);
});
test('size and disk boundaries', () => {
  validateSize(4000,4000,200000000);
  for (const [w,h,free,kind] of [[0,20,1,'invalid'],[4001,4000,1,'tooLarge'],[8193,1,1,'tooLarge'],[4000,3000,0,'disk']]) {
    assert.throws(() => validateSize(w,h,free), {kind});
  }
});
test('diagnostics', () => {
  for (const [error,kind] of Object.entries({ENOMEM:'memory',ENOENT:'missing',EACCES:'permission',corrupt:'invalid',unsupported:'unsupported',unknown:'failed'})) {
    assert.equal(classify(new Error(error)),kind);
  }
});
test('locale selection and translation parity', () => {
  for (const code of ['en','uk','ru']) assert.equal(deviceLanguage(code),code);
  for (const code of ['de',null,undefined,'ua']) {
    assert.equal(supported(code),false);
    assert.equal(deviceLanguage(code),'en');
  }
  const dictionaries = ['en','ru','uk'].map(code => JSON.parse(readFileSync('src/i18n/'+code+'.json','utf8')));
  for (const dict of dictionaries) {
    assert.deepEqual(Object.keys(dict).sort(),Object.keys(dictionaries[0]).sort());
    assert.ok(Object.values(dict).every(value => value.trim()));
  }
});

import { crc32, deflateSync } from 'node:zlib';
import { pngRanges } from '../src/processing/pngPrivacy.ts';

function chunk(type, data = Buffer.alloc(0)) {
  const bytes = Buffer.alloc(data.length + 12);
  bytes.writeUInt32BE(data.length);
  bytes.write(type, 4);
  data.copy(bytes, 8);
  bytes.writeUInt32BE(crc32(bytes.subarray(4, -4)), bytes.length - 4);
  return bytes;
}

const header = Buffer.concat([
  Buffer.from('89504e470d0a1a0a', 'hex'),
  chunk('IHDR', Buffer.from('00000001000000010802000000', 'hex')),
  chunk('sRGB', Buffer.of(0)),
]);
const pixels = chunk('IDAT', deflateSync(Buffer.of(0, 255, 128, 64)));
const end = chunk('IEND');
const clean = Buffer.concat([header, pixels, end]);

async function filterPng(input) {
  const ranges = await pngRanges(input.length, async (start, size) => {
    assert.ok(size <= 16);
    return input.subarray(start, start + size);
  });
  return Buffer.concat(ranges.map(({ start, end }) => input.subarray(start, end)));
}

test('PNG export preserves pixels and color while dropping private ancillary chunks', async () => {
  const input = Buffer.concat([
    header, chunk('eXIf', Buffer.from('GPSLatitude 51.5')),
    chunk('iTXt', Buffer.from('XML:com.adobe.xmp\0\0\0\0\0<xmp>owner</xmp>')),
    chunk('zTXt', Buffer.alloc(8 * 1024 * 1024)), pixels,
    chunk('tEXt', Buffer.from('Comment\0private')), chunk('vpAg', Buffer.from('owner')), end,
  ]);
  const original = Buffer.from(input);
  assert.deepEqual(await filterPng(input), clean);
  assert.deepEqual(input, original);
  assert.deepEqual(await filterPng(clean), clean);
});

test('PNG export rejects truncation, missing data, critical extensions and trailing bytes', async () => {
  for (const input of [Buffer.alloc(8), clean.subarray(0, -1), Buffer.concat([header, end]),
    Buffer.concat([header, chunk('ABCD'), pixels, end]), Buffer.concat([clean, Buffer.of(1)])]) {
    await assert.rejects(filterPng(input), /invalid image/);
  }
});

test('photo picker explains the PNG output and enforced size limits in each language', () => {
  for (const code of ['en', 'ru', 'uk']) {
    const t = JSON.parse(readFileSync('src/i18n/' + code + '.json', 'utf8'));
    for (const key of ['intro', 'start', 'ready', 'saved']) assert.match(t[key], /PNG/);
    assert.match(t.formats, /16.*8192/);
    assert.notEqual(t.ready, t.saved);
  }
});
