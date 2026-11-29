# BAGDAD MARKET — publication gratuite sur Cloudflare

Cette version utilise Cloudflare Workers + D1 + R2. Le forfait gratuit peut suffire pour démarrer, sous réserve des quotas Cloudflare. Le déploiement n'est pas encore effectué : il faut connecter un compte Cloudflare personnel.

## Contenu
- Site client arabe/français, catalogue, recherche, catégories.
- Contact WhatsApp, retrait en magasin uniquement.
- Administration protégée, ajout/modification/suppression produits et photos.
- D1 conserve les produits; R2 conserve les images.
- Les données ne sont pas stockées dans le navigateur du visiteur.

## Préparation requise
1. Créez un compte Cloudflare gratuit : https://dash.cloudflare.com/sign-up
2. Installez Node.js 20+ sur votre ordinateur : https://nodejs.org/
3. Décompressez ce dossier et ouvrez un terminal dedans.
4. Exécutez `npm install -g wrangler`, puis `wrangler login`.
5. Créez la base : `wrangler d1 create bagdad-market-db`
   - Copiez le `database_id` affiché dans `wrangler.toml`, à la place de `REPLACE_WITH_D1_DATABASE_ID`.
6. Créez le stockage images : `wrangler r2 bucket create bagdad-market-images`
7. Créez les tables : `wrangler d1 migrations apply bagdad-market-db --remote`
8. Définissez les secrets (choisissez un nom d'utilisateur et un mot de passe fort) :
   - `wrangler secret put ADMIN_USERNAME`
   - `wrangler secret put ADMIN_PASSWORD`
   - `wrangler secret put SESSION_SECRET` (entrez une longue chaîne aléatoire)
9. Publiez : `wrangler deploy`

Cloudflare affiche ensuite une adresse `https://bagdad-market.<votre-compte>.workers.dev` (le nom exact dépend de la disponibilité et du compte).

## Accès
- Clients : adresse workers.dev donnée par Cloudflare.
- Administration : même adresse suivie de `/admin`.

## Informations du commerce
BAGDAD MARKET
3 Rue du Marché, 18000 BOURGES, France
07 54 03 96 08

## Important
- Aucun achat de domaine n'est requis pour l'adresse workers.dev.
- Gardez les identifiants admin privés.
- Conservez une copie des données et vérifiez les quotas du plan gratuit de Cloudflare.
- Le logo inclus est recadré à partir de l'image fournie.
