DO $m$ DECLARE d text; old text := 'FROM public.hotel_booking_surcharges bs JOIN public.hotel_surcharges s ON s.id=bs.surcharge_id WHERE bs.booking_id=b.id;';
BEGIN
  d := pg_get_functiondef('hotel_private.hotel_review_action(uuid,text,jsonb)'::regprocedure);
  IF position(old IN d)=0 THEN RAISE EXCEPTION 'surcharge insert not found'; END IF;
  d := replace(d, old, old || '
   -- Shop items added to the previous quote carry forward.
   IF r.estimate_id IS NOT NULL AND r.estimate_id<>e THEN
     INSERT INTO public.estimate_items(tenant_id,estimate_id,booking_id,description,quantity,unit_price,line_total,product_id,sort_order)
     SELECT b.tenant_id,e,b.id,ei.description,ei.quantity,ei.unit_price,ei.line_total,ei.product_id,900+COALESCE(ei.sort_order,0)
       FROM public.estimate_items ei WHERE ei.estimate_id=r.estimate_id AND ei.product_id IS NOT NULL AND ei.tenant_id=b.tenant_id;
   END IF;');
  EXECUTE d;
END $m$;