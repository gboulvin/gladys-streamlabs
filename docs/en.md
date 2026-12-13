# StreamLabs

StreamLabs water flow meters: daily, monthly and yearly usage, and the away mode of each home.

## Installation

In Gladys, open **Integrations**, then the external integrations store, search for **StreamLabs** and click **Install**. Wait for the container to start.

## Configuration

Create an API key in your StreamLabs account, paste it in the **API key** field of the integration and save. Use **Test the StreamLabs connection** to check it. The refresh interval (60 s to 1 h, 5 min by default) sets how often usage is read from the StreamLabs cloud.

## Usage

Scan for devices: each home (location) of your account becomes a device with its daily, monthly and yearly usage in liters (the StreamLabs API gives gallons, converted for you) and an **Away mode** switch that arms the leak watch. The integration needs the Internet: everything goes through the StreamLabs cloud.

## Scenes and dashboards

- Trigger **Away mode changed**: fired when the mode of a home changes (filter by home and mode; variables `mode`, `location`).
- Action **Set the away mode**: switch a home to home or away.
- Action **Refresh water usage**: read the usage now (outputs: liters today and this month).
- Widget **Water usage**: live daily and monthly usage, the mode of each home and a button to toggle it.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-streamlabs/issues).
