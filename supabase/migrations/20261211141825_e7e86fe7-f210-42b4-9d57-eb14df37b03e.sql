CREATE OR REPLACE FUNCTION public.import_xero_legacy_invoices(p_tenant uuid, p_rows jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $fn$
DECLARE r jsonb; l jsonb; p jsonb; v uuid; ids uuid[]:='{}'; pids uuid[]:='{}'; pid uuid; skipped int:=0;
BEGIN
FOR r IN SELECT * FROM jsonb_array_elements(p_rows) LOOP
  IF EXISTS(SELECT 1 FROM invoices WHERE tenant_id=p_tenant AND (invoice_number=r->>'n' OR xero_invoice_id=r->>'x')) THEN skipped:=skipped+1; CONTINUE; END IF;
  IF NOT EXISTS(SELECT 1 FROM customers WHERE id=(r->>'cu')::uuid AND tenant_id=p_tenant) THEN RAISE EXCEPTION 'Customer missing for %', r->>'n'; END IF;
  INSERT INTO invoices(tenant_id,customer_id,invoice_number,xero_invoice_id,xero_invoice_number,status,issue_date,due_date,notes,reminders_paused)
  VALUES(p_tenant,(r->>'cu')::uuid,r->>'n',r->>'x',r->>'n','draft',(r->>'dt')::date,(r->>'due')::date,
   'Imported from Xero on 11 Dec 2026 (Xero status '||(r->>'st')||coalesce(', reference '||nullif(r->>'ref',''),'')||'). Xero keeps this invoice; only new payments are sent back.',true)
  RETURNING id INTO v;
  FOR l IN SELECT * FROM jsonb_array_elements(r->'l') LOOP
    INSERT INTO invoice_items(tenant_id,invoice_id,description,quantity,unit_price,discount_pct,vat_rate,vat_inclusive,xero_account_code,item_code,sort_order,source_type)
    VALUES(p_tenant,v,l->>'d',(l->>'q')::numeric,(l->>'u')::numeric,(l->>'dp')::numeric,(l->>'r')::numeric,true,l->>'a',l->>'c',(l->>'s')::int,'legacy_xero_import');
  END LOOP;
  IF (SELECT total FROM invoices WHERE id=v)<>(r->>'t')::numeric THEN RAISE EXCEPTION 'Total mismatch %',r->>'n'; END IF;
  UPDATE invoices SET status='issued' WHERE id=v;
  FOR p IN SELECT * FROM jsonb_array_elements(r->'p') LOOP
    INSERT INTO payments(tenant_id,customer_id,invoice_id,amount,payment_method,payment_reference,paid_at,status,notes,xero_payment_id)
    VALUES(p_tenant,(r->>'cu')::uuid,v,(p->>'amt')::numeric,(p->>'m')::payment_method,p->>'ref',(p->>'dt')::date + time '10:00',
      'received','Payment already recorded in Xero; imported 11 Dec 2026',p->>'id') RETURNING id INTO pid;
    pids:=pids||pid;
  END LOOP;
  ids:=ids||v;
END LOOP;
DELETE FROM xero_sync_queue WHERE tenant_id=p_tenant AND ((entity_type='invoice' AND entity_id=ANY(ids)) OR (entity_type='payment' AND entity_id=ANY(pids)));
RETURN jsonb_build_object('invoices',coalesce(array_length(ids,1),0),'payments',coalesce(array_length(pids,1),0),'skipped',skipped);
END $fn$;
REVOKE ALL ON FUNCTION public.import_xero_legacy_invoices(uuid,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.import_xero_legacy_invoices(uuid,jsonb) TO service_role;