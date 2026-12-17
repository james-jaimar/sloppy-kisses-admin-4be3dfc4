-- Credit entries are queued for Xero only while a customer credit account is chosen and payment
-- syncing is on; choosing the account later queues the entries made since the start date.
-- Every mutation in this test is rolled back before completion.
DO $test$
DECLARE
  tenant uuid := '75cc6a9e-9d17-4268-92ee-8b595c842dee';
  customer uuid; e1 uuid; e2 uuid; e3 uuid; e_old uuid;
BEGIN
  SELECT c.id INTO customer FROM public.customers c WHERE c.tenant_id = tenant LIMIT 1;
  BEGIN
    UPDATE public.xero_settings SET enabled = true, auto_push = true, sync_payments = true, credit_account = NULL,
      credit_sync_from = now() - interval '1 hour' WHERE tenant_id = tenant;

    -- No account: nothing queued.
    INSERT INTO public.customer_credit_ledger(tenant_id, customer_id, entry_type, amount, notes)
      VALUES (tenant, customer, 'manual_adjustment', 10, 'queue test 1') RETURNING id INTO e1;
    IF EXISTS (SELECT 1 FROM public.xero_sync_queue WHERE entity_id = e1) THEN
      RAISE EXCEPTION 'Credit must not be queued before an account is chosen'; END IF;

    -- An entry from before the start date, and one already sent.
    INSERT INTO public.customer_credit_ledger(tenant_id, customer_id, entry_type, amount, notes, created_at)
      VALUES (tenant, customer, 'manual_adjustment', 10, 'queue test old', now() - interval '2 hours') RETURNING id INTO e_old;
    INSERT INTO public.customer_credit_ledger(tenant_id, customer_id, entry_type, amount, notes, xero_synced_at)
      VALUES (tenant, customer, 'manual_adjustment', 10, 'queue test sent', now()) RETURNING id INTO e3;

    -- Choosing the account queues unsent entries since the start date only.
    UPDATE public.xero_settings SET credit_account = '9001/000' WHERE tenant_id = tenant;
    IF NOT EXISTS (SELECT 1 FROM public.xero_sync_queue WHERE entity_id = e1 AND entity_type = 'credit_entry' AND status = 'pending') THEN
      RAISE EXCEPTION 'Choosing the account must queue the unsent entry'; END IF;
    IF EXISTS (SELECT 1 FROM public.xero_sync_queue WHERE entity_id IN (e_old, e3)) THEN
      RAISE EXCEPTION 'Older or already-sent entries must not be queued'; END IF;

    -- New entries are queued from now on.
    INSERT INTO public.customer_credit_ledger(tenant_id, customer_id, entry_type, amount, notes)
      VALUES (tenant, customer, 'manual_adjustment', 10, 'queue test 2') RETURNING id INTO e2;
    IF NOT EXISTS (SELECT 1 FROM public.xero_sync_queue WHERE entity_id = e2 AND entity_type = 'credit_entry') THEN
      RAISE EXCEPTION 'A new credit entry must be queued'; END IF;

    -- Payment syncing off: not queued.
    UPDATE public.xero_settings SET sync_payments = false WHERE tenant_id = tenant;
    INSERT INTO public.customer_credit_ledger(tenant_id, customer_id, entry_type, amount, notes)
      VALUES (tenant, customer, 'manual_adjustment', 10, 'queue test 3') RETURNING id INTO e3;
    IF EXISTS (SELECT 1 FROM public.xero_sync_queue WHERE entity_id = e3) THEN
      RAISE EXCEPTION 'Credit must not be queued while payment syncing is off'; END IF;

    RAISE EXCEPTION 'ROLLBACK_OK';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM <> 'ROLLBACK_OK' THEN RAISE; END IF;
  END;
  IF EXISTS (SELECT 1 FROM public.customer_credit_ledger WHERE notes LIKE 'queue test%') THEN RAISE EXCEPTION 'Test data was not rolled back'; END IF;
END $test$;
