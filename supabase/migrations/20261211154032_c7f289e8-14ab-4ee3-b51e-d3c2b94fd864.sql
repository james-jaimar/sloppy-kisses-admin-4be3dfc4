DO $m$ DECLARE d text; old text := 'UPDATE public.hotel_booking_reviews SET estimate_id=COALESCE(estimate_id,e.id) WHERE booking_id=b.id;';
BEGIN
  d := pg_get_functiondef('hotel_private.invoice_accepted_quote(uuid,uuid)'::regprocedure);
  IF position(old IN d)=0 THEN RAISE EXCEPTION 'review update not found'; END IF;
  d := replace(d, old, old || '
  BEGIN
    UPDATE public.hotel_booking_reviews SET confirmed_at=now() WHERE booking_id=b.id AND confirmed_at IS NULL;
    UPDATE public.bookings SET status=''confirmed'',payment_hold_expires_at=NULL WHERE id=b.id;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING ''Online acceptance confirm skipped for %: %'', b.id, SQLERRM;
  END;');
  EXECUTE d;
END $m$;

DO $b$ DECLARE x record; BEGIN
  FOR x IN SELECT b.id FROM public.bookings b
    JOIN public.hotel_booking_reviews r ON r.booking_id=b.id
    JOIN public.estimates e ON e.booking_id=b.id AND e.converted_invoice_id=b.invoice_id AND e.status='accepted'
    WHERE b.service_type IN ('hotel_dog','hotel_cat') AND r.confirmed_at IS NULL AND r.verified_payment_id IS NULL
      AND b.status IN ('draft','requested','needs_info','approved','pending_payment')
  LOOP
    BEGIN
      UPDATE public.hotel_booking_reviews SET confirmed_at=now() WHERE booking_id=x.id;
      UPDATE public.bookings SET status='confirmed',payment_hold_expires_at=NULL WHERE id=x.id;
    EXCEPTION WHEN OTHERS THEN RAISE WARNING 'backfill skipped %: %', x.id, SQLERRM;
    END;
  END LOOP;
END $b$;