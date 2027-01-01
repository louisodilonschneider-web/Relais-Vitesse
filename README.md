# Relais vitesse

Site de suivi d'une séquence de relais vitesse au collège : appel, binômes et groupes, courses en plots, contrats de couleur, kiosque élève, vidéo des transmissions, évaluation, installation et déroulé.

Source pédagogique : « Transmettre à pleine vitesse dans une zone mobile. Le pari de la marque humaine » (T. Fabre, L.-O. Schneider).

## Mise en ligne
Déposer tous les fichiers à la racine du dépôt, puis Settings > Pages > Deploy from a branch > main. La caméra et le mode hors ligne demandent une adresse https, celle de GitHub Pages convient. À chaque mise à jour, changer `relaisV-01` dans `sw.js`.

## Données
Ce dépôt ne contient et ne doit contenir **aucune donnée d'élève**. Prénoms, initiales, performances et vidéos restent dans le navigateur de l'appareil. Ne jamais déposer ici un fichier `relais-vitesse-….json`. Le code du kiosque évite les erreurs, il ne chiffre rien.

## Fichiers
`core.js` règles et calculs, `ui.js` écrans, `media.js` chrono et vidéo, `contenu.js` textes de la séquence, `sync.js` synchronisation facultative, `sw.js` mode hors ligne.

## Ancien site
« Sprint EPS » (mai 2026) reste accessible dans `ancien/`.
