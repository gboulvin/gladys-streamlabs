// Integration configuration: filled in by the user in Gladys (manifest
// `config_schema`), normalized here so the rest of the code never sees
// `undefined`.

// Must stay consistent with the `default` values of the manifest.
// `api_key` is a secret with no default: never log it.
export const DEFAULT_CONFIG = {
  // Seconds between two reads of the water usage. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls (see createPoller).
  poll_frequency: 300,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    api_key: typeof raw.api_key === 'string' ? raw.api_key.trim() : '',
    poll_frequency: Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency),
  };
}
