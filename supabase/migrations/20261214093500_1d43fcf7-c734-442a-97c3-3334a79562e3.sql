ALTER TABLE public.bank_statement_lines ADD COLUMN source text NOT NULL DEFAULT 'fnb', ADD COLUMN source_receipt text, ADD COLUMN transaction_time time;
ALTER TABLE public.bank_statement_lines ADD CONSTRAINT bank_statement_lines_source_check CHECK (source IN ('fnb','yoco'));
DO $migration$
DECLARE old_definition text; new_definition text;
BEGIN
  SELECT pg_get_functiondef('bank_recon_private.record_bank_statement_payment(uuid,uuid,jsonb,jsonb)'::regprocedure) INTO old_definition;
  new_definition := replace(old_definition, 'IF NOT public.user_has_tenant_access(v_line.tenant_id)', 'IF auth.uid() IS NULL OR NOT public.user_has_tenant_access(v_line.tenant_id)');
  new_definition := replace(new_definition, 'v_line.tenant_id, p_customer_id, NULL, v_sum, ''eft'', LEFT(v_line.description, 120)', 'v_line.tenant_id, p_customer_id, CASE WHEN jsonb_array_length(p_allocations) = 1 THEN (p_allocations->0->>''invoice_id'')::uuid ELSE NULL END, v_sum, CASE WHEN v_line.source = ''yoco'' THEN ''yoko''::public.payment_method ELSE ''eft''::public.payment_method END, LEFT(v_line.description, 120)');
  new_definition := replace(new_definition, '(v_line.txn_date::timestamp + interval ''10 hours'')', '(v_line.txn_date + COALESCE(v_line.transaction_time, time ''10:00:00''))');
  new_definition := replace(new_definition, '''method'', ''eft''', '''method'', CASE WHEN v_line.source = ''yoco'' THEN ''yoko'' ELSE ''eft'' END');
  IF new_definition = old_definition OR position('v_line.source = ''yoco''' IN new_definition) = 0 OR position('COALESCE(v_line.transaction_time' IN new_definition) = 0 THEN RAISE EXCEPTION 'Could not update bank payment source handling'; END IF;
  EXECUTE new_definition;
END;
$migration$;