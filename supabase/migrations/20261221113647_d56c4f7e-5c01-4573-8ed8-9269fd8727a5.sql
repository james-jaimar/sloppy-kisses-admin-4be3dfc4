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
    -- On equal prices the plan-priced dog takes the full-price place, so a special price never moves the discount.
    SELECT p.*, row_number() OVER (PARTITION BY p.customer_id ORDER BY p.base_amount DESC, p.special, p.id) AS rn FROM priced p
  )
  -- A special price is the exact amount for that dog: no additional-dog discount on top.
  SELECT r.id, r.customer_id, r.customer_name, r.customer_email, r.pet_name, r.plan_name, r.end_date, r.notice_label,
         r.days_used, r.days_all, r.base_amount,
         (CASE WHEN r.rn > 1 AND NOT r.special THEN pct.p ELSE 0 END)::numeric,
         (r.base_amount - ROUND(r.base_amount * (CASE WHEN r.rn > 1 AND NOT r.special THEN pct.p ELSE 0 END) / 100.0, 2))::numeric
  FROM ranked r CROSS JOIN pct;
$function$;