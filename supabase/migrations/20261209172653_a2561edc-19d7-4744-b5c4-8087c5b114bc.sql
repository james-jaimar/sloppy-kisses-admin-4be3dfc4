DO $$
DECLARE n integer;
BEGIN
 UPDATE public.invoices i SET due_date = x.visit_date - 1,
   status = CASE WHEN i.status='draft' THEN 'issued'::public.billing_status ELSE i.status END,
   issue_date = CASE WHEN i.status='draft' THEN '2026-12-09'::date ELSE i.issue_date END,
   scheduled_release_date = NULL
 FROM (SELECT i2.id, min((b.start_at AT TIME ZONE 'Africa/Johannesburg')::date) visit_date
 FROM public.invoices i2 JOIN public.bookings b ON (b.invoice_id=i2.id OR b.id=i2.booking_id)
 WHERE i2.tenant_id='75cc6a9e-9d17-4268-92ee-8b595c842dee'
 AND i2.invoice_number IN ('INV-70465','INV-70466','INV-70469','INV-70470','INV-70471','INV-70473','INV-70474','INV-70301','INV-70384','INV-70186')
 AND b.service_type='grooming_mobile' AND b.start_at>='2026-12-10 00:00+02' AND b.status NOT IN ('cancelled','no_show')
 AND i2.status IN ('draft','issued','sent','part_paid','overdue') AND NOT i2.recurring_hold
 GROUP BY i2.id) x
 WHERE i.id=x.id;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>10 THEN RAISE EXCEPTION 'Expected ten mobile invoices, found %',n; END IF;
 INSERT INTO public.invoice_events(tenant_id,invoice_id,event_type,actor_label,payload)
 SELECT tenant_id,id,'payment_deadline_corrected','System',jsonb_build_object('reason','Approved forward mobile prepayment catch-up 9 Dec 2026','due_date',due_date)
 FROM public.invoices WHERE tenant_id='75cc6a9e-9d17-4268-92ee-8b595c842dee'
 AND invoice_number IN ('INV-70465','INV-70466','INV-70469','INV-70470','INV-70471','INV-70473','INV-70474','INV-70301','INV-70384','INV-70186');
END $$;