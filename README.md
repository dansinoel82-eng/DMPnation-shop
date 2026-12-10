# DMPnation Shop : étape 2 (boutique + espace admin), Vercel + PostgreSQL (Neon)

Aucune donnée fictive : la base démarre vide. Tout ce qui s'affiche vient de la base.

## Mise en ligne
1. Pousse ce dossier sur GitHub, importe-le dans Vercel.
2. Base : `vercel install neon` (DATABASE_URL ajouté tout seul).
3. Photos produits : Vercel → Storage → Blob (BLOB_READ_WRITE_TOKEN ajouté tout seul).
4. Ajoute `AUTH_SECRET` (`openssl rand -base64 32`).
5. En local : `vercel env pull .env.local`, puis
   `node --env-file=.env.local scripts/migrate.mjs`   (crée tables + fonction de commande)
   `node --env-file=.env.local scripts/create-owner.mjs "Ton Nom" 229XXXXXXXX "motdepasse8+"`
6. Déploie, connecte-toi sur /login, puis suis la liste « Pour ouvrir la boutique » du tableau de bord.

## Boutique (client)
Accueil, boutique (recherche, catégories), fiche produit (variantes, stock réel), panier conservé, commande sans compte
(prix, stock et frais recalculés côté base), confirmation, suivi par numéro + téléphone, lien WhatsApp si renseigné.

## Administration
Tableau de bord (chiffres réels), Produits (création, variantes, stock, photo, masquer), Commandes (statuts, annulation = remise en stock),
Clients, Personnel (permissions une à une, tout désactivé par défaut), Paramètres (zones de livraison, WhatsApp, paiement à la livraison).
Visions, Fiches, Messagerie, Avis : modules annoncés, construits aux étapes 4 à 7.

## Pas encore fait
Paiement Mobile Money en ligne (étape 3 : KkiaPay ou FedaPay, webhook signé). Aujourd'hui : paiement à la livraison ou règlement à convenir.
Packs, notes privées, salle vidéo, messagerie, avis, campagnes, sauvegardes : étapes suivantes.
Avant lancement public : rôle Neon dédié aux notes privées, limitation des tentatives de connexion, pages légales relues.
