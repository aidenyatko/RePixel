import test from 'node:test';
import assert from 'node:assert/strict';
import { splashDelay } from '../src/splash.ts';

test('cold start waits for the logo, full visible interval and language readiness', () => {
  assert.equal(splashDelay(null, 5000, true), null);
  assert.equal(splashDelay(5000, 5000, true), 1500);
  assert.equal(splashDelay(5000, 6499, true), 1);
  assert.equal(splashDelay(5000, 6500, true), 0);
  assert.equal(splashDelay(5000, 7000, false), null);
  assert.equal(splashDelay(5000, 8000, true), 0);
});
