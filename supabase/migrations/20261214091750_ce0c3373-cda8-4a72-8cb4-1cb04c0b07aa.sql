DO $test$
DECLARE
  tenant uuid := '75cc6a9e-9d17-4268-92ee-8b595c842dee';
  actor uuid; cust uuid; open_inv uuid; paid_inv uuid; paid_before numeric;
  line1 uuid := gen_random_uuid(); line2 uuid := gen_random_uuid(); result jsonb;
BEGIN
  SELECT auth_user_id INTO actor FROM public.profiles WHERE user_type='platform' AND auth_user_id IS NOT NULL LIMIT 1;
  SELECT o.customer_id, o.id, o.amount_paid, p.id INTO cust, open_inv, paid_before, paid_inv
    FROM public.invoices o JOIN public.invoices p ON p.customer_id=o.customer_id AND p.tenant_id=o.tenant_id AND p.status='paid' AND p.total>=0.05
    WHERE o.tenant_id=tenant AND o.balance_due>0.02 AND o.status IN ('issued','sent','part_paid','overdue') LIMIT 1;
  IF paid_inv IS NULL THEN RAISE EXCEPTION 'Need test data'; END IF;
  INSERT INTO public.bank_statement_lines(tenant_id,id,line_hash,txn_date,description,amount,status) VALUES
    (tenant,line1,'rollback-settled-1','2026-12-14','Rollback settled test',0.06,'needs_manual'),
    (tenant,line2,'rollback-settled-2','2026-12-14','Rollback settled test 2',0.03,'needs_manual');
  PERFORM set_config('request.jwt.claim.sub',actor::text,true);
  result := public.record_bank_statement_payment(line1,cust,
    jsonb_build_array(jsonb_build_object('invoice_id',open_inv,'amount',0.01)),
    jsonb_build_array(jsonb_build_object('invoice_id',paid_inv,'amount',0.03),jsonb_build_object('note','Old Xero invoice','amount',0.02)));
  IF NOT EXISTS(SELECT 1 FROM public.payments WHERE id=(result->>'payment_id')::uuid AND amount=0.01) THEN RAISE EXCEPTION 'Only open part may be paid'; END IF;
  IF (SELECT amount_paid FROM public.invoices WHERE id=open_inv)<>paid_before+0.01 THEN RAISE EXCEPTION 'Open invoice not updated'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.bank_statement_lines WHERE id=line1 AND status='reconciled' AND match_reason LIKE '%Already settled%Old Xero invoice (0.02)%') THEN RAISE EXCEPTION 'Line breakdown missing'; END IF;
  result := public.record_bank_statement_payment(line2,cust,'[]'::jsonb,jsonb_build_array(jsonb_build_object('invoice_id',paid_inv,'amount',0.03)));
  IF result->>'payment_id' IS NOT NULL OR NOT EXISTS(SELECT 1 FROM public.bank_statement_lines WHERE id=line2 AND status='reconciled') THEN RAISE EXCEPTION 'Fully settled line must reconcile with no payment'; END IF;
  UPDATE public.bank_statement_lines SET status='needs_manual' WHERE id=line2;
  BEGIN
    PERFORM public.record_bank_statement_payment(line2,cust,'[]'::jsonb,jsonb_build_array(jsonb_build_object('amount',0.03)));
    RAISE EXCEPTION 'Note-less settled accepted';
  EXCEPTION WHEN OTHERS THEN IF SQLERRM<>'Add a note for a settled portion that is not linked to an invoice' THEN RAISE; END IF; END;
  BEGIN
    PERFORM public.record_bank_statement_payment(line2,cust,'[]'::jsonb,jsonb_build_array(jsonb_build_object('invoice_id',open_inv,'amount',0.03)));
    RAISE EXCEPTION 'Open invoice accepted as settled';
  EXCEPTION WHEN OTHERS THEN IF SQLERRM NOT LIKE '%is not fully paid%' THEN RAISE; END IF; END;
  RAISE EXCEPTION USING ERRCODE='P0002',MESSAGE='SETTLED_TEST_PASSED';
EXCEPTION WHEN no_data_found THEN
  IF SQLERRM<>'SETTLED_TEST_PASSED' THEN RAISE; END IF;
  RAISE NOTICE 'Settled split checks passed; rolled back';
END $test$;