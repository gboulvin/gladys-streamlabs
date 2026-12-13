// Dispatch helpers between the SDK handlers (index.js) and the location device.

import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { DEVICE_TYPE, discoverDevices, pollLocation } from './location.js';

export { discoverDevices, pollLocation };

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/** Whether the device belongs to this integration (external id of a location). */
export function isLocationDevice(gladys, device) {
  return device.external_id.startsWith(gladys.externalId(`${DEVICE_TYPE}:`));
}

/**
 * Create the `onPoll` dispatcher applying the user's refresh interval
 * (`poll_frequency`, seconds) on top of Gladys' once-a-minute poll.
 * Resolves `true` when the device was read, `false` when skipped. A read that
 * throws is retried at the next poll.
 */
export function createPoller() {
  const lastReads = new Map();
  return async function pollDevice(gladys, device, config) {
    if (!isLocationDevice(gladys, device)) {
      return false;
    }
    const now = Date.now();
    const lastRead = lastReads.get(device.external_id);
    if (
      lastRead !== undefined &&
      now - lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    await pollLocation(gladys, device, config);
    lastReads.set(device.external_id, now);
    return true;
  };
}
