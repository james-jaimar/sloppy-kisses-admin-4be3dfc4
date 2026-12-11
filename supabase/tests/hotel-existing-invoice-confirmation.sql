-- Existing issued hotel invoices must confirm the stay without touching accounting.
-- All mutations are rolled back, including notifications created during the test.
DO $test$
DECLARE b uuid; inv uuid; actor uuid; original jsonb; payment_rows jsonb; result uuid;
BEGIN
 SELECT bk.id,i.id INTO b,inv FROM public.bookings bk
 JOIN public.invoices i ON i.id=bk.invoice_id AND i.tenant_id=bk.tenant_id AND i.customer_id=bk.customer_id
 WHERE bk.service_type IN ('hotel_dog','hotel_cat') AND i.status='paid'
 AND bk.status='confirmed' ORDER BY bk.booking_number LIMIT 1;
 IF b IS NULL THEN RAISE EXCEPTION 'Need a confirmed hotel stay with a paid invoice'; END IF;
 SELECT auth_user_id INTO actor FROM public.profiles
 WHERE user_type='platform' AND auth_user_id IS NOT NULL LIMIT 1;
 IF actor IS NULL THEN RAISE EXCEPTION 'Need an authorized test actor'; END IF;
 SELECT to_jsonb(i) INTO original FROM public.invoices i WHERE id=inv;
 SELECT coalesce(jsonb_agg(to_jsonb(p) ORDER BY id),'[]') INTO payment_rows FROM public.payments p WHERE invoice_id=inv;
 BEGIN
  PERFORM set_config('request.jwt.claim.sub',actor::text,true);
  UPDATE public.hotel_booking_reviews SET confirmed_at=NULL,verified_payment_id=NULL WHERE booking_id=b;
  UPDATE public.bookings SET status='needs_info' WHERE id=b;
  result:=public.hotel_review_action(b,'confirm','{}');
  IF result IS DISTINCT FROM inv THEN RAISE EXCEPTION 'Confirmation must reuse paid invoice'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.bookings WHERE id=b AND status='confirmed' AND invoice_id=inv AND payment_hold_expires_at IS NULL)
    OR NOT EXISTS(SELECT 1 FROM public.hotel_booking_reviews WHERE booking_id=b AND confirmed_at IS NOT NULL)
    THEN RAISE EXCEPTION 'Confirmation must persist both booking and review state'; END IF;
  IF public.hotel_review_action(b,'confirm','{}') IS DISTINCT FROM inv THEN RAISE EXCEPTION 'Confirmation retry must reuse invoice'; END IF;
  IF (SELECT to_jsonb(i) FROM public.invoices i WHERE id=inv) IS DISTINCT FROM original THEN RAISE EXCEPTION 'Confirmation must not change invoice'; END IF;
  IF (SELECT coalesce(jsonb_agg(to_jsonb(p) ORDER BY id),'[]') FROM public.payments p WHERE invoice_id=inv) IS DISTINCT FROM payment_rows THEN RAISE EXCEPTION 'Confirmation must not change payments'; END IF;
  PERFORM set_config('request.jwt.claim.sub','',true);
  BEGIN
   PERFORM public.hotel_review_action(b,'confirm','{}');
   RAISE EXCEPTION 'Unauthenticated confirmation must be rejected';
  EXCEPTION WHEN OTHERS THEN
   IF SQLERRM<>'Booking edit permission required' THEN RAISE; END IF;
  END;
  RAISE EXCEPTION USING ERRCODE='P0002',MESSAGE='HOTEL_EXISTING_INVOICE_TEST_PASSED';
 EXCEPTION WHEN no_data_found THEN
  IF SQLERRM<>'HOTEL_EXISTING_INVOICE_TEST_PASSED' THEN RAISE; END IF;
 END;
 RAISE NOTICE 'Existing invoice confirmation, retry, financial preservation and permissions passed; test changes rolled back';
END $test$;