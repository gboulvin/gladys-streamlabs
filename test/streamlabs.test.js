import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  AWAY_MODES,
  fetchLocations,
  fetchUsage,
  gallonsToLiters,
  setAwayMode,
} from '../src/streamlabs.js';

const config = { api_key: 'secret-key' };

// Never touches the network: fetch is replaced for the test.
function mockFetch(t, handler) {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push({ url, init });
    return handler(url, init);
  });
  return calls;
}
const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });

test('gallonsToLiters converts US gallons', () => {
  assert.equal(gallonsToLiters(1), 3.8);
  assert.equal(gallonsToLiters(100), 378.5);
});

test('fetchLocations maps the API payload and sends the bearer key', async (t) => {
  const calls = mockFetch(t, () =>
    json({
      locations: [{ locationId: 'abc', name: 'House', homeAway: 'away' }, { locationId: 'd' }],
    }),
  );
  const locations = await fetchLocations(config);
  assert.deepEqual(locations, [
    { id: 'abc', name: 'House', awayMode: 'away' },
    { id: 'd', name: 'd', awayMode: 'home' },
  ]);
  assert.equal(calls[0].init.headers.Authorization, 'Bearer secret-key');
});

test('fetchUsage returns liters', async (t) => {
  mockFetch(t, () => json({ today: 10, thisMonth: 100, thisYear: 1000 }));
  assert.deepEqual(await fetchUsage(config, 'abc'), {
    daily: 37.9,
    monthly: 378.5,
    yearly: 3785.4,
  });
});

test('setAwayMode PUTs homeAway and rejects an invalid mode', async (t) => {
  const calls = mockFetch(t, () => json({}));
  await setAwayMode(config, 'abc', AWAY_MODES.AWAY);
  assert.equal(calls[0].init.method, 'PUT');
  assert.equal(calls[0].init.body, '{"homeAway":"away"}');
  await assert.rejects(setAwayMode(config, 'abc', 'sleep'), /Invalid away mode/);
});

test('an HTTP error does not leak the key', async (t) => {
  mockFetch(t, () => json({}, 401));
  await assert.rejects(fetchLocations(config), (err) => {
    assert.match(err.message, /401/);
    assert.ok(!err.message.includes('secret-key'));
    return true;
  });
});

test('no API key fails before any request', async (t) => {
  const calls = mockFetch(t, () => json({}));
  await assert.rejects(fetchLocations({ api_key: '' }), /No StreamLabs API key/);
  assert.equal(calls.length, 0);
});
