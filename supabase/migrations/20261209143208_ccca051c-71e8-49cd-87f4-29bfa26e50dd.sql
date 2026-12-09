CREATE OR REPLACE FUNCTION hotel_private.hotel_transport_fee(p_booking_id uuid)
RETURNS numeric LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
  SELECT COALESCE(
    (SELECT (t.suburb_fees ->> a.suburb)::numeric
       FROM public.bookings b
       JOIN public.transport_workflow_settings t ON t.tenant_id=b.tenant_id
       LEFT JOIN public.customer_addresses a ON a.customer_id=b.customer_id AND a.is_primary
      WHERE b.id=p_booking_id AND a.suburb IS NOT NULL AND t.suburb_fees ? a.suburb LIMIT 1),
    (SELECT t.default_fee_zar FROM public.bookings b JOIN public.transport_workflow_settings t ON t.tenant_id=b.tenant_id WHERE b.id=p_booking_id),
    0)
$f$;
REVOKE ALL ON FUNCTION hotel_private.hotel_transport_fee(uuid) FROM public, anon, authenticated;

DO $m$ DECLARE d text; old text := '   -- Shop items added to the previous quote carry forward.';
BEGIN
  d := pg_get_functiondef('hotel_private.hotel_review_action(uuid,text,jsonb)'::regprocedure);
  IF position(old IN d)=0 THEN RAISE EXCEPTION 'anchor not found'; END IF;
  d := replace(d, old, '   -- Collection / drop-off trips requested for the stay.
   IF COALESCE(h.pickup_required,false) THEN
     INSERT INTO public.estimate_items(tenant_id,estimate_id,booking_id,description,quantity,unit_price,line_total,source_type,sort_order)
     VALUES(b.tenant_id,e,b.id,''Transport — collection (check-in)'',1,hotel_private.hotel_transport_fee(b.id),hotel_private.hotel_transport_fee(b.id),''hotel_transport'',800);
   END IF;
   IF COALESCE(h.dropoff_required,false) THEN
     INSERT INTO public.estimate_items(tenant_id,estimate_id,booking_id,description,quantity,unit_price,line_total,source_type,sort_order)
     VALUES(b.tenant_id,e,b.id,''Transport — drop-off (check-out)'',1,hotel_private.hotel_transport_fee(b.id),hotel_private.hotel_transport_fee(b.id),''hotel_transport'',801);
   END IF;
' || old);
  EXECUTE d;
END $m$;

-- Hotel-linked trips are billed on the hotel quote/invoice, not separately.
DO $m$ DECLARE d text; old text := '  IF v_booking.invoice_id IS NOT NULL AND public._invoice_locked(v_booking.invoice_id) THEN RETURN NEW; END IF;';
BEGIN
  d := pg_get_functiondef('public.transport_details_auto_invoice()'::regprocedure);
  IF position(old IN d)=0 THEN RAISE EXCEPTION 'anchor not found'; END IF;
  d := replace(d, old, '  IF v_booking.link_kind IN (''hotel_transport_pickup'',''hotel_transport_dropoff'') AND v_booking.invoice_id IS NULL THEN RETURN NEW; END IF;
' || old);
  EXECUTE d;
END $m$;