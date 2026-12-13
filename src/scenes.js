// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`). Handlers receive the RESOLVED
// fields and return the declared scalar `outputs`. Throwing fails this action
// only. Never fire a scene event here: a scene bound to it would loop.
// The scene TRIGGER (away_mode_changed) is fired by the poll, see
// src/devices/location.js.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { changeAwayMode, locationIdOf, pollLocation } from './devices/location.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async set_away_mode(gladys, { fields, config }) {
    logger.info(`Scene action set_away_mode <- ${fields.device} = ${fields.mode}`);
    await changeAwayMode(gladys, config, locationIdOf({ external_id: fields.device }), fields.mode);
    return { mode: fields.mode };
  },

  async refresh_usage(gladys, { fields, config }) {
    logger.info(`Scene action refresh_usage <- ${fields.device}`);
    const { usage } = await pollLocation(gladys, { external_id: fields.device }, config);
    return { daily_liters: usage.daily, monthly_liters: usage.monthly };
  },
};
