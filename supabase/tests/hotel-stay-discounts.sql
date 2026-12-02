-- Operational fixtures, accounting, settings and notifications roll back.
DO $$
DECLARE t uuid; c uuid; pet uuid; actor uuid; rate uuid; acc text; b uuid; e uuid; inv uuid;
  base numeric; expected numeric; token uuid; before_total numeric;
BEGIN
 SELECT tenant_id,customer_id,id INTO t,c,pet FROM public.pets WHERE species='dog' LIMIT 1;
 SELECT id,accommodation_type INTO rate,acc FROM public.hotel_rate_cards WHERE tenant_id=t AND species='dog' AND active AND nightly_rate_zar>0 LIMIT 1;
 SELECT auth_user_id INTO actor FROM public.profiles WHERE user_type='platform' AND auth_user_id IS NOT NULL LIMIT 1;
 IF actor IS NULL OR rate IS NULL OR pet IS NULL THEN RAISE EXCEPTION 'Discount test requires configured rates and authorized actor'; END IF;
 PERFORM set_config('request.jwt.claim.sub',actor::text,true);
 BEGIN
  UPDATE public.hotel_rate_cards SET nightly_rate_zar=560,peak_uplift_pct=0 WHERE id=rate;
  UPDATE public.hotel_workflow_settings SET long_stay_discount_pct=0,peak_start_month_day=NULL,peak_end_month_day=NULL WHERE tenant_id=t;
  INSERT INTO public.bookings(tenant_id,customer_id,booking_number,service_type,status,source,start_at,end_at,start_date,end_date,suppress_initial_emails)
  VALUES(t,c,'TEST-DISCOUNT-'||gen_random_uuid(),'hotel_dog','draft','staff_capture','2027-02-01 09:00+02','2027-02-11 09:00+02','2027-02-01','2027-02-11',true) RETURNING id INTO b;
  INSERT INTO public.booking_pets(tenant_id,booking_id,pet_id,accommodation_type) VALUES(t,b,pet,acc);
  INSERT INTO public.hotel_booking_details(tenant_id,booking_id,accommodation_type,discount_mode,discount_amount_zar,discount_reason)
  VALUES(t,b,acc,'amount',1846.16,'In lieu of daycare: 8 days @ R230.77');
  SELECT sum(line_total) INTO base FROM public.hotel_booking_stay_lines(b);
  IF base<>5600 THEN RAISE EXCEPTION 'Expected R5600 gross, got %',base; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.hotel_booking_details WHERE booking_id=b AND discount_mode='amount' AND discount_amount_zar=1846.16) THEN RAISE EXCEPTION 'Fixed discount mode/value must persist'; END IF;
  IF (SELECT sum(line_total) FROM hotel_private.hotel_priced_stay_lines(b))<>3753.84 THEN RAISE EXCEPTION 'Exact fixed credit must leave R3753.84'; END IF;
  IF NOT EXISTS(SELECT 1 FROM hotel_private.hotel_priced_stay_lines(b) WHERE quantity=1 AND unit_price=-1846.16 AND description LIKE '%8 days @ R230.77%') THEN RAISE EXCEPTION 'Discount must be an exact named quantity-one deduction'; END IF;
  UPDATE public.hotel_booking_details SET discount_mode='percentage',discount_pct=1846.16/5600*100 WHERE booking_id=b;
  IF (SELECT sum(line_total) FROM hotel_private.hotel_priced_stay_lines(b))<>3753.84 THEN RAISE EXCEPTION 'Switch to equivalent percent must preserve cents'; END IF;
  UPDATE public.hotel_booking_details SET discount_mode='amount' WHERE booking_id=b;
  IF (SELECT sum(line_total) FROM hotel_private.hotel_priced_stay_lines(b))<>3753.84 THEN RAISE EXCEPTION 'Switch back must preserve fixed credit'; END IF;
  UPDATE public.hotel_booking_details SET discount_mode='percentage',discount_pct=12.5 WHERE booking_id=b;
  IF (SELECT sum(line_total) FROM hotel_private.hotel_priced_stay_lines(b))<>4900 THEN RAISE EXCEPTION '12.5 percent must deduct R700'; END IF;
  UPDATE public.hotel_booking_details SET discount_mode='amount',discount_amount_zar=1846.16 WHERE booking_id=b;
  UPDATE public.hotel_workflow_settings SET long_stay_min_nights=10,long_stay_discount_pct=10 WHERE tenant_id=t;
  IF (SELECT sum(line_total) FROM hotel_private.hotel_priced_stay_lines(b))<>3193.84 THEN RAISE EXCEPTION 'Automatic R560 plus manual R1846.16 must be additive'; END IF;
  UPDATE public.hotel_booking_details SET discount_amount_zar=10000 WHERE booking_id=b;
  IF (SELECT sum(line_total) FROM hotel_private.hotel_priced_stay_lines(b))<>0 THEN RAISE EXCEPTION 'Discounts must not make accommodation negative'; END IF;
  UPDATE public.hotel_workflow_settings SET long_stay_discount_pct=0 WHERE tenant_id=t;
  UPDATE public.hotel_booking_details SET discount_amount_zar=1846.16 WHERE booking_id=b;
  e:=public.hotel_review_action(b,'estimate','{}');
  IF (SELECT total FROM public.estimates WHERE id=e)<>3753.84 THEN RAISE EXCEPTION 'Quote must match exact preview total'; END IF;
  SELECT public_token INTO token FROM public.estimates WHERE id=e;
  PERFORM public.accept_public_quote(token);
  inv:=public.hotel_review_action(b,'confirm','{}');
  SELECT total INTO before_total FROM public.invoices WHERE id=inv;
  IF before_total<>3753.84 THEN RAISE EXCEPTION 'VAT-inclusive issued invoice must match accepted quote; got %',before_total; END IF;
  IF public.hotel_review_action(b,'confirm','{}')<>inv THEN RAISE EXCEPTION 'Repeated confirmation must retain same invoice'; END IF;
  UPDATE public.hotel_booking_details SET discount_amount_zar=1000 WHERE booking_id=b;
  IF (SELECT total FROM public.invoices WHERE id=inv)<>before_total THEN RAISE EXCEPTION 'Issued invoice must not change on discount edit'; END IF;
  -- Only an explicitly editable draft may be repriced by a later discount save.
  UPDATE public.invoices SET status='draft' WHERE id=inv;
  UPDATE public.hotel_booking_details SET discount_amount_zar=1500 WHERE booking_id=b;
  IF (SELECT total FROM public.invoices WHERE id=inv)<>4100 THEN RAISE EXCEPTION 'Draft invoice must reprice to R4100'; END IF;
  RAISE EXCEPTION USING ERRCODE='P0002',MESSAGE='HOTEL_DISCOUNT_PASSED_ROLLBACK';
 EXCEPTION WHEN no_data_found THEN IF SQLERRM<>'HOTEL_DISCOUNT_PASSED_ROLLBACK' THEN RAISE; END IF; END;
END $$;