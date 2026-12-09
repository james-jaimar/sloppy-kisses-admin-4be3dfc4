DO $m$ DECLARE d text;
  a text := 'v_defer:=v_b.service_type IN (''grooming_inhouse'',''grooming_mobile'') AND v_release>v_today;';
  c text := '-- Repeat series: only the first visit';
BEGIN
  d := pg_get_functiondef('public.ensure_booking_invoice_before_hotel_review(uuid)'::regprocedure);
  IF position(a IN d)=0 OR position(c IN d)=0 THEN RAISE EXCEPTION 'anchors not found'; END IF;
  d := replace(d, a, 'v_defer:=v_b.service_type=''grooming_inhouse'' AND v_release>v_today;');
  d := replace(d, c, '-- Mobile grooming: issue now, payable the day before the visit.
  IF v_b.service_type=''grooming_mobile'' THEN
    v_issue:=v_today;
    v_due:=GREATEST(v_today,(v_b.start_at AT TIME ZONE ''Africa/Johannesburg'')::date-1);
  END IF;
  ' || c);
  EXECUTE d;
END $m$;

CREATE OR REPLACE FUNCTION public.mobile_groom_invoice_issued_notify()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
BEGIN
  IF NEW.invoice_id IS NOT NULL AND OLD.invoice_id IS NULL AND NEW.service_type='grooming_mobile'
     AND EXISTS (SELECT 1 FROM public.invoices i WHERE i.id=NEW.invoice_id AND i.status='issued' AND i.created_at > now() - interval '5 minutes')
     AND NOT EXISTS (SELECT 1 FROM public.notification_events n WHERE n.invoice_id=NEW.invoice_id AND n.event_type='invoice_issued') THEN
    INSERT INTO public.notification_events(tenant_id,customer_id,invoice_id,booking_id,event_type,channel,status,payload)
    VALUES (NEW.tenant_id,NEW.customer_id,NEW.invoice_id,NEW.id,'invoice_issued','email','pending',jsonb_build_object('mobile_immediate',true));
  END IF;
  RETURN NEW;
END $f$;
REVOKE ALL ON FUNCTION public.mobile_groom_invoice_issued_notify() FROM public, anon, authenticated;
DROP TRIGGER IF EXISTS bookings_mobile_invoice_issued_notify ON public.bookings;
CREATE TRIGGER bookings_mobile_invoice_issued_notify AFTER UPDATE OF invoice_id ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.mobile_groom_invoice_issued_notify();

UPDATE public.message_templates
   SET body = replace(body, 'Once staff confirms your stay, we will send the tax invoice with the applicable payment amount and dates.',
                      'Your tax invoice has been emailed to you with the deposit due now and the date the balance is due. You can pay online from the invoice link.')
 WHERE event_code='hotel_quote_accepted' AND body LIKE '%Once staff confirms your stay, we will send the tax invoice%';