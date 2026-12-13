// Entry point: wires the SDK (handlers registered BEFORE connect()) to the
// StreamLabs device, scene actions and widget. No business logic here.
// Environment (GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN,
// GLADYS_INTEGRATION_SELECTOR) is read by the SDK itself.

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { ACTIONS } from './src/actions.js';
import { normalizeConfig } from './src/config.js';
import { createPoller, discoverDevices, isLocationDevice } from './src/devices/index.js';
import { onSetValue } from './src/devices/location.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

const NOT_CONFIGURED = {
  en: 'Enter your StreamLabs API key in the configuration.',
  fr: "Saisissez votre clé d'API StreamLabs dans la configuration.",
  de: 'Tragen Sie Ihren StreamLabs-API-Schlüssel in der Konfiguration ein.',
  es: 'Introduzca su clave API de StreamLabs en la configuración.',
};

// Publish the locations of the account as discoverable devices. Without a key
// there is nothing to ask the cloud: publish nothing and say why.
async function publishDevices() {
  if (!config.api_key) {
    await gladys.setConnectionStatus(false, NOT_CONFIGURED);
    return;
  }
  try {
    await gladys.publishDiscoveredDevices(await discoverDevices(gladys, config));
    await gladys.setConnectionStatus(true);
  } catch (err) {
    logger.error('Discovery failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'The StreamLabs cloud refused the request: check the API key.',
        fr: "Le cloud StreamLabs a refusé la requête : vérifiez la clé d'API.",
        de: 'Die StreamLabs-Cloud hat die Anfrage abgelehnt: API-Schlüssel prüfen.',
        es: 'La nube de StreamLabs rechazó la solicitud: compruebe la clave API.',
      })
      .catch(() => {});
  }
}

gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  await publishDevices();
});

// The only controllable feature is the away mode switch.
gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  if (!isLocationDevice(gladys, device)) {
    throw new Error(`No command handler for ${device.external_id}`);
  }
  await onSetValue(gladys, { device, feature, value, config });
});

// Gladys polls once a minute; the poller applies the user's refresh interval.
const pollDevice = createPoller();
gladys.onPoll(async (device) => {
  if (!(await pollDevice(gladys, device, config))) {
    logger.debug(`onPoll skipped for ${device.external_id}`);
  }
});

// Manifest actions: buttons of the Configuration screen.
for (const [actionKey, handler] of Object.entries(ACTIONS)) {
  gladys.onAction(actionKey, (fields) => handler(gladys, { fields, config }));
}

// Scene actions (manifest `scene_actions`). The scene trigger needs no
// handler: the poll fires it with publishSceneEvent.
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, config }));
}

// Dashboard widgets (manifest `widgets`).
for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config }));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, config }),
    );
  }
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await publishDevices();
  refreshWidgets(gladys);
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await publishDevices();
    refreshWidgets(gladys);
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'Initialization failed, check the integration logs.',
        fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
        de: 'Initialisierung fehlgeschlagen, siehe Logs der Integration.',
        es: 'La inicialización falló, consulte los registros de la integración.',
      })
      .catch(() => {});
  }
});

// The SDK disconnects cleanly and exits with code 0 on SIGTERM/SIGINT.
gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the StreamLabs integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
