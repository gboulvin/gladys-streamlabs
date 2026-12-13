# StreamLabs

StreamLabs-Wasserzähler: Tages-, Monats- und Jahresverbrauch sowie Abwesenheitsmodus jedes Zuhauses.

## Installation

Öffnen Sie in Gladys **Integrationen** und den Store für externe Integrationen, suchen Sie **StreamLabs** und klicken Sie auf **Installieren**. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Erstellen Sie in Ihrem StreamLabs-Konto einen API-Schlüssel, fügen Sie ihn in das Feld **API-Schlüssel** der Integration ein und speichern Sie. Mit **StreamLabs-Verbindung testen** prüfen Sie ihn. Das Aktualisierungsintervall (60 s bis 1 h, standardmäßig 5 Min.) legt fest, wie oft der Verbrauch aus der StreamLabs-Cloud gelesen wird.

## Verwendung

Suchen Sie nach Geräten: Jedes Zuhause (Standort) Ihres Kontos wird ein Gerät mit Tages-, Monats- und Jahresverbrauch in Litern (die StreamLabs-API liefert Gallonen, automatisch umgerechnet) und einem Schalter **Abwesenheitsmodus**, der die Leckageüberwachung scharf schaltet. Die Integration benötigt Internet: alles läuft über die StreamLabs-Cloud.

## Szenen und Dashboards

- Auslöser **Abwesenheitsmodus geändert**: wird ausgelöst, wenn sich der Modus eines Zuhauses ändert (Filter Zuhause und Modus; Variablen `mode`, `location`).
- Aktion **Abwesenheitsmodus setzen**: schaltet ein Zuhause auf anwesend oder abwesend.
- Aktion **Wasserverbrauch aktualisieren**: liest den Verbrauch sofort (Ausgaben: Liter heute und diesen Monat).
- Widget **Wasserverbrauch**: Tages- und Monatsverbrauch live, Modus jedes Zuhauses und eine Schaltfläche zum Umschalten.

## Hilfe

Fragen oder Probleme? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-streamlabs/issues).
