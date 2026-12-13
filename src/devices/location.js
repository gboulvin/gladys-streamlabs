// -----------------------------------------------------------------------------
// Device type: STREAMLABS LOCATION (one home equipped with a flow meter).
// External id: the `locationId` given by the StreamLabs cloud, never the name.
// Read by polling (cloud has no push); the away switch is controllable.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { AWAY_MODES, fetchLocations, fetchUsage, setAwayMode } from '../streamlabs.js';

export const DEVICE_TYPE = 'streamlabs-location';
// Scene trigger key, declared in the manifest. Keys are forever.
export const AWAY_MODE_CHANGED_TRIGGER = 'away_mode_changed';

const logger = createLogger({ name: DEVICE_TYPE });

export const FEATURE = {
  DAILY: 'daily_usage',
  MONTHLY: 'monthly_usage',
  YEARLY: 'yearly_usage',
  AWAY: 'away_mode',
};

// Locations seen so far (id -> { id, name, awayMode }), refreshed by every
// scan and poll. The widget reads it; `lastModes` remembers the away mode we
// know, to fire the trigger only on a real change.
export const knownLocations = new Map();
const lastModes = new Map();

export function resetState() {
  knownLocations.clear();
  lastModes.clear();
}

/** Platform id of a device, read back from its external_id. */
export function locationIdOf(device) {
  return device.external_id.split(':').slice(3).join(':');
}

export function deviceExternalId(gladys, locationId) {
  return gladys.externalIds(DEVICE_TYPE, locationId).device;
}

const usageFeature = (ids, key, name) => ({
  name,
  external_id: ids.feature(key),
  category: DEVICE_FEATURE_CATEGORIES.VOLUME_SENSOR,
  type: DEVICE_FEATURE_TYPES.VOLUME_SENSOR.DECIMAL,
  unit: DEVICE_FEATURE_UNITS.LITER,
  min: 0,
  max: 100_000_000,
  read_only: true,
  has_feedback: false,
  keep_history: true,
});

export function buildDevice(gladys, location) {
  const ids = gladys.externalIds(DEVICE_TYPE, location.id);
  return {
    name: `StreamLabs ${location.name}`,
    external_id: ids.device,
    // Polled once a minute at most; the user's interval is applied by createPoller.
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      usageFeature(ids, FEATURE.DAILY, 'Daily water usage'),
      usageFeature(ids, FEATURE.MONTHLY, 'Monthly water usage'),
      usageFeature(ids, FEATURE.YEARLY, 'Yearly water usage'),
      {
        name: 'Away mode',
        external_id: ids.feature(FEATURE.AWAY),
        category: DEVICE_FEATURE_CATEGORIES.SWITCH,
        type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
        min: 0,
        max: 1,
        read_only: false,
        has_feedback: true,
        keep_history: true,
      },
    ],
  };
}

/** Discovery: one device per location of the account. */
export async function discoverDevices(gladys, config) {
  const locations = await fetchLocations(config);
  for (const location of locations) {
    knownLocations.set(location.id, location);
  }
  return locations.map((location) => buildDevice(gladys, location));
}

/** Read the usage and the away mode of one device, publish, fire the trigger. */
export async function pollLocation(gladys, device, config) {
  const locationId = locationIdOf(device);
  const ids = gladys.externalIds(DEVICE_TYPE, locationId);
  const [locations, usage] = await Promise.all([
    fetchLocations(config),
    fetchUsage(config, locationId),
  ]);
  for (const location of locations) {
    knownLocations.set(location.id, location);
  }
  const location = locations.find((candidate) => candidate.id === locationId);
  const states = [
    { device_feature_external_id: ids.feature(FEATURE.DAILY), state: usage.daily },
    { device_feature_external_id: ids.feature(FEATURE.MONTHLY), state: usage.monthly },
    { device_feature_external_id: ids.feature(FEATURE.YEARLY), state: usage.yearly },
  ];
  if (location) {
    states.push({
      device_feature_external_id: ids.feature(FEATURE.AWAY),
      state: location.awayMode === AWAY_MODES.AWAY ? 1 : 0,
    });
  }
  await gladys.publishStates(states);
  if (location) {
    await notifyModeChange(gladys, location);
  }
  return { usage, location };
}

// One event per TRANSITION, never on the first read (nothing changed yet).
async function notifyModeChange(gladys, location) {
  const previous = lastModes.get(location.id);
  lastModes.set(location.id, location.awayMode);
  if (previous === undefined || previous === location.awayMode) {
    return;
  }
  logger.info(`Away mode of ${location.id} changed: ${previous} -> ${location.awayMode}`);
  await gladys.publishSceneEvent(AWAY_MODE_CHANGED_TRIGGER, {
    device: deviceExternalId(gladys, location.id),
    mode: location.awayMode,
    location: location.name,
  });
}

/**
 * Change the away mode on the cloud and publish the new state. The mode is
 * remembered as known so the poll does not fire the trigger for OUR change:
 * a scene action must never fire the event that could trigger itself.
 */
export async function changeAwayMode(gladys, config, locationId, mode) {
  await setAwayMode(config, locationId, mode);
  lastModes.set(locationId, mode);
  const known = knownLocations.get(locationId);
  if (known) {
    knownLocations.set(locationId, { ...known, awayMode: mode });
  }
  const ids = gladys.externalIds(DEVICE_TYPE, locationId);
  await gladys.publishState(ids.feature(FEATURE.AWAY), mode === AWAY_MODES.AWAY ? 1 : 0);
}

/** onSetValue of the away switch. */
export async function onSetValue(gladys, { device, feature, value, config }) {
  if (!feature.external_id.endsWith(`:${FEATURE.AWAY}`)) {
    throw new Error(`Feature ${feature.external_id} is read-only`);
  }
  await changeAwayMode(
    gladys,
    config,
    locationIdOf(device),
    value === 1 ? AWAY_MODES.AWAY : AWAY_MODES.HOME,
  );
}
