# Mode hors connexion

## Architecture actuelle

- Laravel/SQLite ou MySQL demeure la source de vérité côté serveur.
- Le navigateur charge une PWA avec service worker. Les fichiers de l’application et les réponses publiques `/api/offres` et `/api/accueil` sont mis en cache après consultation en ligne.
- `frontend/src/offline.js` utilise SQLite WASM (`sql.js`). Le fichier SQLite persistant est conservé dans IndexedDB, nécessaire au stockage local du navigateur.
- SQLite local contient le cache public des offres, les intentions de favoris et les brouillons de candidatures. Le CV d’un brouillon hors ligne est stocké localement dans ce fichier SQLite.
- Chaque brouillon reçoit un UUID. À la reconnexion, le frontend l’envoie à Laravel; `client_request_id` est unique côté serveur pour éviter les doublons lors d’une nouvelle tentative.

## Garanties et limites

- Une offre n’est consultable hors ligne que si elle a déjà été chargée. Les nouvelles offres et les données de profil/messages ne sont pas synchronisées hors ligne.
- Un favori local est indiqué comme non synchronisé jusqu’au retour du réseau.
- Un brouillon de candidature est nommé « Brouillon local ». Il ne devient une candidature envoyée qu’après une réponse réussie de Laravel.
- Les brouillons locaux sont associés à l’identifiant utilisateur et effacés à la déconnexion. Les fichiers CV peuvent être sensibles : utilisez un appareil privé et supprimez le profil navigateur après la démonstration.
- Les conflits d’offre expirée/suspendue ou de candidature déjà existante sont renvoyés par le serveur; le brouillon est conservé pour permettre une correction ou un nouvel essai.
- Le cache public peut être obsolète jusqu’à la prochaine connexion. Les CV reçus par les recruteurs et les décisions de candidature ne sont jamais mis en cache par le service worker.

La synchronisation repose ici sur la connectivité du navigateur et une file SQLite locale légère. Une solution complète de synchronisation multi-appareil, de résolution des conflits de profil et de chiffrement au repos demanderait un service et une politique de sécurité supplémentaires.
