-- Bank split payments must be exact, atomic, duplicate-safe and permission checked.
-- Every mutation in this test is rolled back before completion.
DO $test$
DECLARE
  tenant uuid := '75cc6a9e-9d17-4268-92ee-8b595c842dee';
  customer uuid := 'c94aed4e-0af8-462f-a00c-7fb6c3b73326';
  actor uuid;
  inv1 uuid;
  inv2 uuid;
  paid1 numeric;
  paid2 numeric;
  line1 uuid := gen_random_uuid();
  line2 uuid := gen_random_uuid();
  result jsonb;
  payment uuid;
BEGIN
  SELECT auth_user_id INTO actor FROM public.profiles
    WHERE user_type='platform' AND auth_user_id IS NOT NULL LIMIT 1;
  IF actor IS NULL THEN RAISE EXCEPTION 'Need an authorized test actor'; END IF;

  SELECT id, amount_paid INTO inv1, paid1 FROM public.invoices
    WHERE tenant_id=tenant AND customer_id=customer AND balance_due > 0.02
      AND status IN ('issued','sent','part_paid','overdue')
    ORDER BY due_date NULLS LAST, issue_date NULLS LAST LIMIT 1;
  SELECT id, amount_paid INTO inv2, paid2 FROM public.invoices
    WHERE tenant_id=tenant AND customer_id=customer AND id<>inv1 AND balance_due > 0.02
      AND status IN ('issued','sent','part_paid','overdue')
    ORDER BY due_date NULLS LAST, issue_date NULLS LAST LIMIT 1;
  IF inv1 IS NULL OR inv2 IS NULL THEN RAISE EXCEPTION 'Need two outstanding test invoices'; END IF;

  INSERT INTO public.bank_statement_lines(tenant_id,id,line_hash,txn_date,description,amount,status)
  VALUES
    (tenant,line1,'rollback-bank-split-1','2026-12-14','Rollback split test',0.02,'needs_manual'),
    (tenant,line2,'rollback-bank-split-2','2026-12-14','Rollback rejection test',0.02,'needs_manual');

  PERFORM set_config('request.jwt.claim.sub',actor::text,true);
  BEGIN
    result := public.record_bank_statement_payment(line1,customer,jsonb_build_array(
      jsonb_build_object('invoice_id',inv1,'amount',0.01),
      jsonb_build_object('invoice_id',inv2,'amount',0.01)
    ));
    payment := (result->>'payment_id')::uuid;
    IF payment IS NULL THEN RAISE EXCEPTION 'Split must return its payment'; END IF;
    IF NOT EXISTS(SELECT 1 FROM public.payments WHERE id=payment AND tenant_id=tenant AND customer_id=customer AND invoice_id IS NULL AND amount=0.02 AND payment_method='eft')
      THEN RAISE EXCEPTION 'Split must create one shared EFT payment'; END IF;
    IF (SELECT count(*) FROM public.payment_allocations WHERE payment_id=payment)<>2
      OR NOT EXISTS(SELECT 1 FROM public.payment_allocations WHERE payment_id=payment AND invoice_id=inv1 AND amount=0.01)
      OR NOT EXISTS(SELECT 1 FROM public.payment_allocations WHERE payment_id=payment AND invoice_id=inv2 AND amount=0.01)
      THEN RAISE EXCEPTION 'Split must retain both invoice allocations'; END IF;
    IF (SELECT amount_paid FROM public.invoices WHERE id=inv1)<>paid1+0.01
      OR (SELECT amount_paid FROM public.invoices WHERE id=inv2)<>paid2+0.01
      THEN RAISE EXCEPTION 'Split must update both invoice balances'; END IF;
    IF NOT EXISTS(SELECT 1 FROM public.bank_statement_lines WHERE id=line1 AND status='reconciled' AND payment_id=payment AND invoice_id IS NULL AND customer_id=customer)
      THEN RAISE EXCEPTION 'Split must reconcile and link the bank line'; END IF;
    IF (SELECT count(*) FROM public.invoice_events WHERE event_type='payment_recorded' AND payload->>'payment_id'=payment::text AND payload->>'bank_statement_line_id'=line1::text)<>2
      THEN RAISE EXCEPTION 'Split must audit each allocated invoice separately'; END IF;

    result := public.record_bank_statement_payment(line1,customer,jsonb_build_array(
      jsonb_build_object('invoice_id',inv1,'amount',0.01),
      jsonb_build_object('invoice_id',inv2,'amount',0.01)
    ));
    IF (result->>'payment_id')::uuid<>payment OR (SELECT count(*) FROM public.bank_statement_lines WHERE id=line1)<>1
      OR (SELECT count(*) FROM public.payment_allocations WHERE payment_id=payment)<>2
      THEN RAISE EXCEPTION 'Retry must return the original payment without duplicating it'; END IF;

    BEGIN
      PERFORM public.record_bank_statement_payment(line2,customer,jsonb_build_array(jsonb_build_object('invoice_id',inv1,'amount',0.01)));
      RAISE EXCEPTION 'An under-allocated bank line was accepted';
    EXCEPTION WHEN OTHERS THEN
      IF SQLERRM<>'Allocations (0.01) must equal the bank payment amount (0.02)' THEN RAISE; END IF;
    END;
    IF EXISTS(SELECT 1 FROM public.bank_statement_lines WHERE id=line2 AND status<>'needs_manual')
      OR EXISTS(SELECT 1 FROM public.payments WHERE notes LIKE '%rollback%' AND id<>payment)
      THEN RAISE EXCEPTION 'Rejected exact-total split must leave no payment or reconciliation'; END IF;

    BEGIN
      PERFORM public.record_bank_statement_payment(line2,customer,jsonb_build_array(
        jsonb_build_object('invoice_id',inv1,'amount',0.01),jsonb_build_object('invoice_id',inv1,'amount',0.01)));
      RAISE EXCEPTION 'A duplicate invoice allocation was accepted';
    EXCEPTION WHEN OTHERS THEN
      IF SQLERRM<>'An invoice can only be allocated once' THEN RAISE; END IF;
    END;

    UPDATE public.bank_statement_lines SET amount=(SELECT balance_due+0.01 FROM public.invoices WHERE id=inv1) WHERE id=line2;
    BEGIN
      PERFORM public.record_bank_statement_payment(line2,customer,jsonb_build_array(
        jsonb_build_object('invoice_id',inv1,'amount',(SELECT balance_due+0.01 FROM public.invoices WHERE id=inv1))));
      RAISE EXCEPTION 'An invoice overpayment was accepted';
    EXCEPTION WHEN OTHERS THEN
      IF SQLERRM NOT LIKE 'Allocation exceeds the outstanding balance on invoice %' THEN RAISE; END IF;
    END;
  END;

  PERFORM set_config('request.jwt.claim.sub','',true);
  BEGIN
    PERFORM public.record_bank_statement_payment(line2,customer,jsonb_build_array(jsonb_build_object('invoice_id',inv1,'amount',0.01)));
    RAISE EXCEPTION 'Unauthenticated split was accepted';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM<>'Payment recording permission required' THEN RAISE; END IF;
  END;

  RAISE EXCEPTION USING ERRCODE='P0002',MESSAGE='BANK_SPLIT_PAYMENT_TEST_PASSED';
EXCEPTION WHEN no_data_found THEN
  IF SQLERRM<>'BANK_SPLIT_PAYMENT_TEST_PASSED' THEN RAISE; END IF;
  RAISE NOTICE 'Exact total, shared payment, balances, audit, retry, duplicate, overpayment and permission checks passed; all test changes rolled back';
END $test$;
