import { test } from 'node:test';
import assert from 'node:assert/strict';
import { heatOf, heatWord, volumeOf } from '../src/heat.js';
import { onRequestGet } from '../functions/api/volume.js';

test('heat runs from cold to blazing on a fixed scale', () => {
  assert.equal(heatOf(null), null);
  assert.equal(heatOf(0), 0);
  assert.equal(heatOf(10), 0);
  assert.ok(Math.abs(heatOf(100) - 1 / 3) < 1e-9);
  assert.equal(heatOf(10000), 1);
  assert.equal(heatOf(5e6), 1);
  assert.deepEqual([null, 0, 50, 500, 5000, 50000].map(heatWord), ['Not known', 'Cold', 'Cool', 'Warm', 'Hot', 'Blazing']);
});

test('a planet adds up its pools once each, and unknown is not zero', () => {
  const v = { a: 100, b: 0 };
  assert.equal(volumeOf([{ pair: 'a' }, { pair: 'a' }, { pair: 'b' }, { pair: 'elsewhere' }], v), 100);
  assert.equal(volumeOf([{ pair: 'b' }], v), 0);
  assert.equal(volumeOf([{ pair: 'elsewhere' }, { pair: null }], v), null);
  assert.equal(volumeOf([{ pair: 'constructor' }], v), null);
  assert.equal(volumeOf([{ pair: 'a' }], null), null);
});

test('the volume function passes on only addresses and dollars, and fails cleanly', async () => {
  const real = globalThis.fetch;
  const answer = (json, ok = true) => { globalThis.fetch = async () => ({ ok, status: ok ? 200 : 500, json: async () => json }); };
  try {
    answer({ result: { data: { json: [{ chainId: 'phoenix-1', poolAddress: 'terra1a', dayVolumeUsd: 12.3456, name: 'x' }, { chainId: 'phoenix-1', poolAddress: 'terra1b', dayVolumeUsd: null }, { chainId: 'neutron-1', poolAddress: 'n', dayVolumeUsd: 5 }] } } });
    const res = await onRequestGet();
    assert.equal(res.status, 200);
    assert.deepEqual((await res.json()).pools, { terra1a: 12.35 });
    answer({}, false);
    assert.equal((await onRequestGet()).status, 502);
    answer({ result: { data: { json: [] } } });
    assert.equal((await onRequestGet()).status, 502);
  } finally { globalThis.fetch = real; }
});
