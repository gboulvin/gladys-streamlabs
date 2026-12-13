// Client of the StreamLabs Water cloud API (the one the Home Assistant
// "streamlabswater" integration uses). The API speaks US gallons: values are
// converted to liters here, once, so the rest of the code only sees liters.

const BASE_URL = 'https://api.streamlabswater.com/v1';
const LITERS_PER_GALLON = 3.785411784;
const TIMEOUT_MS = 10_000;

export const AWAY_MODES = { HOME: 'home', AWAY: 'away' };

export function gallonsToLiters(gallons) {
  return Math.round(Number(gallons) * LITERS_PER_GALLON * 10) / 10;
}

async function request(config, method, path, body) {
  if (!config.api_key) {
    throw new Error('No StreamLabs API key configured');
  }
  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${config.api_key}`,
      'Content-Type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    // Status only: never echo headers or the key.
    throw new Error(`StreamLabs API answered HTTP ${response.status}`);
  }
  return response.json();
}

/** The locations (homes) of the account: `{ id, name, awayMode }`. */
export async function fetchLocations(config) {
  const data = await request(config, 'GET', '/locations');
  return (data.locations ?? []).map((location) => ({
    id: String(location.locationId),
    name: location.name || String(location.locationId),
    awayMode: location.homeAway === AWAY_MODES.AWAY ? AWAY_MODES.AWAY : AWAY_MODES.HOME,
  }));
}

/** Water used today / this month / this year, in liters. */
export async function fetchUsage(config, locationId) {
  const data = await request(
    config,
    'GET',
    `/locations/${encodeURIComponent(locationId)}/readings/water-usage/summary`,
  );
  return {
    daily: gallonsToLiters(data.today ?? 0),
    monthly: gallonsToLiters(data.thisMonth ?? 0),
    yearly: gallonsToLiters(data.thisYear ?? 0),
  };
}

/** Switch a location between "home" and "away" (the leak-watch mode). */
export async function setAwayMode(config, locationId, mode) {
  if (!Object.values(AWAY_MODES).includes(mode)) {
    throw new Error(`Invalid away mode: ${mode}`);
  }
  await request(config, 'PUT', `/locations/${encodeURIComponent(locationId)}`, { homeAway: mode });
}
