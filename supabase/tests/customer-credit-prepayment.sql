-- Payments in advance become customer credit, credit is used when a draft invoice is issued,
-- survives balance recalculation, and is handed back when the invoice is paid another way.
-- Every mutation in this test is rolled back before completion.
DO $test$
DECLARE
  tenant uuid := '75cc6a9e-9d17-4268-92ee-8b595c842dee';
  customer uuid; actor uuid; result jsonb; pay uuid;
  inv1 uuid := gen_random_uuid(); inv2 uuid := gen_random_uuid(); inv3 uuid := gen_random_uuid();
  t1 numeric; t2 numeric; t3 numeric; bal numeric; rec record; failed boolean;
BEGIN
  SELECT auth_user_id INTO actor FROM public.profiles WHERE user_type='platform' AND auth_user_id IS NOT NULL LIMIT 1;
  IF actor IS NULL THEN RAISE EXCEPTION 'Need an authorized test actor'; END IF;
  SELECT c.id INTO customer FROM public.customers c WHERE c.tenant_id=tenant
    AND NOT EXISTS (SELECT 1 FROM public.customer_credit_ledger l WHERE l.customer_id=c.id) LIMIT 1;
  IF customer IS NULL THEN RAISE EXCEPTION 'Need a customer without credit history'; END IF;
  PERFORM set_config('request.jwt.claim.sub', actor::text, true);

  BEGIN
    UPDATE public.invoicing_settings SET auto_apply_customer_credit = true WHERE tenant_id = tenant;

    -- Rejections
    failed := false;
    BEGIN PERFORM public.record_customer_prepayment(customer, 100, 'eft', NULL, current_date + 3, NULL);
    EXCEPTION WHEN OTHERS THEN failed := true; END;
    IF NOT failed THEN RAISE EXCEPTION 'A future payment date must be rejected'; END IF;
    failed := false;
    BEGIN PERFORM public.record_customer_prepayment(customer, 100, 'payfast', NULL, NULL, NULL);
    EXCEPTION WHEN OTHERS THEN failed := true; END;
    IF NOT failed THEN RAISE EXCEPTION 'An inactive payment method must be rejected'; END IF;
    failed := false;
    BEGIN PERFORM public.record_customer_prepayment(customer, 0, 'eft', NULL, NULL, NULL);
    EXCEPTION WHEN OTHERS THEN failed := true; END;
    IF NOT failed THEN RAISE EXCEPTION 'A zero amount must be rejected'; END IF;
    PERFORM set_config('request.jwt.claim.sub', gen_random_uuid()::text, true);
    failed := false;
    BEGIN PERFORM public.record_customer_prepayment(customer, 100, 'eft', NULL, NULL, NULL);
    EXCEPTION WHEN OTHERS THEN failed := true; END;
    IF NOT failed THEN RAISE EXCEPTION 'A caller without permission must be rejected'; END IF;
    PERFORM set_config('request.jwt.claim.sub', actor::text, true);
    IF EXISTS (SELECT 1 FROM public.customer_credit_ledger WHERE customer_id=customer) THEN
      RAISE EXCEPTION 'Rejected payments must not add credit'; END IF;

    -- 1. Payment in advance
    result := public.record_customer_prepayment(customer, 300, 'eft', 'TESTREF', NULL, 'rollback test');
    pay := (result->>'payment_id')::uuid;
    IF NOT EXISTS (SELECT 1 FROM public.payments WHERE id=pay AND customer_id=customer AND invoice_id IS NULL
                   AND amount=300 AND payment_method='eft' AND payment_reference='TESTREF' AND status='received') THEN
      RAISE EXCEPTION 'Payment in advance must be saved as a real payment'; END IF;
    IF NOT EXISTS (SELECT 1 FROM public.customer_credit_ledger WHERE customer_id=customer AND entry_type='overpayment'
                   AND amount=300 AND source_payment_id=pay) THEN
      RAISE EXCEPTION 'Payment in advance must add credit'; END IF;
    IF (result->>'balance')::numeric <> 300 THEN RAISE EXCEPTION 'Balance must be 300, got %', result->>'balance'; END IF;

    -- 2. Issuing a draft uses the credit
    INSERT INTO public.invoices(id, tenant_id, customer_id, invoice_number, status) VALUES
      (inv1, tenant, customer, 'TEST-CREDIT-1', 'draft'), (inv2, tenant, customer, 'TEST-CREDIT-2', 'draft'),
      (inv3, tenant, customer, 'TEST-CREDIT-3', 'draft');
    INSERT INTO public.invoice_items(tenant_id, invoice_id, description, quantity, unit_price, sort_order, vat_rate, vat_inclusive) VALUES
      (tenant, inv1, 'Test A', 1, 200, 0, 0, true), (tenant, inv2, 'Test B', 1, 250, 0, 0, true),
      (tenant, inv3, 'Test C', 1, 80, 0, 0, true);
    SELECT total INTO t1 FROM public.invoices WHERE id=inv1;
    SELECT total INTO t2 FROM public.invoices WHERE id=inv2;
    SELECT total INTO t3 FROM public.invoices WHERE id=inv3;
    IF t1 <> 200 OR t2 <> 250 OR t3 <> 80 THEN RAISE EXCEPTION 'Unexpected test totals % % %', t1, t2, t3; END IF;
    IF EXISTS (SELECT 1 FROM public.customer_credit_ledger WHERE source_invoice_id IN (inv1,inv2,inv3)) THEN
      RAISE EXCEPTION 'Drafts must not use credit'; END IF;

    UPDATE public.invoices SET status='issued', issue_date=current_date, due_date=current_date WHERE id=inv1;
    SELECT status::text s, amount_paid, balance_due INTO rec FROM public.invoices WHERE id=inv1;
    IF rec.s <> 'paid' OR rec.amount_paid <> 200 OR rec.balance_due <> 0 THEN
      RAISE EXCEPTION 'Issued invoice must be settled from credit, got % % %', rec.s, rec.amount_paid, rec.balance_due; END IF;
    IF NOT EXISTS (SELECT 1 FROM public.customer_credit_ledger WHERE source_invoice_id=inv1 AND entry_type='allocation' AND amount=-200 AND auto_applied) THEN
      RAISE EXCEPTION 'Automatic use of credit must be recorded'; END IF;
    SELECT balance INTO bal FROM public.customer_credit_balances WHERE customer_id=customer;
    IF bal <> 100 THEN RAISE EXCEPTION 'Credit left must be 100, got %', bal; END IF;

    -- 3. Recalculating keeps the credit on the invoice
    PERFORM public.recompute_invoice_payments(inv1);
    SELECT status::text s, amount_paid, balance_due INTO rec FROM public.invoices WHERE id=inv1;
    IF rec.s <> 'paid' OR rec.amount_paid <> 200 OR rec.balance_due <> 0 THEN
      RAISE EXCEPTION 'Recalculation must keep applied credit, got % % %', rec.s, rec.amount_paid, rec.balance_due; END IF;

    -- 4. Partial credit leaves the rest owing
    UPDATE public.invoices SET status='sent', issue_date=current_date, due_date=current_date WHERE id=inv2;
    SELECT status::text s, amount_paid, balance_due INTO rec FROM public.invoices WHERE id=inv2;
    IF rec.s <> 'part_paid' OR rec.amount_paid <> 100 OR rec.balance_due <> 150 THEN
      RAISE EXCEPTION 'Partial credit must leave 150 owing, got % % %', rec.s, rec.amount_paid, rec.balance_due; END IF;
    SELECT balance INTO bal FROM public.customer_credit_balances WHERE customer_id=customer;
    IF bal <> 0 THEN RAISE EXCEPTION 'Credit must be used up, got %', bal; END IF;

    -- 5. Paying the invoice in full another way hands the credit back
    INSERT INTO public.payments(tenant_id, customer_id, invoice_id, amount, payment_method, paid_at, status)
    VALUES (tenant, customer, inv2, 250, 'cash', now(), 'received');
    SELECT status::text s, amount_paid, balance_due INTO rec FROM public.invoices WHERE id=inv2;
    IF rec.s <> 'paid' OR rec.amount_paid <> 250 OR rec.balance_due <> 0 THEN
      RAISE EXCEPTION 'Fully paid invoice must stay paid at its total, got % % %', rec.s, rec.amount_paid, rec.balance_due; END IF;
    SELECT balance INTO bal FROM public.customer_credit_balances WHERE customer_id=customer;
    IF bal <> 100 THEN RAISE EXCEPTION 'Unneeded credit must be returned, got %', bal; END IF;

    -- 6. Switched off: nothing is applied
    UPDATE public.invoicing_settings SET auto_apply_customer_credit = false WHERE tenant_id = tenant;
    UPDATE public.invoices SET status='issued', issue_date=current_date, due_date=current_date WHERE id=inv3;
    SELECT status::text s, amount_paid, balance_due INTO rec FROM public.invoices WHERE id=inv3;
    IF rec.s <> 'issued' OR rec.amount_paid <> 0 OR rec.balance_due <> 80 THEN
      RAISE EXCEPTION 'Credit must not be used when switched off, got % % %', rec.s, rec.amount_paid, rec.balance_due; END IF;

    -- 7. Overpaying an invoice keeps the extra as credit
    INSERT INTO public.payments(tenant_id, customer_id, invoice_id, amount, payment_method, paid_at, status)
    VALUES (tenant, customer, inv3, 95, 'eft', now(), 'received') RETURNING id INTO pay;
    result := public.allocate_payment(pay, jsonb_build_array(jsonb_build_object('invoice_id', inv3, 'amount', 80)));
    PERFORM public.allocate_payment(pay, jsonb_build_array(jsonb_build_object('invoice_id', inv3, 'amount', 80)));
    SELECT status::text s, amount_paid, balance_due INTO rec FROM public.invoices WHERE id=inv3;
    IF rec.s <> 'paid' OR rec.amount_paid <> 80 OR rec.balance_due <> 0 THEN
      RAISE EXCEPTION 'Overpaid invoice must be paid at its total, got % % %', rec.s, rec.amount_paid, rec.balance_due; END IF;
    IF (SELECT count(*) FROM public.customer_credit_ledger WHERE source_payment_id=pay AND entry_type='overpayment' AND amount=15) <> 1 THEN
      RAISE EXCEPTION 'The extra 15 must be kept as credit exactly once'; END IF;
    SELECT balance INTO bal FROM public.customer_credit_balances WHERE customer_id=customer;
    IF bal <> 115 THEN RAISE EXCEPTION 'Final credit must be 115, got %', bal; END IF;

    RAISE EXCEPTION 'ROLLBACK_OK';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM <> 'ROLLBACK_OK' THEN RAISE; END IF;
  END;
  IF EXISTS (SELECT 1 FROM public.invoices WHERE id IN (inv1,inv2,inv3)) THEN RAISE EXCEPTION 'Test data was not rolled back'; END IF;
END $test$;
