-- Verify payment-sync settings save and audit correctly; every change rolls back.
DO $$
DECLARE
  s public.xero_settings%ROWTYPE;
  initial_audit_count integer;
  audit_count integer;
  latest_metadata jsonb;
BEGIN
  SELECT * INTO s
  FROM public.xero_settings
  WHERE enabled AND auto_push AND sync_payments IS FALSE
  ORDER BY updated_at DESC
  LIMIT 1
  FOR UPDATE;

  IF s.id IS NULL THEN
    RAISE EXCEPTION 'Xero payment-sync settings fixture unavailable';
  END IF;

  SELECT count(*) INTO initial_audit_count
  FROM public.audit_log
  WHERE entity_type = 'xero_settings' AND entity_id = s.id;

  UPDATE public.xero_settings
  SET sync_payments = TRUE
  WHERE id = s.id;

  SELECT count(*) INTO audit_count
  FROM public.audit_log
  WHERE entity_type = 'xero_settings' AND entity_id = s.id;
  IF audit_count <> initial_audit_count + 1 THEN
    RAISE EXCEPTION 'Expected one new payment-sync audit entry, found % total', audit_count;
  END IF;

  SELECT metadata INTO latest_metadata
  FROM public.audit_log
  WHERE entity_type = 'xero_settings' AND entity_id = s.id
  ORDER BY created_at DESC
  LIMIT 1;
  IF latest_metadata -> 'before' ->> 'sync_payments' <> 'false'
    OR latest_metadata -> 'after' ->> 'sync_payments' <> 'true' THEN
    RAISE EXCEPTION 'Payment-sync audit values are incorrect: %', latest_metadata;
  END IF;

  UPDATE public.xero_settings
  SET sync_payments = FALSE
  WHERE id = s.id;

  SELECT count(*) INTO audit_count
  FROM public.audit_log
  WHERE entity_type = 'xero_settings' AND entity_id = s.id;
  IF audit_count <> initial_audit_count + 2 THEN
    RAISE EXCEPTION 'Expected two new payment-sync audit entries, found % total', audit_count;
  END IF;

  RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'XERO_PAYMENT_SYNC_SETTINGS_TEST_ROLLBACK';
EXCEPTION WHEN no_data_found THEN
  IF SQLERRM <> 'XERO_PAYMENT_SYNC_SETTINGS_TEST_ROLLBACK' THEN
    RAISE;
  END IF;
END $$;
