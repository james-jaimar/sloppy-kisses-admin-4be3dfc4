-- Each assertion runs in a subtransaction that is deliberately rolled back.
DO $test$
DECLARE
  tenant uuid; actor uuid; cust uuid; inv uuid; before_paid numeric;
  yoco_line uuid := gen_random_uuid(); fnb_line uuid := gen_random_uuid(); result jsonb; payment uuid;
BEGIN
  SELECT auth_user_id INTO actor FROM public.profiles WHERE user_type='platform' AND auth_user_id IS NOT NULL LIMIT 1;
  SELECT tenant_id, customer_id, id, amount_paid INTO tenant, cust, inv, before_paid FROM public.invoices
    WHERE balance_due > 0.10 AND status IN ('issued','sent','part_paid','overdue') ORDER BY id LIMIT 1;
  IF actor IS NULL OR inv IS NULL THEN RAISE EXCEPTION 'Test requires an authorised actor and open invoice'; END IF;
  INSERT INTO public.bank_statement_lines(id,tenant_id,line_hash,txn_date,description,amount,status,source,source_receipt,transaction_time) VALUES
    (yoco_line,tenant,'rollback-yoco-'||yoco_line,'2026-12-12','Yoco rollback test',0.01,'matched','yoco','rollback-receipt','13:08:12'),
    (fnb_line,tenant,'rollback-fnb-'||fnb_line,'2026-12-12','FNB rollback test',0.02,'matched','fnb',NULL,NULL);
  PERFORM set_config('request.jwt.claim.sub',actor::text,true);
  result := public.record_bank_statement_payment(yoco_line,cust,jsonb_build_array(jsonb_build_object('invoice_id',inv,'amount',0.01)),'[]');
  payment := (result->>'payment_id')::uuid;
  IF NOT EXISTS(SELECT 1 FROM public.payments WHERE id=payment AND payment_method='yoko' AND invoice_id=inv
    AND amount=0.01 AND paid_at='2026-12-12T13:08:12+02:00'::timestamptz) THEN RAISE EXCEPTION 'Yoco method/time/direct invoice link incorrect'; END IF;
  IF (SELECT amount_paid FROM public.invoices WHERE id=inv) <> before_paid+0.01 THEN RAISE EXCEPTION 'Single payment counted twice or not applied'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.bank_statement_lines WHERE id=yoco_line AND status='reconciled' AND payment_id=payment) THEN RAISE EXCEPTION 'Yoco line not reconciled'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.invoice_events WHERE invoice_id=inv AND event_type='payment_recorded' AND payload->>'method'='yoko' AND payload->>'payment_id'=payment::text) THEN RAISE EXCEPTION 'Yoco audit method incorrect'; END IF;
  result := public.record_bank_statement_payment(yoco_line,cust,jsonb_build_array(jsonb_build_object('invoice_id',inv,'amount',0.01)),'[]');
  IF result->>'payment_id'<>payment::text OR (result->>'already_reconciled')::boolean IS NOT TRUE THEN RAISE EXCEPTION 'Retry was not idempotent'; END IF;
  result := public.record_bank_statement_payment(fnb_line,cust,jsonb_build_array(jsonb_build_object('invoice_id',inv,'amount',0.02)),'[]');
  IF NOT EXISTS(SELECT 1 FROM public.payments WHERE id=(result->>'payment_id')::uuid AND payment_method='eft' AND paid_at='2026-12-12T10:00:00+02:00'::timestamptz) THEN RAISE EXCEPTION 'FNB method/time changed'; END IF;
  IF (SELECT amount_paid FROM public.invoices WHERE id=inv) <> before_paid+0.03 THEN RAISE EXCEPTION 'Combined balances incorrect'; END IF;
  PERFORM set_config('request.jwt.claim.sub','',true);
  BEGIN
    PERFORM public.record_bank_statement_payment(yoco_line,cust,'[]','[]');
    RAISE EXCEPTION 'Anonymous call accepted';
  EXCEPTION WHEN OTHERS THEN IF SQLERRM<>'Payment recording permission required' THEN RAISE; END IF; END;
  RAISE EXCEPTION USING ERRCODE='P0002',MESSAGE='YOCO_BANK_TEST_PASSED';
EXCEPTION WHEN no_data_found THEN
  IF SQLERRM<>'YOCO_BANK_TEST_PASSED' THEN RAISE; END IF;
  RAISE NOTICE 'Yoco/FNB methods, times, balances, audit, idempotency and anonymous rejection passed; all test writes rolled back';
END $test$;