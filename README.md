# DMPnation Shop : boutique, KkiaPay, factures et administration (Vercel + PostgreSQL / Neon)

Aucune donnée fictive : la base démarre vide.

## 1. Créer la base (une seule fois, sans rien installer)
1. Neon → ton projet → **SQL Editor**.
2. Colle tout `db/tout-en-un.sql` puis **Run**. (Si tu as déjà lancé une ancienne version : supprime les tables ou crée un nouveau projet Neon.)
3. Crée ton compte Propriétaire (remplace les 3 valeurs) :
   `INSERT INTO users(role,full_name,phone,password_hash) VALUES ('proprietaire','Ton Nom','229XXXXXXXX', crypt('TonMotDePasse8+', gen_salt('bf',12)));`

## 1 bis. Déployer sur Vercel (méthode fiable)
1. Mets le contenu de ce dossier **à la racine** d'un dépôt GitHub (package.json visible à la racine). Si le dossier `dms/` est le sous-dossier du dépôt, mets **Root Directory = dms** dans Vercel → Settings → General.
2. Vercel → Add New → Project → importe le dépôt. Framework : Next.js (détecté seul). Ne change ni la commande de build ni le dossier de sortie.
3. Ajoute les variables d'environnement (section 2) AVANT le premier déploiement.
4. Chaque `git push` redéploie. Vérifie `package-lock.json` poussé aussi.
Next.js est en version 16.5.1 : Vercel refuse les anciennes versions de Next.js signalées vulnérables.

## 2. Variables d'environnement (Vercel → Settings → Environment Variables)
Voir `.env.example`. Obligatoires : `DATABASE_URL` (ajouté par l'intégration Neon) et `AUTH_SECRET` (`openssl rand -base64 32`).
Photos : crée un store **Blob** dans Vercel (ajoute `BLOB_READ_WRITE_TOKEN`).

## 3. Paiement KkiaPay (Mobile Money + carte)
**Méthode simple (recommandée) :** connecte-toi comme Propriétaire → Administration → Paramètres → section « Paiements en ligne ». Colle la clé publique, la clé privée et la clé secrète KkiaPay, choisis Test ou Production, puis enregistre. Les clés sont chiffrées en base (avec `AUTH_SECRET`) et prises en compte immédiatement, sans redéployer. Copie ensuite l'URL de webhook affichée dans le tableau de bord KkiaPay.

**Méthode alternative (variables Vercel) :** utilisée seulement si rien n'est saisi dans l'administration.
1. Compte sur kkiapay.me → **Développeurs** : copie la clé publique, la clé privée et la clé secrète.
2. Ajoute `KKIAPAY_PUBLIC_KEY`, `KKIAPAY_PRIVATE_KEY`, `KKIAPAY_SECRET`. Laisse `KKIAPAY_SANDBOX=true` pour tester avec de faux paiements ; passe à `false` pour encaisser pour de vrai.
3. Dans le tableau de bord KkiaPay, ajoute l'URL de notification (webhook) : `https://TON-SITE.vercel.app/api/payments/kkiapay/webhook`, avec ta clé secrète comme « secret hash ».
4. Ajoute `CRON_SECRET` (une valeur secrète au choix) : une tâche quotidienne annule les commandes « payer en ligne » restées impayées 24 h et remet le stock.
Le site vérifie TOUJOURS chaque paiement auprès de KkiaPay (montant, commande, transaction jamais réutilisée) ; il ne fait jamais confiance au navigateur. Aucun PIN ni OTP ne passe par le site.

## 4. Factures
Chaque commande a une facture imprimable (bouton « Imprimer / Enregistrer en PDF ») : proforma tant que le paiement n'est pas reçu, facture ensuite.
Renseigne Administration → Paramètres → Informations de facturation (raison sociale, adresse, IFU, mention de bas de page).
Fais vérifier les mentions obligatoires avec ton comptable (facturation normalisée de la DGI au Bénin).

## Ce que contient l'application
- Boutique : accueil, catalogue, produit à variantes, panier, commande sans compte, confirmation, suivi (numéro + téléphone), compte client, bouton « Installer l'application ».
- Administration : tableau de bord (chiffres réels, selon les droits), produits, commandes (statuts séparés, annulation = remise en stock), clients, personnel (droits un par un), paramètres.
- Sécurité : prix et stock recalculés côté base, jetons de commande (facture/paiement), blocage après 5 échecs de connexion, limites de débit, en-têtes de sécurité, cache désactivé pour l'API et l'admin.

## Pas encore fait
Visions payantes et agenda, salle vidéo, fiches et notes privées, messagerie, avis, packs, campagnes (étapes suivantes).
Avant le lancement public : rôle Neon dédié aux notes privées, pages légales relues.

## Local
`cp .env.example .env.local`, remplir, `npm install`, `npm run dev`.
