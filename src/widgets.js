// -----------------------------------------------------------------------------
// Dashboard widget `water_usage`: live daily / monthly usage tiles of the first
// location, the away mode of every location, and a button to toggle it.
// `params` of a button are declared here and sent back as-is.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURE, changeAwayMode, deviceExternalId, knownLocations } from './devices/location.js';
import { DEVICE_TYPE } from './devices/location.js';
import { AWAY_MODES, fetchLocations } from './streamlabs.js';

const logger = createLogger({ name: 'widgets' });

export const WATER_USAGE_WIDGET = 'water_usage';
const ACTIONS = { TOGGLE_AWAY: 'toggle_away' };

const MODE_LABELS = {
  [AWAY_MODES.HOME]: { en: 'Home', fr: 'Présent', de: 'Zuhause', es: 'En casa' },
  [AWAY_MODES.AWAY]: { en: 'Away', fr: 'Absent', de: 'Abwesend', es: 'Ausente' },
};

const NO_LOCATION = {
  en: 'No StreamLabs location yet: enter your API key and scan for devices.',
  fr: "Aucun emplacement StreamLabs : saisissez la clé d'API puis lancez la recherche d'appareils.",
  de: 'Noch kein StreamLabs-Standort: API-Schlüssel eintragen und nach Geräten suchen.',
  es: 'Aún no hay ubicación StreamLabs: introduzca la clave API y busque dispositivos.',
};

export const WIDGETS = {
  [WATER_USAGE_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${WATER_USAGE_WIDGET}`);
      if (knownLocations.size === 0 && config.api_key) {
        // Cold start: the poll has not run yet.
        for (const location of await fetchLocations(config).catch(() => [])) {
          knownLocations.set(location.id, location);
        }
      }
      const locations = [...knownLocations.values()];
      if (locations.length === 0) {
        return { ttl_seconds: 300, components: [{ type: 'text', text: NO_LOCATION }] };
      }
      const [first] = locations;
      const ids = gladys.externalIds(DEVICE_TYPE, first.id);
      const components = [
        {
          type: 'value',
          label: { en: 'Today', fr: "Aujourd'hui", de: 'Heute', es: 'Hoy' },
          icon: 'droplet',
          device_feature: ids.feature(FEATURE.DAILY),
        },
        {
          type: 'value',
          label: { en: 'This month', fr: 'Ce mois-ci', de: 'Dieser Monat', es: 'Este mes' },
          icon: 'calendar',
          device_feature: ids.feature(FEATURE.MONTHLY),
        },
        {
          type: 'status',
          items: locations.slice(0, 10).map((location) => ({
            label: location.name,
            icon: 'home',
            value: MODE_LABELS[location.awayMode],
            color:
              location.awayMode === AWAY_MODES.AWAY ? WIDGET_COLORS.WARNING : WIDGET_COLORS.SUCCESS,
          })),
        },
        {
          type: 'button',
          label: {
            en: 'Toggle away mode',
            fr: 'Basculer le mode absent',
            de: 'Abwesenheit umschalten',
            es: 'Cambiar modo ausente',
          },
          icon: 'shield',
          style: 'secondary',
          action: {
            key: ACTIONS.TOGGLE_AWAY,
            params: { device: deviceExternalId(gladys, first.id) },
          },
        },
      ];
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, params, config }) {
      logger.info(`onWidgetAction <- ${WATER_USAGE_WIDGET}.${actionKey}`);
      if (actionKey !== ACTIONS.TOGGLE_AWAY) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      const locationId = params.device.split(':').slice(3).join(':');
      const current = knownLocations.get(locationId)?.awayMode ?? AWAY_MODES.HOME;
      const next = current === AWAY_MODES.AWAY ? AWAY_MODES.HOME : AWAY_MODES.AWAY;
      await changeAwayMode(gladys, config, locationId, next);
      return {
        en: `Away mode: ${MODE_LABELS[next].en}`,
        fr: `Mode : ${MODE_LABELS[next].fr}`,
        de: `Modus: ${MODE_LABELS[next].de}`,
        es: `Modo: ${MODE_LABELS[next].es}`,
      };
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
