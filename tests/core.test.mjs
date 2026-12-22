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

test('photo picker explains the PNG output and enforced size limits in each language', () => {
  for (const code of ['en', 'ru', 'uk']) {
    const t = JSON.parse(readFileSync('src/i18n/' + code + '.json', 'utf8'));
    for (const key of ['intro', 'start', 'ready', 'saved']) assert.match(t[key], /PNG/);
    assert.match(t.formats, /16.*8192/);
    assert.notEqual(t.ready, t.saved);
  }
});
