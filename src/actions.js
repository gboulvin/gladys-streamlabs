// Manifest `actions`: buttons of the Configuration screen. The resolved
// message is shown under the button (multi-language object).

import { fetchLocations } from './streamlabs.js';

export const ACTIONS = {
  async test_connection(gladys, { config }) {
    const locations = await fetchLocations(config);
    const n = locations.length;
    return {
      en: `StreamLabs cloud OK: ${n} location(s) found.`,
      fr: `Cloud StreamLabs OK : ${n} emplacement(s) trouvé(s).`,
      de: `StreamLabs-Cloud OK: ${n} Standort(e) gefunden.`,
      es: `Nube StreamLabs OK: ${n} ubicación(es) encontrada(s).`,
    };
  },
};
