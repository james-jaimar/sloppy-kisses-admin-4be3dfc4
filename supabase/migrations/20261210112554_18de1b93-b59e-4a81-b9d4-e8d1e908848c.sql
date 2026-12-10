CREATE OR REPLACE FUNCTION hotel_private.save_quote_shop_items(p_booking_id uuid, p_estimate_id uuid, p_items jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE b public.bookings; e public.estimates; item jsonb; product public.products; qty numeric; total_amount numeric; pct numeric;
BEGIN
 SELECT * INTO b FROM public.bookings WHERE id=p_booking_id FOR UPDATE;
 IF b.id IS NULL OR b.service_type NOT IN ('hotel_dog','hotel_cat') OR NOT COALESCE(public.user_has_permission(b.tenant_id,'bookings.edit'),false) THEN RAISE EXCEPTION 'Hotel booking edit permission required'; END IF;
 SELECT * INTO e FROM public.estimates WHERE id=p_estimate_id AND booking_id=b.id AND tenant_id=b.tenant_id FOR UPDATE;
 IF e.id IS NULL OR e.status NOT IN ('draft','sent') OR e.accepted_at IS NOT NULL OR e.converted_invoice_id IS NOT NULL OR b.invoice_id IS NOT NULL OR b.status IN ('cancelled','no_show','completed','checked_out') OR e.created_via='hotel_sheet_import' THEN RAISE EXCEPTION 'Only current unaccepted, uninvoiced hotel quotes can be edited'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.hotel_booking_reviews WHERE booking_id=b.id AND estimate_id=e.id) THEN RAISE EXCEPTION 'Quote changed; refresh before editing'; END IF;
 IF p_items IS NULL OR jsonb_typeof(p_items)<>'array' OR jsonb_array_length(p_items)>100 THEN RAISE EXCEPTION 'Provide a list of up to 100 shop items'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(p_items) j GROUP BY j->>'product_id' HAVING count(*)>1) THEN RAISE EXCEPTION 'Combine quantities for duplicate products'; END IF;
 -- Validate every line before replacing any saved items; transaction rollback also protects the quote.
 FOR item IN SELECT value FROM jsonb_array_elements(p_items) LOOP
   qty := (item->>'quantity')::numeric;
   SELECT * INTO product FROM public.products WHERE id=(item->>'product_id')::uuid AND tenant_id=b.tenant_id AND active;
   IF product.id IS NULL OR qty IS NULL OR qty<=0 OR qty>10000 OR qty::text IN ('NaN','Infinity','-Infinity') OR COALESCE(product.sell_price,0)<0 THEN RAISE EXCEPTION 'Choose an active shop item and a positive quantity'; END IF;
 END LOOP;
 DELETE FROM public.estimate_items WHERE estimate_id=e.id AND tenant_id=b.tenant_id AND product_id IS NOT NULL;
 FOR item IN SELECT value FROM jsonb_array_elements(p_items) LOOP
   SELECT * INTO product FROM public.products WHERE id=(item->>'product_id')::uuid AND tenant_id=b.tenant_id;
   qty := (item->>'quantity')::numeric;
   INSERT INTO public.estimate_items(tenant_id,estimate_id,booking_id,product_id,description,quantity,unit_price,line_total,sort_order)
   VALUES(b.tenant_id,e.id,b.id,product.id,concat_ws(' ',product.name,NULLIF(product.variant_label,''),NULLIF(product.size_pack,'')),qty,COALESCE(product.sell_price,0),round(qty*COALESCE(product.sell_price,0),2),900);
 END LOOP;
 SELECT COALESCE(sum(line_total),0) INTO total_amount FROM public.estimate_items WHERE estimate_id=e.id;
 pct:=COALESCE((e.extras->>'payment_percent')::numeric,50);
 UPDATE public.estimates SET subtotal=total_amount,total=total_amount,extras=COALESCE(extras,'{}'::jsonb)||jsonb_build_object('payment_due',round(total_amount*pct/100,2)) WHERE id=e.id;
 RETURN e.id;
END $$;
REVOKE ALL ON FUNCTION hotel_private.save_quote_shop_items(uuid,uuid,jsonb) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.hotel_review_action(p_booking_id uuid,p_action text,p_data jsonb DEFAULT '{}'::jsonb)
RETURNS uuid LANGUAGE plpgsql SET search_path = public AS $$
DECLARE e uuid;
BEGIN
 IF p_action='shop_items' THEN
   RETURN hotel_private.save_quote_shop_items(p_booking_id,(p_data->>'estimate_id')::uuid,p_data->'items');
 END IF;
 e:=hotel_private.hotel_review_action(p_booking_id,p_action,p_data);
 IF p_action='estimate' AND p_data ? 'shop_items' THEN
   PERFORM hotel_private.save_quote_shop_items(p_booking_id,e,p_data->'shop_items');
 END IF;
 RETURN e;
END $$;
-- Match the existing private-operation / public-invoker model.
GRANT EXECUTE ON FUNCTION hotel_private.save_quote_shop_items(uuid,uuid,jsonb) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.hotel_review_action(uuid,text,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.hotel_review_action(uuid,text,jsonb) TO authenticated, service_role;

-- Retain product provenance on the combined invoice, without changing its existing lifecycle or prices.
DO $m$ DECLARE d text; old text := 'INSERT INTO public.invoice_items(tenant_id,invoice_id,booking_id,description,quantity,unit_price,line_total,sort_order,source_type,source_id)'; replacement text := 'INSERT INTO public.invoice_items(tenant_id,invoice_id,booking_id,description,quantity,unit_price,line_total,sort_order,source_type,source_id,product_id)'; name text;
BEGIN
 FOREACH name IN ARRAY ARRAY['hotel_private.invoice_accepted_quote(uuid,uuid)','hotel_private.hotel_review_action(uuid,text,jsonb)'] LOOP
  d:=pg_get_functiondef(name::regprocedure);
  IF position(old IN d)=0 THEN RAISE EXCEPTION 'Expected combined invoice insert missing: %',name; END IF;
  d:=replace(d,old,replacement);
  d:=replace(d,'''hotel_stay'',b.id FROM public.estimate_items','''hotel_stay'',b.id,product_id FROM public.estimate_items');
  EXECUTE d;
 END LOOP;
END $m$;