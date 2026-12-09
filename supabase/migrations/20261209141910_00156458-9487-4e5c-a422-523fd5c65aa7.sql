CREATE OR REPLACE FUNCTION hotel_private.invoice_accepted_quote(p_booking_id uuid, p_estimate_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE b public.bookings; e public.estimates; r public.hotel_booking_reviews; ws public.hotel_workflow_settings; inv uuid; pct numeric; v_total numeric;
BEGIN
  SELECT * INTO b FROM public.bookings WHERE id=p_booking_id FOR UPDATE;
  SELECT * INTO e FROM public.estimates WHERE id=p_estimate_id;
  IF b.id IS NULL OR e.id IS NULL OR b.service_type NOT IN ('hotel_dog','hotel_cat') OR e.booking_id IS DISTINCT FROM b.id OR e.tenant_id<>b.tenant_id THEN RETURN NULL; END IF;
  IF b.invoice_id IS NOT NULL OR e.converted_invoice_id IS NOT NULL OR e.status<>'accepted' THEN RETURN b.invoice_id; END IF;
  IF b.status IN ('cancelled','no_show','completed','checked_out') THEN RETURN NULL; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.estimate_items WHERE estimate_id=e.id) THEN RETURN NULL; END IF;
  SELECT * INTO r FROM public.hotel_booking_reviews WHERE booking_id=b.id;
  IF r.confirmed_at IS NOT NULL OR r.verified_payment_id IS NOT NULL THEN RETURN NULL; END IF;
  SELECT * INTO ws FROM public.hotel_workflow_settings WHERE tenant_id=b.tenant_id;
  inv := public.ensure_booking_invoice_before_hotel_review(b.id);
  IF inv IS NULL THEN RETURN NULL; END IF;
  INSERT INTO public.invoice_items(tenant_id,invoice_id,booking_id,description,quantity,unit_price,line_total,sort_order,source_type,source_id)
    SELECT tenant_id,inv,b.id,description,quantity,unit_price,line_total,COALESCE(sort_order,0),'hotel_stay',b.id FROM public.estimate_items WHERE estimate_id=e.id;
  SELECT total INTO v_total FROM public.invoices WHERE id=inv;
  v_total := COALESCE(v_total, e.total);
  pct := public.hotel_required_percent(COALESCE(b.start_date,(b.start_at AT TIME ZONE 'Africa/Johannesburg')::date),(now() AT TIME ZONE 'Africa/Johannesburg')::date,COALESCE(ws.payment_cutoff_days,30),COALESCE(ws.advance_deposit_pct,50),r.payment_percent_override);
  UPDATE public.invoices SET booking_id=b.id,deposit_due=ROUND(v_total*pct/100,2),deposit_due_date=CURRENT_DATE,
    due_date=GREATEST(CURRENT_DATE,COALESCE(b.start_date,CURRENT_DATE)-COALESCE(ws.payment_cutoff_days,30)) WHERE id=inv;
  UPDATE public.estimates SET converted_invoice_id=inv WHERE id=e.id;
  UPDATE public.hotel_booking_reviews SET estimate_id=COALESCE(estimate_id,e.id) WHERE booking_id=b.id;
  RETURN inv;
END $f$;
REVOKE ALL ON FUNCTION hotel_private.invoice_accepted_quote(uuid,uuid) FROM public, anon, authenticated;

-- Staff confirmation reuses an invoice that was issued on online acceptance.
DO $m$ DECLARE d text; old text := 'IF b.invoice_id IS NOT NULL OR r.verified_payment_id IS NOT NULL THEN RAISE EXCEPTION ''This stay already has an invoice; use its existing accounting workflow''; END IF;';
BEGIN
  d := pg_get_functiondef('hotel_private.hotel_review_action(uuid,text,jsonb)'::regprocedure);
  IF position(old IN d)=0 THEN RAISE EXCEPTION 'confirm guard not found'; END IF;
  d := replace(d, old, 'IF b.invoice_id IS NOT NULL AND r.verified_payment_id IS NULL AND EXISTS(SELECT 1 FROM public.estimates x WHERE x.booking_id=b.id AND x.tenant_id=b.tenant_id AND x.converted_invoice_id=b.invoice_id AND x.status=''accepted'') THEN
      UPDATE public.hotel_booking_reviews SET confirmed_at=now(),confirmed_by=auth.uid() WHERE booking_id=b.id;
      UPDATE public.bookings SET status=''confirmed'',payment_hold_expires_at=NULL WHERE id=b.id;
      RETURN b.invoice_id;
    END IF;
    ' || old);
  EXECUTE d;
END $m$;

DO $m$ DECLARE d text; old text := 'v_booking := public.accept_estimate(v_e.id);';
BEGIN
  d := pg_get_functiondef('public.accept_public_quote(uuid)'::regprocedure);
  IF position(old IN d)=0 THEN RAISE EXCEPTION 'accept call not found'; END IF;
  d := replace(d, old, old || '
    IF v_e.service_type IN (''hotel_dog'',''hotel_cat'') AND v_booking IS NOT NULL THEN
      BEGIN
        PERFORM hotel_private.invoice_accepted_quote(v_booking, v_e.id);
      EXCEPTION WHEN OTHERS THEN
        RAISE WARNING ''Online acceptance invoice skipped for %: %'', v_booking, SQLERRM;
      END;
    END IF;');
  EXECUTE d;
END $m$;