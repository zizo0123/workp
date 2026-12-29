# Base de données et état fonctionnel

## Stockage serveur

Laravel 12 avec Eloquent et Sanctum. MySQL est la base centrale prévue et configurée par `api/.env.example`. Dans l’environnement de travail utilisé pour cette livraison, aucun serveur MySQL n’est installé; `api/.env` pointe donc vers SQLite pour permettre la démonstration locale. Pour MySQL, créer `workup`, copier/configurer les valeurs de connexion dans `api/.env`, puis exécuter `php artisan migrate --seed`. La base serveur reste l’autorité pour les candidatures et leurs statuts.

Tables principales :

- `users` : rôle (`etudiant`, `entreprise`, `admin`) et état (`active`, `suspended`). L’inscription publique n’accepte que les deux premiers rôles.
- `student_profiles`, `company_profiles` : informations spécialisées par rôle.
- `categories`, `offres`, `candidatures`, `favorites` : catalogue et parcours de candidature.
- `user_settings` : thème, langue et préférence de notifications.
- `conversations`, `messages`, `app_notifications` : échanges et alertes enregistrés.
- `activity_logs` et `reports` : actions de modération et signalements d’offres.

Les CV restent sur le disque privé Laravel et sont délivrés par des routes qui vérifient l’identité de l’étudiant ou du recruteur propriétaire de l’offre.

## Seeders et factories

`php artisan migrate --seed` crée les catégories, cinq étudiants, cinq recruteurs fictifs, un administrateur, vingt offres illustrées réparties dans les villes marocaines, six candidatures préremplies, cinq conversations, des notifications et favoris. Les profils étudiants ont un CV PDF fictif; les entreprises ont un logo de démonstration. `OffreFactory` permet de produire d’autres offres. Les insertions utilisent `firstOrCreate`/`updateOrCreate` pour permettre de relancer les seeders.

## Limites connues

- Le serveur MySQL n’est pas disponible dans l’environnement local utilisé pour cette livraison. La configuration MySQL est prête dans `.env.example`; la base SQLite existante permet de lancer et présenter les scénarios sans supprimer de données.
- L’assistant passe par Laravel et reste désactivé jusqu’à la configuration de `AI_ENABLED=true`, `AI_API_KEY` et `AI_MODEL` dans `.env`. Sans clé, il retourne un message explicatif.
- Les notifications et messages sont enregistrés en base, mais la diffusion en temps réel et les e-mails/push ne sont pas configurés.
- La préférence fr/en/ar est persistée; les traductions intégrales et l’affichage RTL ne sont pas inclus.
- Les profils, CV, logos et images d’offres sont gérés. La photo de profil, l’image de couverture, le changement de mot de passe et la gestion complète des comptes administrateurs restent à compléter.
