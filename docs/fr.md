# StreamLabs

Débitmètres d'eau StreamLabs : consommation du jour, du mois et de l'année, et mode absent de chaque logement.

## Installation

Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes, cherchez **StreamLabs** et cliquez sur **Installer**. Attendez le démarrage du conteneur.

## Configuration

Créez une clé d'API dans votre compte StreamLabs, collez-la dans le champ **Clé d'API** de l'intégration et enregistrez. Le bouton **Tester la connexion StreamLabs** la vérifie. L'intervalle de rafraîchissement (de 60 s à 1 h, 5 min par défaut) règle la fréquence de lecture de la consommation dans le cloud StreamLabs.

## Utilisation

Lancez la recherche d'appareils : chaque logement (emplacement) de votre compte devient un appareil avec sa consommation du jour, du mois et de l'année en litres (l'API StreamLabs donne des gallons, convertis pour vous) et un interrupteur **Mode absent** qui arme la surveillance des fuites. L'intégration a besoin d'Internet : tout passe par le cloud StreamLabs.

## Scènes et tableaux de bord

- Déclencheur **Mode absent modifié** : émis quand le mode d'un logement change (filtres logement et mode ; variables `mode`, `location`).
- Action **Régler le mode absent** : passe un logement en présent ou absent.
- Action **Rafraîchir la consommation d'eau** : lit la consommation maintenant (sorties : litres du jour et du mois).
- Widget **Consommation d'eau** : consommation du jour et du mois en direct, mode de chaque logement et bouton pour le basculer.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-streamlabs/issues).
