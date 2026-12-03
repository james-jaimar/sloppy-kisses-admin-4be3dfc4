-- Database-owner regression: every fixture and financial side effect rolls back.
DO $$
DECLARE t uuid; c uuid; pet uuid; actor uuid; pkg uuid; extra uuid; accommodation text;
 h uuid; q uuid; r1 uuid; r2 uuid; r3 uuid; groom uuid; inv uuid; base numeric; extra_price numeric;
BEGIN
 SELECT e.tenant_id,e.customer_id,e.pet_id INTO t,c,pet FROM public.daycare_enrolments e
 JOIN public.daycare_plans dp ON dp.id=e.daycare_plan_id JOIN public.pets p ON p.id=e.pet_id
 WHERE e.active AND dp.active AND dp.days_per_week=5 AND dp.free_grooms_per_month=1
 AND e.end_date IS NULL AND p.species='dog' LIMIT 1;
 SELECT p.auth_user_id INTO actor FROM public.bookings b JOIN public.profiles p ON p.id=b.created_by WHERE b.booking_number='BK00281';
 SELECT id INTO pkg FROM public.grooming_packages WHERE tenant_id=t AND active AND package_type='full' AND species='dog' LIMIT 1;
 SELECT id,price_zar INTO extra,extra_price FROM public.grooming_addons WHERE tenant_id=t AND active AND price_zar>0 AND code NOT IN ('teeth_gel','nails_trim','nail_trim','ear_clean','anal_gland','hygiene_cut','hand_strip','shampoo_hypo','shampoo_tick_flea','shampoo_deshed','shampoo_whitening') LIMIT 1;
 SELECT accommodation_type INTO accommodation FROM public.hotel_rate_cards WHERE tenant_id=t AND active AND species='dog' LIMIT 1;
 IF pet IS NULL OR actor IS NULL OR pkg IS NULL OR extra IS NULL OR accommodation IS NULL THEN RAISE EXCEPTION 'Missing test prerequisites'; END IF;
 PERFORM set_config('request.jwt.claim.sub',actor::text,true);
 BEGIN
  INSERT INTO public.bookings(tenant_id,customer_id,booking_number,service_type,status,source,start_at,end_at,start_date,end_date,suppress_initial_emails)
  VALUES(t,c,'TEST-FREE-GROOM-'||gen_random_uuid(),'hotel_dog','requested','staff_capture','2027-02-02 09:00+02','2027-03-09 09:00+02','2027-02-02','2027-03-09',true) RETURNING id INTO h;
  INSERT INTO public.booking_pets(tenant_id,booking_id,pet_id,accommodation_type) VALUES(t,h,pet,accommodation);
  INSERT INTO public.hotel_booking_details(tenant_id,booking_id,accommodation_type) VALUES(t,h,accommodation);
  q:=public.hotel_review_action(h,'estimate','{}');
  SELECT total INTO base FROM public.estimates WHERE id=q;
  INSERT INTO public.hotel_grooming_requests(tenant_id,hotel_booking_id,customer_id,pet_id,pet_name,window_start,window_end,daycare_free_groom_day,status,package_id,addon_ids)
  VALUES(t,h,c,pet,'Regression dog','2027-02-02','2027-03-09','2027-02-08','pending',pkg,ARRAY[extra]) RETURNING id INTO r1;
  IF NOT (SELECT daycare_free_groom_applied FROM public.hotel_grooming_requests WHERE id=r1) THEN RAISE EXCEPTION 'Five-day plan must reserve one free groom'; END IF;
  IF (SELECT unit_price FROM public.estimate_items WHERE estimate_id=q AND source_id=r1 AND description LIKE '%hotel stay groom:%') IS DISTINCT FROM 0::numeric THEN RAISE EXCEPTION 'Free package must cost R0'; END IF;
  IF (SELECT total FROM public.estimates WHERE id=q) IS DISTINCT FROM base+extra_price THEN RAISE EXCEPTION 'Paid extras must retain their exact price'; END IF;
  IF public.daycare_free_groom_available(t,pet,'2027-02-15',NULL) THEN RAISE EXCEPTION 'Hotel reservation must prevent a standalone second claim'; END IF;
  INSERT INTO public.hotel_grooming_requests(tenant_id,hotel_booking_id,customer_id,pet_id,pet_name,window_start,window_end,daycare_free_groom_day,status,package_id,is_additional)
  VALUES(t,h,c,pet,'Regression dog','2027-02-02','2027-03-09','2027-02-15','pending',pkg,true) RETURNING id INTO r2;
  IF (SELECT daycare_free_groom_applied FROM public.hotel_grooming_requests WHERE id=r2) THEN RAISE EXCEPTION 'A second February groom must not be free'; END IF;
  UPDATE public.hotel_grooming_requests SET use_daycare_free_groom=false WHERE id=r1;
  IF NOT public.daycare_free_groom_available(t,pet,'2027-02-15',NULL) THEN RAISE EXCEPTION 'Saving the perk must release the allowance'; END IF;
  UPDATE public.hotel_grooming_requests SET use_daycare_free_groom=true,daycare_free_groom_applied=true WHERE id=r1;
  UPDATE public.hotel_grooming_requests SET status='cancelled' WHERE id=r1;
  IF NOT public.daycare_free_groom_available(t,pet,'2027-02-15',NULL) THEN RAISE EXCEPTION 'Cancellation must restore the February allowance'; END IF;
  UPDATE public.hotel_grooming_requests SET status='pending' WHERE id=r1;
  INSERT INTO public.hotel_grooming_requests(tenant_id,hotel_booking_id,customer_id,pet_id,pet_name,window_start,window_end,daycare_free_groom_day,status,package_id,is_additional)
  VALUES(t,h,c,pet,'Regression dog','2027-02-02','2027-03-09','2027-03-08','pending',pkg,true) RETURNING id INTO r3;
  IF NOT (SELECT daycare_free_groom_applied FROM public.hotel_grooming_requests WHERE id=r3) THEN RAISE EXCEPTION 'March gets its own monthly allowance'; END IF;
  groom:=public.schedule_hotel_groom(r1,'2027-02-08 09:00+02','2027-02-08 10:00+02',pkg,NULL,NULL);
  IF (SELECT invoice_id FROM public.bookings WHERE id=groom) IS NOT NULL THEN RAISE EXCEPTION 'Hotel groom must not create a separate invoice'; END IF;
  IF NOT (SELECT loyalty_free_groom FROM public.grooming_booking_details WHERE booking_id=groom) THEN RAISE EXCEPTION 'Grooming record must show redeemed perk'; END IF;
  inv:=public.hotel_review_action(h,'confirm','{}');
  IF (SELECT invoice_id FROM public.bookings WHERE id=groom) IS DISTINCT FROM inv THEN RAISE EXCEPTION 'Groom must link to combined hotel invoice'; END IF;
  IF (SELECT unit_price FROM public.invoice_items WHERE invoice_id=inv AND description LIKE '%hotel stay groom:%monthly daycare free groom%' LIMIT 1) IS DISTINCT FROM 0::numeric THEN RAISE EXCEPTION 'Combined invoice must keep package R0'; END IF;
  BEGIN
   UPDATE public.hotel_grooming_requests SET use_daycare_free_groom=false WHERE id=r1;
   RAISE EXCEPTION 'Issued free groom was editable';
  EXCEPTION WHEN OTHERS THEN IF SQLERRM NOT LIKE '%already invoiced%' THEN RAISE; END IF; END;
  UPDATE public.bookings SET status='cancelled' WHERE id=groom;
  IF NOT public.daycare_free_groom_available(t,pet,'2027-02-15',NULL) THEN RAISE EXCEPTION 'Cancelled scheduled groom must release its allowance'; END IF;
  RAISE EXCEPTION USING ERRCODE='P0002',MESSAGE='HOTEL_DAYCARE_FREE_GROOM_PASSED_ROLLBACK';
 EXCEPTION WHEN no_data_found THEN IF SQLERRM<>'HOTEL_DAYCARE_FREE_GROOM_PASSED_ROLLBACK' THEN RAISE; END IF; END;
END $$;