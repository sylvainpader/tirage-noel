# La roue de Noël

Tirage de Secret Santa en français. Chaque personne offre et reçoit un cadeau. Les couples sont exclus dans les deux sens.

Renseigner les participants et les couples, ou ouvrir un lien préparé par l’organisateur. La roue révèle une attribution par tour. Le récapitulatif est disponible à la fin. Le tirage se déroule sur un appareil partagé et sa progression est sauvegardée dans le navigateur si le stockage local est disponible.

Pour préremplir un lien, ajouter un fragment comme `#p=Camille,Alex,Charlie,Sam&c=0-1`. Les prénoms doivent être encodés pour une URL et les couples sont représentés par les indices des participants à partir de zéro, séparés par des virgules.

## Développement

Node.js 24 et pnpm. Exécuter `pnpm install`, puis `pnpm dev`, `pnpm test`, `pnpm lint`, `pnpm format` ou `pnpm build`. Le site statique est généré dans `dist/`.

La version instrumentale de Jingle Bells démarre à l’ouverture si le navigateur autorise la lecture automatique. Le bouton musique permet de la lancer ou de la couper.

## Tirage partagé sur Messenger

Créer le tirage Messenger une seule fois. Partager le lien commun dans le groupe et transmettre le code de chaque personne en privé. Le lien transporte les attributions chiffrées, et chaque code déchiffre uniquement le résultat associé. La roue révèle la même attribution à chaque ouverture sur n’importe quel appareil. Le lien et les codes restent disponibles dans le navigateur de l’organisateur si le stockage local est autorisé.
