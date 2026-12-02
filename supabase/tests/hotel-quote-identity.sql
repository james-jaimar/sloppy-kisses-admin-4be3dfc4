-- Staff/public acceptance and hotel/cattery use the same quote throughout.
-- Every temporary row, notification and sync queue change is rolled back.
DO $$
#variable_conflict use_variable
DECLARE t uuid; c uuid; p uuid; actor uuid; b uuid; rate text; service public.service_type;
  species text; eid uuid; inv uuid; standalone uuid; accepted_booking uuid; original_quote jsonb;
BEGIN
  SELECT auth_user_id INTO actor FROM public.profiles WHERE user_type='platform' AND auth_user_id IS NOT NULL LIMIT 1;
  IF actor IS NULL THEN RAISE EXCEPTION 'Authorized test actor unavailable'; END IF;
  PERFORM set_config('request.jwt.claim.sub',actor::text,true);
  BEGIN
    FOREACH species IN ARRAY ARRAY['dog','cat'] LOOP
      SELECT pets.tenant_id,pets.customer_id,pets.id,rc.accommodation_type INTO t,c,p,rate
      FROM public.pets JOIN public.hotel_rate_cards rc ON rc.tenant_id=pets.tenant_id
        AND rc.species=pets.species::text AND rc.active WHERE pets.species::text=species LIMIT 1;
      IF p IS NULL OR NOT public.user_has_permission(t,'bookings.edit') THEN RAISE EXCEPTION 'Missing % fixture or permission',species; END IF;
      service:=CASE WHEN species='cat' THEN 'hotel_cat'::public.service_type ELSE 'hotel_dog'::public.service_type END;
      INSERT INTO public.bookings(tenant_id,customer_id,booking_number,service_type,status,source,start_at,end_at,start_date,end_date,suppress_initial_emails)
      VALUES(t,c,'TEST-QUOTE-IDENTITY-'||gen_random_uuid(),service,'draft','staff_capture','2027-02-01 09:00+02','2027-02-08 09:00+02','2027-02-01','2027-02-08',true) RETURNING id INTO b;
      INSERT INTO public.booking_pets(tenant_id,booking_id,pet_id,accommodation_type) VALUES(t,b,p,rate);
      INSERT INTO public.hotel_booking_details(tenant_id,booking_id,accommodation_type) VALUES(t,b,rate);
      eid:=public.hotel_review_action(b,'estimate','{}');
      IF public.accept_estimate(eid) IS DISTINCT FROM b OR public.accept_estimate(eid) IS DISTINCT FROM b THEN RAISE EXCEPTION '% staff acceptance must reuse booking',species; END IF;
      SELECT jsonb_build_object('number',estimate_number,'token',public_token,'accepted_at',accepted_at,'total',total) INTO original_quote FROM public.estimates WHERE id=eid;
      PERFORM public.hotel_review_action(b,'save','{}');
      inv:=public.hotel_review_action(b,'confirm','{}');
      IF (SELECT count(*) FROM public.estimates WHERE booking_id=b)<>1 THEN RAISE EXCEPTION '% confirmation created duplicate quote',species; END IF;
      IF (SELECT jsonb_build_object('number',estimate_number,'token',public_token,'accepted_at',accepted_at,'total',total) FROM public.estimates WHERE id=eid) IS DISTINCT FROM original_quote THEN RAISE EXCEPTION '% confirmation changed agreed quote identity/terms',species; END IF;
      IF (SELECT converted_invoice_id FROM public.estimates WHERE id=eid) IS DISTINCT FROM inv OR public.hotel_review_action(b,'confirm','{}') IS DISTINCT FROM inv THEN RAISE EXCEPTION '% confirmation must reuse quote/invoice',species; END IF;

      -- Standalone staff quote (Quotes -> New quote) creates its stay on acceptance.
      INSERT INTO public.estimates(tenant_id,customer_id,estimate_number,status,issue_date,expiry_date,service_type,start_at,end_at,accommodation_type,pet_ids,extras,subtotal,total)
      SELECT tenant_id,customer_id,'TEST-STANDALONE-'||gen_random_uuid(),'sent',CURRENT_DATE,CURRENT_DATE+14,service_type,start_at,end_at,accommodation_type,pet_ids,extras,subtotal,total FROM public.estimates WHERE id=eid RETURNING id INTO standalone;
      INSERT INTO public.estimate_items(tenant_id,estimate_id,description,quantity,unit_price,line_total,sort_order)
      SELECT tenant_id,standalone,description,quantity,unit_price,line_total,sort_order FROM public.estimate_items WHERE estimate_id=eid;
      accepted_booking:=public.accept_estimate(standalone);
      IF accepted_booking IS NULL OR public.accept_estimate(standalone) IS DISTINCT FROM accepted_booking THEN RAISE EXCEPTION '% standalone acceptance retry duplicated stay',species; END IF;
      inv:=public.hotel_review_action(accepted_booking,'confirm','{}');
      IF (SELECT count(*) FROM public.estimates WHERE booking_id=accepted_booking)<>1 OR (SELECT converted_invoice_id FROM public.estimates WHERE id=standalone) IS DISTINCT FROM inv THEN RAISE EXCEPTION '% standalone confirmation duplicated quote',species; END IF;
    END LOOP;
    RAISE EXCEPTION USING ERRCODE='P0002',MESSAGE='QUOTE_IDENTITY_ROLLBACK';
  EXCEPTION WHEN no_data_found THEN IF SQLERRM<>'QUOTE_IDENTITY_ROLLBACK' THEN RAISE; END IF; END;
END $$;