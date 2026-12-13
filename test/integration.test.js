import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { ACTIONS } from '../src/actions.js';
import { DEFAULT_CONFIG, normalizeConfig } from '../src/config.js';
import { createPoller, discoverDevices } from '../src/devices/index.js';
import {
  AWAY_MODE_CHANGED_TRIGGER,
  FEATURE,
  onSetValue,
  resetState,
} from '../src/devices/location.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { WIDGETS, refreshWidgets } from '../src/widgets.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ api_key: ' key ' });
const json = (body) => ({ ok: true, status: 200, json: async () => body });

// Fake cloud: one location, whose away mode and usage the tests can change.
let cloud;
beforeEach((t) => {
  resetState();
  cloud = { homeAway: 'home', puts: [] };
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (init.method === 'PUT') {
      cloud.homeAway = JSON.parse(init.body).homeAway;
      cloud.puts.push(url);
      return json({});
    }
    if (String(url).endsWith('/summary'))
      return json({ today: 10, thisMonth: 100, thisYear: 1000 });
    return json({ locations: [{ locationId: 'loc1', name: 'House', homeAway: cloud.homeAway }] });
  });
});

const keysOf = (list) => (list ?? []).map((e) => e.key);

test('normalizeConfig trims the key and coerces the interval', () => {
  assert.equal(config.api_key, 'key');
  assert.equal(normalizeConfig({ poll_frequency: '600' }).poll_frequency, 600);
  assert.deepEqual(normalizeConfig(), { ...DEFAULT_CONFIG, api_key: '' });
});

test('discovery publishes one valid device per location, with every feature column', async () => {
  const gladys = createFakeGladys();
  const devices = await discoverDevices(gladys, config);
  await gladys.publishDiscoveredDevices(devices);
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  assert.equal(devices[0].external_id, gladys.externalIds('streamlabs-location', 'loc1').device);
  for (const f of devices[0].features) {
    for (const column of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(f[column], undefined, `${f.external_id} lacks ${column}`);
    }
  }
});

test('a poll publishes the usage in liters and the away state', async () => {
  const gladys = createFakeGladys();
  const [device] = await discoverDevices(gladys, config);
  const poll = createPoller();
  assert.equal(await poll(gladys, device, config), true);
  assert.equal(await poll(gladys, device, config), false, 'second poll is not due');
  const ids = gladys.externalIds('streamlabs-location', 'loc1');
  const state = (key) =>
    gladys.fake.states.find((s) => s.device_feature_external_id === ids.feature(key)).state;
  assert.equal(state(FEATURE.DAILY), 37.9);
  assert.equal(state(FEATURE.AWAY), 0);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'first read fires nothing');
});

test('away_mode_changed fires once per change observed by the poll, with declared keys', async () => {
  const gladys = createFakeGladys();
  const [device] = await discoverDevices(gladys, config);
  const poll = createPoller();
  await poll(gladys, device, { ...config, poll_frequency: 0 });
  cloud.homeAway = 'away'; // changed from the StreamLabs app
  await poll(gladys, device, { ...config, poll_frequency: 0 });
  await poll(gladys, device, { ...config, poll_frequency: 0 });
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const [{ key, data }] = gladys.fake.sceneEvents;
  assert.equal(key, AWAY_MODE_CHANGED_TRIGGER);
  const trigger = manifest.scene_triggers.find((x) => x.key === key);
  const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
  for (const k of Object.keys(data)) assert.ok(declared.includes(k), `${k} is not declared`);
  assert.equal(data.device, device.external_id);
  assert.equal(data.mode, 'away');
});

test('onSetValue switches the away mode without firing the trigger', async () => {
  const gladys = createFakeGladys();
  const [device] = await discoverDevices(gladys, config);
  const poll = createPoller();
  await poll(gladys, device, { ...config, poll_frequency: 0 });
  const feature = device.features.find((f) => f.external_id.endsWith(FEATURE.AWAY));
  await onSetValue(gladys, { device, feature, value: 1, config });
  assert.equal(cloud.homeAway, 'away');
  await poll(gladys, device, { ...config, poll_frequency: 0 });
  assert.equal(gladys.fake.sceneEvents.length, 0, 'our own change must not loop');
  await assert.rejects(
    onSetValue(gladys, { device, feature: device.features[0], value: 1, config }),
    /read-only/,
  );
});

test('scene actions return declared outputs', async () => {
  const gladys = createFakeGladys();
  const device = gladys.externalIds('streamlabs-location', 'loc1').device;
  const set = await SCENE_ACTIONS.set_away_mode(gladys, {
    fields: { device, mode: 'away' },
    config,
  });
  assert.deepEqual(set, { mode: 'away' });
  assert.equal(cloud.homeAway, 'away');
  const refreshed = await SCENE_ACTIONS.refresh_usage(gladys, { fields: { device }, config });
  assert.deepEqual(refreshed, { daily_liters: 37.9, monthly_liters: 378.5 });
  for (const [name, outputs] of [
    ['set_away_mode', set],
    ['refresh_usage', refreshed],
  ]) {
    const declared = keysOf(manifest.scene_actions.find((a) => a.key === name).outputs);
    for (const k of Object.keys(outputs)) assert.ok(declared.includes(k));
  }
});

test('the test_connection action counts the locations', async () => {
  const message = await ACTIONS.test_connection(createFakeGladys(), { config });
  assert.match(message.en, /1 location/);
  assert.ok(message.fr && message.de && message.es);
});

test('the widget content is valid, live and its button toggles the away mode', async () => {
  const gladys = createFakeGladys();
  const widget = WIDGETS.water_usage;
  const empty = await widget.get(gladys, { settings: {}, config: normalizeConfig() });
  assert.deepEqual(validateWidgetContent(empty), []);
  const content = await widget.get(gladys, { settings: {}, config });
  assert.deepEqual(validateWidgetContent(content), []);
  const [device] = await discoverDevices(gladys, config);
  const featureIds = new Set(device.features.map((f) => f.external_id));
  for (const tile of content.components.filter((c) => c.device_feature)) {
    assert.ok(featureIds.has(tile.device_feature));
  }
  const { action } = content.components.find((c) => c.type === 'button');
  const toast = await widget.action(gladys, {
    actionKey: action.key,
    params: action.params,
    config,
  });
  assert.ok(toast.en.length <= 200);
  assert.equal(cloud.homeAway, 'away');
  await assert.rejects(
    widget.action(gladys, { actionKey: 'nope', params: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
