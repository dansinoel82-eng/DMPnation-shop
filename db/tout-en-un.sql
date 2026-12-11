-- DMPnation Shop : schéma complet (étape 1). Montants en FCFA (entiers).
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE SCHEMA IF NOT EXISTS private;

CREATE TYPE user_role AS ENUM ('client','secretaire','proprietaire');
CREATE TYPE order_status AS ENUM ('recue','confirmee','preparation','livraison','livree','annulee');
CREATE TYPE payment_status AS ENUM ('en_attente','paye','echoue','rembourse','partiellement_rembourse');
CREATE TYPE vision_status AS ENUM ('paiement_a_verifier','payee','acceptee','refusee','creneau_propose','confirmee','terminee','annulee');
CREATE TYPE sheet_status AS ENUM ('brouillon','publiee');

-- Accès
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role user_role NOT NULL DEFAULT 'client',
  full_name text NOT NULL, phone text UNIQUE NOT NULL, email text UNIQUE,
  password_hash text NOT NULL, is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE permissions (code text PRIMARY KEY, label text NOT NULL);
CREATE TABLE user_permissions (
  user_id uuid REFERENCES users ON DELETE CASCADE,
  code text REFERENCES permissions, PRIMARY KEY (user_id, code));
CREATE TABLE consents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid REFERENCES users,
  kind text NOT NULL, version text NOT NULL, accepted_at timestamptz DEFAULT now());
CREATE TABLE journal_activite (
  id bigserial PRIMARY KEY, user_id uuid, action text NOT NULL,
  entity text, entity_id text, ip inet, created_at timestamptz DEFAULT now());

-- Boutique
CREATE TABLE categories (id serial PRIMARY KEY, name text NOT NULL, slug text UNIQUE NOT NULL);
CREATE TABLE products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), category_id int REFERENCES categories,
  name text NOT NULL, description text, price int NOT NULL CHECK (price >= 0),
  image_url text, is_new boolean DEFAULT false, is_featured boolean DEFAULT false,
  is_active boolean DEFAULT true, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), product_id uuid REFERENCES products ON DELETE CASCADE,
  label text NOT NULL, price int, stock int NOT NULL DEFAULT 0, low_stock_alert int DEFAULT 3);
CREATE TABLE packs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, description text,
  price int NOT NULL, image_url text, is_active boolean DEFAULT true);
CREATE TABLE pack_items (
  pack_id uuid REFERENCES packs ON DELETE CASCADE, variant_id uuid REFERENCES product_variants,
  quantity int NOT NULL DEFAULT 1, PRIMARY KEY (pack_id, variant_id));
CREATE TABLE promotions (
  id serial PRIMARY KEY, product_id uuid REFERENCES products, pack_id uuid REFERENCES packs,
  percent int CHECK (percent BETWEEN 1 AND 90), starts_at timestamptz, ends_at timestamptz);

-- Commandes & paiements
CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), number text UNIQUE NOT NULL,
  user_id uuid REFERENCES users, status order_status NOT NULL DEFAULT 'recue',
  subtotal int NOT NULL, discount int NOT NULL DEFAULT 0, delivery_fee int NOT NULL DEFAULT 0,
  total int NOT NULL, pay_on_delivery boolean DEFAULT false,
  ship_name text, ship_phone text, ship_address text, ship_notes text,
  public_token text NOT NULL DEFAULT encode(gen_random_bytes(12),'hex'),
  created_at timestamptz DEFAULT now());
CREATE TABLE order_items (
  id serial PRIMARY KEY, order_id uuid REFERENCES orders ON DELETE CASCADE,
  variant_id uuid REFERENCES product_variants, pack_id uuid REFERENCES packs,
  label text NOT NULL, unit_price int NOT NULL, quantity int NOT NULL);
CREATE TABLE payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id uuid REFERENCES orders,
  vision_request_id uuid, status payment_status NOT NULL DEFAULT 'en_attente',
  amount_snapshot int NOT NULL, provider text, provider_ref text UNIQUE,
  paid_at timestamptz, created_at timestamptz DEFAULT now());
CREATE TABLE refunds (
  id serial PRIMARY KEY, payment_id uuid REFERENCES payments, amount int NOT NULL,
  reason text, created_at timestamptz DEFAULT now());

-- Orientation
CREATE TABLE need_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid REFERENCES users,
  text text NOT NULL, category_id int REFERENCES categories, consent_id uuid REFERENCES consents,
  created_at timestamptz DEFAULT now());
CREATE TABLE matching_rules (
  id serial PRIMARY KEY, keywords text[] NOT NULL, category_id int REFERENCES categories,
  product_id uuid REFERENCES products, pack_id uuid REFERENCES packs, weight int DEFAULT 1);

-- Visions & agenda
CREATE TABLE vision_services (
  id serial PRIMARY KEY, name text NOT NULL, price int NOT NULL, duration_min int NOT NULL,
  cancellation_policy text NOT NULL, is_active boolean DEFAULT true);
CREATE TABLE vision_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), case_ref text UNIQUE NOT NULL,
  user_id uuid REFERENCES users, service_id int REFERENCES vision_services,
  reason text NOT NULL, availabilities text, price_paid int,   -- prix figé
  status vision_status NOT NULL DEFAULT 'paiement_a_verifier', created_at timestamptz DEFAULT now());
CREATE TABLE appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), vision_request_id uuid REFERENCES vision_requests,
  starts_at timestamptz NOT NULL, duration_min int NOT NULL, client_confirmed boolean DEFAULT false);
CREATE TABLE consultation_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), appointment_id uuid UNIQUE REFERENCES appointments,
  room_name text UNIQUE NOT NULL, recording_enabled boolean NOT NULL DEFAULT false);

-- Fiches (publiques) et notes privées (schéma séparé)
CREATE TABLE fiche_client (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), appointment_id uuid UNIQUE REFERENCES appointments,
  client_id uuid REFERENCES users, status sheet_status NOT NULL DEFAULT 'brouillon',
  author_id uuid REFERENCES users, current_version int NOT NULL DEFAULT 1,
  published_at timestamptz);
CREATE TABLE fiche_client_versions (
  fiche_id uuid REFERENCES fiche_client ON DELETE CASCADE, version int,
  reason text, observations text, conclusions text, advice text,
  created_at timestamptz DEFAULT now(), PRIMARY KEY (fiche_id, version));
CREATE TABLE fiche_recommandations (
  id serial PRIMARY KEY, fiche_id uuid REFERENCES fiche_client ON DELETE CASCADE,
  product_id uuid REFERENCES products, pack_id uuid REFERENCES packs,
  quantity int DEFAULT 1, instructions text);
CREATE TABLE private.notes_privees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), appointment_id uuid NOT NULL,
  body text NOT NULL, updated_at timestamptz DEFAULT now());

-- Messagerie
CREATE TABLE conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), client_id uuid REFERENCES users UNIQUE, is_blocked boolean DEFAULT false);
CREATE TABLE messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), conversation_id uuid REFERENCES conversations,
  sender_id uuid REFERENCES users, kind text NOT NULL DEFAULT 'text', body text,
  attachment_url text, ref_product_id uuid, ref_order_id uuid,
  sent_at timestamptz DEFAULT now(), delivered_at timestamptz, read_at timestamptz);

-- Avis & campagnes
CREATE TABLE reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), product_id uuid REFERENCES products,
  user_id uuid REFERENCES users, rating int CHECK (rating BETWEEN 1 AND 5), comment text,
  verified boolean NOT NULL DEFAULT false, approved boolean NOT NULL DEFAULT false,
  owner_reply text, created_at timestamptz DEFAULT now(), UNIQUE (product_id, user_id));
CREATE TABLE featured_campaigns (
  id serial PRIMARY KEY, product_id uuid REFERENCES products, pack_id uuid REFERENCES packs,
  label text CHECK (label IN ('Sponsorisé','Mis en avant')), slot text,
  starts_at timestamptz, ends_at timestamptz, impressions int DEFAULT 0, clicks int DEFAULT 0);


CREATE TABLE settings (key text PRIMARY KEY, value jsonb NOT NULL);
CREATE TABLE notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid REFERENCES users ON DELETE CASCADE,
  kind text NOT NULL, title text NOT NULL, body text, read_at timestamptz, created_at timestamptz DEFAULT now());

-- Permissions granulaires : TOUTES désactivées par défaut pour une secrétaire
INSERT INTO permissions VALUES
 ('products.manage','Gérer produits et stocks'),('orders.manage','Gérer les commandes'),
 ('appointments.manage','Gérer les rendez-vous'),('messages.reply','Répondre aux messages'),
 ('reviews.moderate','Modérer les avis'),
 ('prices.manage','Modifier les tarifs'),('payments.validate','Valider manuellement un paiement'),
 ('notes.private','Lire les notes privées du propriétaire');
INSERT INTO settings VALUES ('store_name','"DMPnation Shop"'),('whatsapp','""'),
 ('pay_on_delivery','false'),('delivery_zones','[]'),
 ('legal_name','""'),('address','""'),('phone','""'),('ifu','""'),('invoice_note','""');
CREATE INDEX orders_created_idx ON orders(created_at DESC);
CREATE INDEX audit_login_idx ON journal_activite(action, entity_id, created_at);
CREATE SEQUENCE order_seq START 1;

-- ===== Fonctions =====
-- Création de commande atomique : prix et stock vérifiés côté base, jamais côté navigateur.
-- p_method : 'livraison' | 'a_convenir' | 'kkiapay'
CREATE OR REPLACE FUNCTION create_order(
  p_user uuid, p_name text, p_phone text, p_address text, p_notes text,
  p_zone text, p_fee int, p_method text, p_items jsonb
) RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE
  it jsonb; v record; qty int; sub int := 0; oid uuid; num text; tok text;
BEGIN
  IF p_method NOT IN ('livraison','a_convenir','kkiapay') THEN RAISE EXCEPTION 'Mode de paiement invalide.'; END IF;
  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN RAISE EXCEPTION 'Ton panier est vide.'; END IF;
  num := 'DMP-' || lpad(nextval('order_seq')::text, 5, '0');
  INSERT INTO orders(number, user_id, subtotal, delivery_fee, total, pay_on_delivery,
                     ship_name, ship_phone, ship_address, ship_notes)
  VALUES (num, p_user, 0, p_fee, 0, p_method = 'livraison', p_name, p_phone, p_address, NULLIF(p_notes,''))
  RETURNING id, public_token INTO oid, tok;
  FOR it IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    qty := (it->>'qty')::int;
    IF qty < 1 THEN RAISE EXCEPTION 'Quantité invalide.'; END IF;
    SELECT pv.id, pv.label, pv.stock, COALESCE(pv.price, p.price) AS price, p.name AS pname
      INTO v FROM product_variants pv JOIN products p ON p.id = pv.product_id
     WHERE pv.id = (it->>'variantId')::uuid AND p.is_active FOR UPDATE OF pv;
    IF NOT FOUND THEN RAISE EXCEPTION 'Un produit de ton panier n’est plus disponible.'; END IF;
    IF v.stock < qty THEN RAISE EXCEPTION 'Stock insuffisant pour %.', v.pname; END IF;
    UPDATE product_variants SET stock = stock - qty WHERE id = v.id;
    INSERT INTO order_items(order_id, variant_id, label, unit_price, quantity)
    VALUES (oid, v.id, v.pname || CASE WHEN v.label = 'Standard' THEN '' ELSE ' – ' || v.label END, v.price, qty);
    sub := sub + v.price * qty;
  END LOOP;
  UPDATE orders SET subtotal = sub, total = sub + p_fee WHERE id = oid;
  INSERT INTO payments(order_id, status, amount_snapshot, provider)
  VALUES (oid, 'en_attente', sub + p_fee, p_method);
  RETURN jsonb_build_object('number', num, 'total', sub + p_fee, 'token', tok);
END $$;

-- Annule les commandes « payer en ligne » restées impayées (remet le stock). Appelée par la tâche planifiée.
CREATE OR REPLACE FUNCTION expire_unpaid_orders(p_hours int) RETURNS int LANGUAGE plpgsql AS $$
DECLARE n int;
BEGIN
  WITH old AS (
    SELECT o.id FROM orders o JOIN payments p ON p.order_id = o.id
     WHERE o.status = 'recue' AND p.provider = 'kkiapay' AND p.status IN ('en_attente','echoue')
       AND o.created_at < now() - make_interval(hours => p_hours) FOR UPDATE OF o),
  back AS (
    UPDATE product_variants v SET stock = v.stock + i.quantity
      FROM order_items i WHERE i.variant_id = v.id AND i.order_id IN (SELECT id FROM old) RETURNING 1),
  upd AS (UPDATE orders SET status = 'annulee' WHERE id IN (SELECT id FROM old) RETURNING 1)
  SELECT count(*) INTO n FROM upd;
  RETURN n;
END $$;
