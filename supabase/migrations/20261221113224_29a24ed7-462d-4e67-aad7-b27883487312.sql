ALTER TABLE public.daycare_enrolments
  ADD COLUMN IF NOT EXISTS monthly_price_override numeric(12,2)
  CONSTRAINT daycare_enrolments_price_override_check CHECK (monthly_price_override IS NULL OR monthly_price_override >= 0);

COMMENT ON COLUMN public.daycare_enrolments.monthly_price_override IS
  'Exact monthly amount for this dog instead of the plan price; no additional-dog discount is taken off it.';

CREATE OR REPLACE FUNCTION public._daycare_billing_rows(p_tenant_id uuid, p_period_start date)
 RETURNS TABLE(enrolment_id uuid, customer_id uuid, customer_name text, customer_email text, pet_name text, plan_name text, end_date date, notice_label text, days_used integer, days_all integer, base_amount numeric, discount_pct numeric, amount numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
           COALESCE(e.monthly_price_override, dp.price, 0) AS plan_price,
           (e.monthly_price_override IS NOT NULL) AS special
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
  -- A special price is the exact amount for that dog: no additional-dog discount on top.
  SELECT r.id, r.customer_id, r.customer_name, r.customer_email, r.pet_name, r.plan_name, r.end_date, r.notice_label,
         r.days_used, r.days_all, r.base_amount,
         (CASE WHEN r.rn > 1 AND NOT r.special THEN pct.p ELSE 0 END)::numeric,
         (r.base_amount - ROUND(r.base_amount * (CASE WHEN r.rn > 1 AND NOT r.special THEN pct.p ELSE 0 END) / 100.0, 2))::numeric
  FROM ranked r CROSS JOIN pct;
$function$;

CREATE OR REPLACE FUNCTION public.daycare_prorata_quote(p_enrolment_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  e public.daycare_enrolments;
  v_price numeric(12,2);
  v_plan text;
  v_ms date;
  v_me date;
  v_days text[];
  v_total int;
  v_billed int;
  v_closed int;
  v_amount numeric(12,2);
BEGIN
  SELECT * INTO e FROM public.daycare_enrolments WHERE id = p_enrolment_id;
  IF e.id IS NULL OR e.start_date IS NULL THEN RETURN NULL; END IF;

  SELECT COALESCE(dp.price,0), dp.name INTO v_price, v_plan
  FROM public.daycare_plans dp WHERE dp.id = e.daycare_plan_id;
  v_price := COALESCE(e.monthly_price_override, v_price, 0);

  v_ms := date_trunc('month', e.start_date)::date;
  v_me := (v_ms + INTERVAL '1 month - 1 day')::date;
  IF e.end_date IS NOT NULL AND e.end_date < v_me THEN v_me := e.end_date; END IF;

  v_days := COALESCE(e.selected_days, ARRAY['mon','tue','wed','thu','fri']::text[]);

  SELECT count(*) INTO v_total
  FROM generate_series(v_ms, (date_trunc('month', e.start_date) + INTERVAL '1 month - 1 day')::date, INTERVAL '1 day') d
  WHERE lower(to_char(d, 'Dy')) = ANY (v_days)
    AND NOT public.is_closed(e.tenant_id, d::date, 'daycare', true);

  SELECT count(*) INTO v_billed
  FROM generate_series(e.start_date, v_me, INTERVAL '1 day') d
  WHERE lower(to_char(d, 'Dy')) = ANY (v_days)
    AND NOT public.is_closed(e.tenant_id, d::date, 'daycare', true);

  SELECT count(*) INTO v_closed
  FROM generate_series(e.start_date, v_me, INTERVAL '1 day') d
  WHERE lower(to_char(d, 'Dy')) = ANY (v_days)
    AND public.is_closed(e.tenant_id, d::date, 'daycare', true);

  IF COALESCE(v_total,0) = 0 THEN RETURN NULL; END IF;

  v_amount := ROUND(v_price * v_billed::numeric / v_total::numeric, 2);

  RETURN jsonb_build_object(
    'enrolment_id', e.id,
    'plan_name', v_plan,
    'plan_price', v_price,
    'days_total', v_total,
    'days_billed', v_billed,
    'days_closed', COALESCE(v_closed,0),
    'amount', v_amount,
    'period_start', e.start_date,
    'period_end', v_me,
    'is_partial', e.start_date <> v_ms
  );
END;
$function$;