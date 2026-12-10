-- Création de commande atomique : prix et stock vérifiés côté base, jamais côté navigateur.
CREATE OR REPLACE FUNCTION create_order(
  p_user uuid, p_name text, p_phone text, p_address text, p_notes text,
  p_zone text, p_fee int, p_pay_on_delivery boolean, p_items jsonb
) RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE
  it jsonb; v record; qty int; sub int := 0; oid uuid; num text;
BEGIN
  IF jsonb_array_length(p_items) = 0 THEN RAISE EXCEPTION 'Ton panier est vide.'; END IF;
  num := 'DMP-' || lpad(nextval('order_seq')::text, 5, '0');
  INSERT INTO orders(number, user_id, subtotal, delivery_fee, total, pay_on_delivery,
                     ship_name, ship_phone, ship_address, ship_notes)
  VALUES (num, p_user, 0, p_fee, 0, p_pay_on_delivery, p_name, p_phone, p_address,
          NULLIF(p_notes,'') ) RETURNING id INTO oid;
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
  VALUES (oid, 'en_attente', sub + p_fee, CASE WHEN p_pay_on_delivery THEN 'livraison' ELSE 'a_convenir' END);
  RETURN jsonb_build_object('number', num, 'total', sub + p_fee);
END $$;
