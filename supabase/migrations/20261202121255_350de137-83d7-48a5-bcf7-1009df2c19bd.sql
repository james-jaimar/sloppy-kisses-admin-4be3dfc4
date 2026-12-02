DO $migration$
DECLARE d text; needle text; replacement text;
BEGIN
 SELECT pg_get_functiondef('hotel_private.hotel_review_action(uuid,text,jsonb)'::regprocedure) INTO d;
 needle := '   IF r.estimate_id IS NOT NULL THEN UPDATE public.estimates SET status=''expired'',hold_until=NULL,hold_expires_at=NULL WHERE id=r.estimate_id AND converted_invoice_id IS NULL AND status<>''accepted''; END IF;';
 IF position(needle IN d)=0 THEN RAISE EXCEPTION 'Expected review-note expiration block not found'; END IF;
 d:=replace(d,needle,'   -- Review notes are not a new commercial quote; pricing changes have their own invalidation triggers.');
 needle:='estimate_id=CASE WHEN EXISTS(SELECT 1 FROM public.estimates et WHERE et.id=r.estimate_id AND et.status=''accepted'') THEN r.estimate_id ELSE NULL END';
 IF position(needle IN d)=0 THEN RAISE EXCEPTION 'Expected review quote pointer block not found'; END IF;
 d:=replace(d,needle,'estimate_id=r.estimate_id');
 needle:='   INSERT INTO public.estimates(tenant_id,customer_id,estimate_number,status,issue_date,expiry_date,service_type,start_at,end_at,accommodation_type,pet_ids,booking_id,extras,notes)';
 IF position(needle IN d)=0 THEN RAISE EXCEPTION 'Expected quote creation block not found'; END IF;
 replacement:=$reuse$   -- One quote continues through preparation, acceptance and confirmation.
   -- Booking/review locks above serialize retries; changed stays explicitly
   -- invalidate their quote elsewhere. Never reprice accepted terms here.
   SELECT et.id INTO e FROM public.estimates et
    WHERE et.id=r.estimate_id AND et.tenant_id=b.tenant_id
      AND et.customer_id=b.customer_id AND et.booking_id=b.id
      AND et.status IN ('draft','sent','accepted') AND et.converted_invoice_id IS NULL
    FOR UPDATE;
   IF e IS NOT NULL THEN
     IF p_action='approve' THEN
       IF NOT EXISTS(SELECT 1 FROM public.estimate_items it WHERE it.estimate_id=e)
          OR NOT EXISTS(SELECT 1 FROM public.estimates et WHERE et.id=e AND et.total>0) THEN
         RAISE EXCEPTION 'No priced stay lines; check the rate settings';
       END IF;
       UPDATE public.hotel_booking_reviews SET approved_at=now(),approved_by=auth.uid() WHERE booking_id=b.id;
     END IF;
     RETURN e;
   END IF;
$reuse$ || needle;
 d:=replace(d,needle,replacement);
 EXECUTE d;
END $migration$;