ALTER TABLE public.daycare_workflow_settings
  ADD COLUMN IF NOT EXISTS extra_dog_discount_pct numeric(5,2) NOT NULL DEFAULT 10
  CHECK (extra_dog_discount_pct >= 0 AND extra_dog_discount_pct <= 100);

CREATE OR REPLACE FUNCTION public._daycare_billing_rows(p_tenant_id uuid, p_period_start date)
RETURNS TABLE(enrolment_id uuid, customer_id uuid, customer_name text, customer_email text, pet_name text, plan_name text,
              end_date date, notice_label text, days_used integer, days_all integer,
              base_amount numeric, discount_pct numeric, amount numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $fn$
  WITH pe AS (SELECT (date_trunc('month', p_period_start) + INTERVAL '1 month - 1 day')::date AS d),
  pct AS (SELECT COALESCE((SELECT w.extra_dog_discount_pct FROM public.daycare_workflow_settings w WHERE w.tenant_id = p_tenant_id), 0) AS p),
  base AS (
    SELECT e.id, e.customer_id, c.full_name::text AS customer_name, c.email::text AS customer_email,
           pt.name::text AS pet_name, dp.name::text AS plan_name, e.end_date,
           to_char(e.notice_given_at, 'DD Mon YYYY') AS notice_label,
           CASE WHEN e.end_date IS NOT NULL AND e.end_date < pe.d
                THEN public._daycare_count_days(p_period_start, e.end_date, e.selected_days) END AS days_used,
           CASE WHEN e.end_date IS NOT NULL AND e.end_date < pe.d
                THEN public._daycare_count_days(p_period_start, pe.d, e.selected_days) END AS days_all,
           COALESCE(dp.price, 0) AS plan_price
    FROM public.daycare_enrolments e
    CROSS JOIN pe
    LEFT JOIN public.daycare_plans dp ON dp.id = e.daycare_plan_id
    LEFT JOIN public.customers c ON c.id = e.customer_id
    LEFT JOIN public.pets pt ON pt.id = e.pet_id
    WHERE e.tenant_id = p_tenant_id AND COALESCE(e.active, true)
      AND COALESCE(e.start_date, p_period_start) <= pe.d
      AND (e.end_date IS NULL OR e.end_date >= p_period_start)
      AND NOT (e.paused_from IS NOT NULL AND e.paused_from <= p_period_start
               AND COALESCE(e.paused_to, DATE '9999-12-31') >= pe.d)
      AND NOT EXISTS (SELECT 1 FROM public.invoice_items ii JOIN public.invoices inv ON inv.id = ii.invoice_id
        WHERE ii.source_type = 'daycare_enrolment_prorata' AND ii.source_id = e.id
          AND inv.billing_period_end BETWEEN p_period_start AND pe.d)
      AND NOT public._daycare_billed_in_xero(p_tenant_id, e.customer_id, p_period_start)
  ),
  priced AS (
    SELECT b.*, (CASE WHEN b.days_all IS NOT NULL AND b.days_all > 0
                      THEN ROUND(b.plan_price * b.days_used / b.days_all, 2)
                      ELSE b.plan_price END)::numeric AS base_amount
    FROM base b
  ),
  ranked AS (
    SELECT p.*, row_number() OVER (PARTITION BY p.customer_id ORDER BY p.base_amount DESC, p.id) AS rn FROM priced p
  )
  SELECT r.id, r.customer_id, r.customer_name, r.customer_email, r.pet_name, r.plan_name, r.end_date, r.notice_label,
         r.days_used, r.days_all, r.base_amount,
         (CASE WHEN r.rn > 1 THEN pct.p ELSE 0 END)::numeric,
         (r.base_amount - ROUND(r.base_amount * (CASE WHEN r.rn > 1 THEN pct.p ELSE 0 END) / 100.0, 2))::numeric
  FROM ranked r CROSS JOIN pct;
$fn$;
REVOKE ALL ON FUNCTION public._daycare_billing_rows(uuid, date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._daycare_billing_rows(uuid, date) TO service_role;

CREATE OR REPLACE FUNCTION public.generate_monthly_daycare_invoices(p_tenant_id uuid, p_period_start date, p_preview boolean DEFAULT false, p_issue boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_pe date; v_period_label text; v_created_invoices int := 0; v_added_lines int := 0;
  v_before_invoices int; r record; v_inv uuid; v_desc text;
  v_next_sort integer; v_total numeric(12,2) := 0; v_customers int := 0; v_issued int := 0;
  v_due_day smallint; v_due date; v_ids uuid[] := '{}'; v_credit_total numeric(12,2) := 0;
  v_credit_lines int := 0; v_xero_customers int := 0; v_discount numeric(12,2) := 0; v_account text;
BEGIN
  IF NOT public.user_has_permission(p_tenant_id, 'invoicing.run_monthly') AND NOT public.is_platform_owner() THEN
    RAISE EXCEPTION 'Missing permission invoicing.run_monthly';
  END IF;
  v_pe := (date_trunc('month', p_period_start) + INTERVAL '1 month - 1 day')::date;
  v_period_label := to_char(p_period_start, 'Mon YYYY');

  IF p_preview THEN
    SELECT COUNT(DISTINCT b.customer_id), COUNT(*), COALESCE(SUM(b.amount),0), COALESCE(SUM(b.base_amount - b.amount),0)
      INTO v_customers, v_added_lines, v_total, v_discount
    FROM public._daycare_billing_rows(p_tenant_id, p_period_start) b;
    SELECT COUNT(DISTINCT e.customer_id) INTO v_xero_customers
    FROM public.daycare_enrolments e
    WHERE e.tenant_id = p_tenant_id AND COALESCE(e.active, true)
      AND public._daycare_billed_in_xero(p_tenant_id, e.customer_id, p_period_start);
    SELECT COUNT(*), COALESCE(SUM(amount_zar),0) INTO v_credit_lines, v_credit_total
      FROM public.hotel_daycare_credits WHERE tenant_id = p_tenant_id AND status = 'pending';
    RETURN jsonb_build_object('preview', true, 'customers', v_customers, 'lines', v_added_lines,
      'total', v_total - v_credit_total, 'gross_total', v_total,
      'hotel_credit_lines', v_credit_lines, 'hotel_credit_total', v_credit_total,
      'xero_invoiced_customers', v_xero_customers, 'extra_dog_discount_total', v_discount,
      'period_start', p_period_start, 'period_end', v_pe, 'period_label', v_period_label);
  END IF;

  SELECT COALESCE(billing_due_day, 1) INTO v_due_day FROM public.invoicing_settings WHERE tenant_id = p_tenant_id;
  v_due := (date_trunc('month', p_period_start) + ((COALESCE(v_due_day,1) - 1) || ' days')::interval)::date;
  SELECT NULLIF(btrim(service_account_codes->>'daycare'), '') INTO v_account FROM public.xero_settings WHERE tenant_id = p_tenant_id;

  FOR r IN SELECT * FROM public._daycare_billing_rows(p_tenant_id, p_period_start) ORDER BY customer_id, discount_pct, base_amount DESC
  LOOP
    v_desc := 'Daycare — ' || COALESCE(r.plan_name, 'Drop-in')
              || CASE WHEN r.pet_name IS NOT NULL THEN ' (' || r.pet_name || ')' ELSE '' END
              || ' — ' || v_period_label;
    IF r.days_all IS NOT NULL THEN
      v_desc := v_desc || ' · final month, ' || r.days_used || ' of ' || r.days_all || ' days to '
        || to_char(r.end_date, 'DD Mon') ||
        CASE WHEN r.notice_label IS NOT NULL THEN ' (notice given ' || r.notice_label || ')' ELSE '' END;
    END IF;
    IF r.discount_pct > 0 THEN
      v_desc := v_desc || ' · ' || trim(to_char(r.discount_pct, 'FM990.##'), '.') || '% additional-dog discount';
    END IF;

    SELECT count(*) INTO v_before_invoices FROM public.invoices
      WHERE tenant_id = p_tenant_id AND customer_id = r.customer_id AND status = 'draft' AND billing_period_start = p_period_start;
    v_inv := public.ensure_draft_invoice(p_tenant_id, r.customer_id, p_period_start, v_pe, 'Daycare — ' || v_period_label);
    IF v_before_invoices = 0 THEN v_created_invoices := v_created_invoices + 1; END IF;
    IF NOT (v_inv = ANY(v_ids)) THEN v_ids := array_append(v_ids, v_inv); END IF;
    SELECT COALESCE(MAX(sort_order),0)+1 INTO v_next_sort FROM public.invoice_items WHERE invoice_id = v_inv;
    BEGIN
      -- Line and invoice totals (including VAT) are worked out by the invoice line triggers.
      INSERT INTO public.invoice_items(tenant_id, invoice_id, description, quantity, unit_price, discount_pct, sort_order, source_type, source_id, xero_account_code)
      VALUES (p_tenant_id, v_inv, v_desc, 1, r.base_amount, r.discount_pct, v_next_sort, 'daycare_enrolment', r.enrolment_id, v_account);
      v_added_lines := v_added_lines + 1;
    EXCEPTION WHEN unique_violation THEN NULL;
    END;
  END LOOP;

  FOR r IN
    SELECT c.id AS credit_id, c.customer_id, c.amount_zar, c.nights, c.daily_rate_zar, p.name AS pet_name, b.booking_number
      FROM public.hotel_daycare_credits c
      LEFT JOIN public.pets p ON p.id = c.pet_id
      LEFT JOIN public.bookings b ON b.id = c.booking_id
     WHERE c.tenant_id = p_tenant_id AND c.status = 'pending' AND c.amount_zar > 0
  LOOP
    v_inv := public.ensure_draft_invoice(p_tenant_id, r.customer_id, p_period_start, v_pe, 'Daycare — ' || v_period_label);
    IF NOT (v_inv = ANY(v_ids)) THEN v_ids := array_append(v_ids, v_inv); END IF;
    SELECT COALESCE(MAX(sort_order),0)+1 INTO v_next_sort FROM public.invoice_items WHERE invoice_id = v_inv;
    INSERT INTO public.invoice_items(tenant_id, invoice_id, description, quantity, unit_price, sort_order, source_type, source_id, xero_account_code)
    VALUES (p_tenant_id, v_inv,
      'Credit — hotel stay ' || COALESCE(r.booking_number,'')
        || CASE WHEN r.pet_name IS NOT NULL THEN ' (' || r.pet_name || ')' ELSE '' END
        || ' · ' || r.nights || ' day' || CASE WHEN r.nights = 1 THEN '' ELSE 's' END || ' daycare not used',
      1, -r.amount_zar, v_next_sort, 'hotel_daycare_credit', r.credit_id, v_account);
    UPDATE public.hotel_daycare_credits SET status = 'applied', applied_invoice_id = v_inv, updated_at = now() WHERE id = r.credit_id;
    v_credit_lines := v_credit_lines + 1;
    v_credit_total := v_credit_total + r.amount_zar;
  END LOOP;

  IF p_issue THEN
    UPDATE public.invoices SET status = 'issued', issue_date = COALESCE(issue_date, CURRENT_DATE),
           due_date = COALESCE(due_date, v_due), updated_at = now()
     WHERE id = ANY(v_ids) AND status = 'draft';
    GET DIAGNOSTICS v_issued = ROW_COUNT;
  END IF;

  RETURN jsonb_build_object('preview', false, 'invoices', v_created_invoices, 'lines', v_added_lines,
    'hotel_credit_lines', v_credit_lines, 'hotel_credit_total', v_credit_total, 'issued', v_issued,
    'invoice_ids', to_jsonb(v_ids), 'period_start', p_period_start, 'period_end', v_pe, 'period_label', v_period_label);
END;
$function$;

CREATE OR REPLACE FUNCTION public.preview_monthly_daycare_breakdown(p_tenant_id uuid, p_period_start date)
 RETURNS TABLE(enrolment_id uuid, customer_id uuid, customer_name text, customer_email text, pet_name text, plan_name text, end_date date, amount numeric)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.user_has_permission(p_tenant_id, 'invoicing.run_monthly') AND NOT public.is_platform_owner() THEN
    RAISE EXCEPTION 'Missing permission invoicing.run_monthly';
  END IF;
  RETURN QUERY
  SELECT b.enrolment_id, b.customer_id, b.customer_name, b.customer_email, b.pet_name,
    (b.plan_name || CASE WHEN b.discount_pct > 0
       THEN ' · ' || trim(to_char(b.discount_pct, 'FM990.##'), '.') || '% additional-dog discount' ELSE '' END)::text,
    b.end_date, b.amount
  FROM public._daycare_billing_rows(p_tenant_id, p_period_start) b
  ORDER BY b.customer_name, b.discount_pct, b.pet_name;
END $function$;