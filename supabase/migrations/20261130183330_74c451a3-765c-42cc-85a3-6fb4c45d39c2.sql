ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS recurring_hold boolean NOT NULL DEFAULT false;
ALTER TABLE public.invoicing_settings ADD COLUMN IF NOT EXISTS recurring_invoice_reminder_days integer NOT NULL DEFAULT 3;
ALTER TABLE public.invoicing_settings ADD CONSTRAINT invoicing_settings_recurring_reminder_days_range CHECK (recurring_invoice_reminder_days BETWEEN 0 AND 60);
CREATE INDEX IF NOT EXISTS invoices_recurring_hold_idx ON public.invoices(tenant_id) WHERE recurring_hold AND status='draft';

CREATE OR REPLACE FUNCTION public.ensure_booking_invoice_before_hotel_review(p_booking_id uuid)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_b public.bookings; v_id uuid; v_terms integer; v_num text; v_issue date; v_due date;
  v_service_key text; v_release date; v_defer boolean; v_hold boolean := false; v_today date;
BEGIN
  SELECT * INTO v_b FROM public.bookings WHERE id = p_booking_id;
  IF v_b.id IS NULL THEN RETURN NULL; END IF;
  IF v_b.invoice_id IS NOT NULL THEN RETURN v_b.invoice_id; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(COALESCE(v_b.booking_group_id,v_b.id)::text,0));
  SELECT invoice_id INTO v_id FROM public.bookings WHERE id=p_booking_id; IF v_id IS NOT NULL THEN RETURN v_id; END IF;
  IF v_b.booking_group_id IS NOT NULL THEN
    SELECT s.invoice_id INTO v_id FROM public.bookings s JOIN public.invoices i ON i.id = s.invoice_id
    WHERE s.booking_group_id = v_b.booking_group_id AND s.tenant_id = v_b.tenant_id AND s.customer_id = v_b.customer_id
      AND s.invoice_id IS NOT NULL AND (s.start_at AT TIME ZONE 'Africa/Johannesburg')::date IS NOT DISTINCT FROM (v_b.start_at AT TIME ZONE 'Africa/Johannesburg')::date
      AND i.status::text NOT IN ('cancelled', 'paid')
    ORDER BY s.created_at LIMIT 1;
    IF v_id IS NOT NULL THEN UPDATE public.bookings SET invoice_id = v_id WHERE id = p_booking_id; RETURN v_id; END IF;
  END IF;
  v_service_key := CASE WHEN v_b.service_type::text = 'hotel_cat' THEN 'hotel_dog' ELSE v_b.service_type::text END;
  SELECT COALESCE(NULLIF(service_terms ->> v_service_key, '')::integer, payment_terms_days, 14) INTO v_terms
  FROM public.invoicing_settings WHERE tenant_id = v_b.tenant_id;
  v_terms := COALESCE(v_terms, 14);
  IF v_b.start_at IS NOT NULL AND v_b.start_at::date > CURRENT_DATE THEN v_issue := v_b.start_at::date; v_due := v_b.start_at::date;
  ELSE v_issue := CURRENT_DATE; v_due := CURRENT_DATE + v_terms; END IF;
  v_today := (now() AT TIME ZONE 'Africa/Johannesburg')::date;
  v_release:=public.grooming_invoice_release_day(v_b.tenant_id,v_b.start_at);
  v_defer:=v_b.service_type IN ('grooming_inhouse','grooming_mobile') AND v_release>v_today;
  IF v_b.service_type IN ('grooming_inhouse','grooming_mobile') THEN
    v_issue:=GREATEST(v_release,v_today);
    v_due:=CASE WHEN (v_b.start_at AT TIME ZONE 'Africa/Johannesburg')::date>v_today THEN GREATEST(v_issue,(v_b.start_at AT TIME ZONE 'Africa/Johannesburg')::date) ELSE v_issue+v_terms END;
  END IF;
  -- Repeat series: only the first visit is invoiced as normal; later future visits stay internal drafts for staff to issue.
  IF v_b.recurring_rule_id IS NOT NULL AND v_b.start_at IS NOT NULL AND (v_b.start_at AT TIME ZONE 'Africa/Johannesburg')::date > v_today THEN
    v_hold := EXISTS (SELECT 1 FROM public.bookings o WHERE o.recurring_rule_id=v_b.recurring_rule_id AND o.tenant_id=v_b.tenant_id AND o.id<>v_b.id
                        AND o.status::text NOT IN ('cancelled','no_show')
                        AND (o.start_at AT TIME ZONE 'Africa/Johannesburg')::date < (v_b.start_at AT TIME ZONE 'Africa/Johannesburg')::date)
           OR EXISTS (SELECT 1 FROM public.recurring_rules r WHERE r.id=v_b.recurring_rule_id AND r.start_date < (v_b.start_at AT TIME ZONE 'Africa/Johannesburg')::date);
  END IF;
  v_num := public.next_invoice_number(v_b.tenant_id);
  INSERT INTO public.invoices(tenant_id, customer_id, invoice_number, status, notes, issue_date, due_date, scheduled_release_date, recurring_hold)
  VALUES (v_b.tenant_id, v_b.customer_id, v_num,
    CASE WHEN v_defer OR v_hold THEN 'draft'::public.billing_status ELSE 'issued'::public.billing_status END,
    'Booking ' || COALESCE(v_b.booking_number, ''), v_issue, v_due,
    CASE WHEN v_hold THEN NULL WHEN v_defer THEN v_release ELSE NULL END, v_hold)
  RETURNING id INTO v_id;
  UPDATE public.bookings SET invoice_id = v_id WHERE id = p_booking_id;
  RETURN v_id;
END;
$function$;