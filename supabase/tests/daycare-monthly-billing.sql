DO $$
DECLARE t uuid; actor uuid; pv jsonb; run jsonb; again jsonb; fam uuid; solo uuid; r record; n int; s numeric; msg text;
BEGIN
  SELECT tenant_id INTO t FROM public.daycare_enrolments LIMIT 1;
  SELECT auth_user_id INTO actor FROM public.profiles WHERE user_type='platform' AND auth_user_id IS NOT NULL LIMIT 1;
  PERFORM set_config('request.jwt.claim.sub', actor::text, true);
  UPDATE public.xero_settings SET auto_push=false WHERE tenant_id=t;
  UPDATE public.daycare_workflow_settings SET extra_dog_discount_pct=10 WHERE tenant_id=t;

  pv := public.generate_monthly_daycare_invoices(t, DATE '2027-01-01', true, false);
  IF (pv->>'xero_invoiced_customers')::int < 1 THEN RAISE EXCEPTION 'Expected families already invoiced in Xero: %', pv; END IF;
  IF EXISTS (SELECT 1 FROM public.preview_monthly_daycare_breakdown(t, DATE '2027-01-01') b
             WHERE public._daycare_billed_in_xero(t, b.customer_id, DATE '2027-01-01')) THEN
    RAISE EXCEPTION 'Preview lists a family already invoiced in Xero'; END IF;
  SELECT round(sum(amount),2) INTO s FROM public.preview_monthly_daycare_breakdown(t, DATE '2027-01-01');
  IF s <> (pv->>'gross_total')::numeric THEN RAISE EXCEPTION 'Preview list % differs from summary %', s, pv->>'gross_total'; END IF;

  run := public.generate_monthly_daycare_invoices(t, DATE '2027-01-01', false, false);
  IF (run->>'invoices')::int <> (pv->>'customers')::int OR (run->>'lines')::int <> (pv->>'lines')::int THEN
    RAISE EXCEPTION 'Run % differs from preview %', run, pv; END IF;
  SELECT round(sum(total),2) INTO s FROM public.invoices WHERE tenant_id=t AND status='draft' AND billing_period_start=DATE '2027-01-01';
  -- Pending hotel-stay credits come off the same invoices, so compare with the net preview total.
  IF s <> (pv->>'total')::numeric THEN RAISE EXCEPTION 'Invoice totals % differ from preview %', s, pv; END IF;
  IF EXISTS (SELECT 1 FROM public.invoices i WHERE i.tenant_id=t AND i.status='draft' AND i.billing_period_start=DATE '2027-01-01'
             AND public._daycare_billed_in_xero(t, i.customer_id, DATE '2027-01-01')) THEN
    RAISE EXCEPTION 'A family already invoiced in Xero was billed again'; END IF;

  -- Three dogs on the same R1,100 plan: 1100 + 990 + 990, VAT included.
  SELECT e.customer_id INTO fam FROM public.daycare_enrolments e JOIN public.daycare_plans p ON p.id=e.daycare_plan_id
   WHERE e.tenant_id=t AND e.active AND NOT public._daycare_billed_in_xero(t, e.customer_id, DATE '2027-01-01')
   GROUP BY e.customer_id HAVING count(*)=3 AND min(p.price)=1100 AND max(p.price)=1100 LIMIT 1;
  IF fam IS NOT NULL AND (SELECT total FROM public.invoices WHERE customer_id=fam AND status='draft' AND billing_period_start=DATE '2027-01-01') <> 3080
  THEN RAISE EXCEPTION 'Three-dog family should total 3080'; END IF;
  SELECT e.customer_id INTO solo FROM public.daycare_enrolments e JOIN public.daycare_plans p ON p.id=e.daycare_plan_id
   WHERE e.tenant_id=t AND e.active AND NOT public._daycare_billed_in_xero(t, e.customer_id, DATE '2027-01-01')
   GROUP BY e.customer_id HAVING count(*)=1 AND max(p.price)=1100 LIMIT 1;
  IF (SELECT total FROM public.invoices WHERE customer_id=solo AND status='draft' AND billing_period_start=DATE '2027-01-01') <> 1100
     OR (SELECT tax_total FROM public.invoices WHERE customer_id=solo AND status='draft' AND billing_period_start=DATE '2027-01-01') <> 143.48
  THEN RAISE EXCEPTION 'Single dog should total 1100 including 143.48 VAT'; END IF;
  SELECT count(*) INTO n FROM public.invoice_items ii JOIN public.invoices i ON i.id=ii.invoice_id
   WHERE i.tenant_id=t AND i.status='draft' AND i.billing_period_start=DATE '2027-01-01' AND ii.source_type='daycare_enrolment'
     AND ii.xero_account_code IS DISTINCT FROM (SELECT service_account_codes->>'daycare' FROM public.xero_settings WHERE tenant_id=t);
  IF n > 0 THEN RAISE EXCEPTION '% daycare lines miss the daycare sales account', n; END IF;

  -- Special monthly prices are charged exactly as entered, with no additional-dog discount on top.
  FOR r IN SELECT e.customer_id, sum(e.monthly_price_override) AS want FROM public.daycare_enrolments e
            WHERE e.tenant_id=t AND e.active AND NOT public._daycare_billed_in_xero(t, e.customer_id, DATE '2027-01-01')
            GROUP BY e.customer_id HAVING count(*) = count(e.monthly_price_override)
  LOOP
    SELECT COALESCE(sum(ii.line_total + COALESCE(ii.vat_amount,0)),0) INTO s FROM public.invoice_items ii JOIN public.invoices i ON i.id=ii.invoice_id
     WHERE i.customer_id=r.customer_id AND i.status='draft' AND i.billing_period_start=DATE '2027-01-01' AND ii.source_type='daycare_enrolment';
    IF abs(s - r.want) > 0.02 THEN RAISE EXCEPTION 'Special prices for % should total %, got %', r.customer_id, r.want, s; END IF;
  END LOOP;

  again := public.generate_monthly_daycare_invoices(t, DATE '2027-01-01', false, false);
  IF (again->>'lines')::int <> 0 OR (again->>'invoices')::int <> 0 THEN RAISE EXCEPTION 'Second run billed again: %', again; END IF;

  msg := format('preview=%s run=%s family3=%s', pv, run - 'invoice_ids', fam IS NOT NULL);
  RAISE EXCEPTION 'TEST PASSED, rolled back: %', msg;
END $$;
