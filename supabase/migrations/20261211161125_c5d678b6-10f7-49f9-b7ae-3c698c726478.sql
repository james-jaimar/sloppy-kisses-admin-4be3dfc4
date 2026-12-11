DO $patch$
DECLARE d text; old text := 'IF r.confirmed_at IS NOT NULL THEN RETURN b.invoice_id; END IF;'; anchor text := 'IF b.invoice_id IS NOT NULL OR r.verified_payment_id IS NOT NULL THEN RAISE EXCEPTION ''This stay already has an invoice; use its existing accounting workflow''; END IF;'; stop_at integer; start_at integer;
BEGIN
 d := pg_get_functiondef('hotel_private.hotel_review_action(uuid,text,jsonb)'::regprocedure);
 start_at:=strpos(d,old); stop_at:=strpos(d,anchor);
 IF start_at=0 OR stop_at<=start_at THEN RAISE EXCEPTION 'Existing confirmation guard not found'; END IF;
 d:=left(d,start_at-1)||$new$
    -- A real issued invoice is authoritative, including imported and item-linked bills.
    SELECT i.id INTO inv FROM public.invoices i
    WHERE i.tenant_id=b.tenant_id AND i.customer_id=b.customer_id
      AND i.status IN ('issued','part_paid','paid','overdue')
      AND (i.id=b.invoice_id OR i.booking_id=b.id OR EXISTS (
        SELECT 1 FROM public.invoice_items ii WHERE ii.invoice_id=i.id AND ii.tenant_id=b.tenant_id AND ii.booking_id=b.id))
    ORDER BY (i.id=b.invoice_id) DESC NULLS LAST,i.created_at,i.id LIMIT 1;
    IF inv IS NOT NULL THEN
      IF EXISTS (SELECT 1 FROM public.invoices i WHERE i.id<>inv AND i.tenant_id=b.tenant_id AND i.customer_id=b.customer_id
        AND i.status IN ('issued','part_paid','paid','overdue')
        AND (i.id=b.invoice_id OR i.booking_id=b.id OR EXISTS (
          SELECT 1 FROM public.invoice_items ii WHERE ii.invoice_id=i.id AND ii.tenant_id=b.tenant_id AND ii.booking_id=b.id))) THEN
        RAISE EXCEPTION 'Multiple issued invoices are linked to this stay; review the existing invoices';
      END IF;
      UPDATE public.hotel_booking_reviews SET confirmed_at=COALESCE(confirmed_at,now()),confirmed_by=COALESCE(confirmed_by,auth.uid()) WHERE booking_id=b.id;
      UPDATE public.bookings SET invoice_id=inv,status='confirmed',payment_hold_expires_at=NULL WHERE id=b.id;
      RETURN inv;
    END IF;
    IF r.confirmed_at IS NOT NULL THEN RAISE EXCEPTION 'Confirmed stay has no issued invoice; review its existing accounting workflow'; END IF;
    $new$||substr(d,stop_at);
 EXECUTE d;
END $patch$;

DO $repair$
DECLARE x record; repaired integer:=0; ids uuid[]; cutoff timestamptz;
BEGIN
 FOR x IN
   WITH links AS (
     SELECT tenant_id,booking_id,id invoice_id FROM public.invoices WHERE status IN ('issued','part_paid','paid','overdue')
     UNION SELECT i.tenant_id,ii.booking_id,i.id FROM public.invoice_items ii JOIN public.invoices i ON i.id=ii.invoice_id AND i.tenant_id=ii.tenant_id WHERE i.status IN ('issued','part_paid','paid','overdue')
     UNION SELECT i.tenant_id,b.id,i.id FROM public.bookings b JOIN public.invoices i ON i.id=b.invoice_id AND i.tenant_id=b.tenant_id WHERE i.status IN ('issued','part_paid','paid','overdue')
   )
   SELECT b.id,b.tenant_id,(array_agg(DISTINCT i.id))[1] invoice_id FROM public.bookings b
   JOIN links l ON l.booking_id=b.id AND l.tenant_id=b.tenant_id
   JOIN public.invoices i ON i.id=l.invoice_id AND i.customer_id=b.customer_id
   LEFT JOIN public.hotel_booking_reviews r ON r.booking_id=b.id
   WHERE b.service_type IN ('hotel_dog','hotel_cat') AND b.status IN ('draft','requested','needs_info','approved','pending_payment','confirmed')
     AND (r.confirmed_at IS NULL OR b.status<>'confirmed' OR b.invoice_id IS NULL)
   GROUP BY b.id,b.tenant_id HAVING count(DISTINCT i.id)=1
 LOOP
   SELECT COALESCE(array_agg(id),ARRAY[]::uuid[]) INTO ids FROM public.notification_events WHERE booking_id=x.id;
   INSERT INTO public.hotel_booking_reviews(tenant_id,booking_id,confirmed_at) VALUES(x.tenant_id,x.id,now())
     ON CONFLICT(booking_id) DO UPDATE SET confirmed_at=COALESCE(public.hotel_booking_reviews.confirmed_at,EXCLUDED.confirmed_at);
   UPDATE public.bookings SET invoice_id=x.invoice_id,status='confirmed',payment_hold_expires_at=NULL WHERE id=x.id;
   UPDATE public.notification_events SET status='skipped',error='Historical invoiced stay confirmation corrected; no resend required'
     WHERE booking_id=x.id AND NOT(id=ANY(ids)) AND status='pending';
   repaired:=repaired+1;
 END LOOP;
 RAISE NOTICE 'Corrected % invoiced hotel stays',repaired;
END $repair$;