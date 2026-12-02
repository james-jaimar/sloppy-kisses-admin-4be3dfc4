DO $$
DECLARE before text; def text;
BEGIN
 SELECT pg_get_functiondef('public.hotel_details_auto_invoice()'::regprocedure) INTO before;
 def:=replace(before,'IF v_booking.invoice_id IS NOT NULL AND public._invoice_locked(v_booking.invoice_id) THEN','IF v_booking.invoice_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.invoices i WHERE i.id=v_booking.invoice_id AND i.status<>''draft'') THEN');
 IF def=before THEN RAISE EXCEPTION 'Hotel invoice protection branch differs from expected source'; END IF;
 EXECUTE def;
END $$;