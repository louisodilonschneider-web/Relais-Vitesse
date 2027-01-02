# Relais vitesse

Site de suivi d'une séquence de relais vitesse au collège : appel, binômes et groupes, courses en plots, contrats de couleur, kiosque élève, vidéo des transmissions, évaluation, installation et déroulé.

Source pédagogique : « Transmettre à pleine vitesse dans une zone mobile. Le pari de la marque humaine » (T. Fabre, L.-O. Schneider).

## Deux espaces
L'accueil est commun. L'**espace élèves** est ouvert à tous (adresse directe : ajouter `#eleves`) : vidéo, étapes, rôles, estimation de la note. L'**espace enseignant** demande le code du professeur, une fois par appareil. Sur une tablette, le **kiosque** s'ouvre dans chaque situation de la leçon (un échauffement, les courses seul, une zone, le passage évalué, les courses inversées) et n'affiche qu'elle : les groupes et son illustration. Deux tablettes peuvent montrer deux situations différentes. Le code est redemandé pour en sortir.

Pour changer la vidéo des élèves, remplacer `video/eleves.mp4`, `video/eleves.webp` (image) et `video/eleves.vtt` (sous-titres).

## Mise en ligne
Déposer tous les fichiers à la racine du dépôt, puis Settings > Pages > Deploy from a branch > main. La caméra et le mode hors ligne demandent une adresse https, celle de GitHub Pages convient. À chaque mise à jour, changer ensemble `relaisV-NN` dans `sw.js`, `?v=N` dans `index.html` et `VERSION` dans `core.js`.

## Une leçon
À la création, on coche ce qu'elle contient : échauffement, zones libre, rétrécie, signalée, régulée, passage évalué. Chaque case devient une pastille qui ouvre son volet. Échauffement : on touche les prénoms (arrêts pour les gammes, cinq couleurs pour le reste) et le critère « Échauffement » se remplit. Passage évalué : trois tentatives par binôme, notées au plot ou courues en course inversée (départs décalés, même arrivée). Elles nourrissent ensemble le record, le projet de groupe et les rencontres entre binômes, dont l'historique court sur la séquence. Deux bonus de 1 point : projet de groupe tenu, binôme qui a battu le plus de binômes.

## Données
Ce dépôt ne contient et ne doit contenir **aucune donnée d'élève**. Prénoms, initiales, performances et vidéos restent dans le navigateur de l'appareil. Ne jamais déposer ici un fichier `relais-vitesse-….json`. Le code du professeur arrête les curieux, il ne chiffre rien : la vraie protection est que les données restent sur l'appareil de l'enseignant, sauf s'il active le direct.

## Tablette et téléphone en direct
Éteint par défaut. Le professeur l'active sur un appareil, puis relie les autres avec un QR code. Les prénoms, l'initiale du nom, les performances et les notes passent alors par la base Firebase Realtime Database de l'enseignant (Europe), sous un chemin tiré d'un code aléatoire de 12 caractères qui n'est jamais dans ce dépôt. Les règles de la base exigent une connexion et interdisent de lister les codes. Les vidéos ne partent jamais. La configuration Firebase visible dans `sync.js` est publique par nature : elle ne donne accès à rien sans le code.

## Passer d'un appareil à l'autre par fichier
Bouton **Sauvegarde** de l'accueil enseignant : envoyer un fichier depuis un appareil, le recevoir sur l'autre, et inversement. Les données se complètent ; en cas de différence, la saisie la plus récente est gardée. Les vidéos ne sont pas dans le fichier.

## Fichiers
`core.js` règles et calculs, `ui.js` écrans de l'enseignant et du kiosque, `eleves.js` accueil, verrou et espace élèves, `media.js` chrono et vidéo, `contenu.js` textes de la séquence, `sauve.js` sauvegarde et échange par fichier, `lecon.js` contenu d'une leçon (échauffement, zones, passage évalué), `groupes.js` composition des groupes à la main, par 4 ou par 5, `inverse.js` courses inversées (binômes ou groupes, au choix ou tirés au sort), `rencontres.js` leur historique, classements et tournoi, `lecon1.js` leçon 1, `sync.js` et `direct.js` mise à jour en direct entre appareils, `vendor/` bibliothèques Firebase (Apache 2.0) et QR code (MIT) servies par le site, `sw.js` mode hors ligne.
## Ancien site
« Sprint EPS » (mai 2026) reste accessible dans `ancien/`.
