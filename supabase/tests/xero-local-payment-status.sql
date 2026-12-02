-- Exercise the live invoice trigger; all edits and notification side effects roll back.
DO $$
DECLARE
  i public.invoices%ROWTYPE;
  before_queue jsonb;
  after_queue jsonb;
  next_status public.billing_status;
BEGIN
  SELECT inv.* INTO i FROM public.invoices inv
  JOIN public.xero_settings s ON s.tenant_id=inv.tenant_id
  WHERE s.enabled AND s.auto_push AND s.sync_payments IS FALSE
    AND inv.invoice_number='INV-70221' AND inv.xero_invoice_id IS NOT NULL;
  IF i.id IS NULL THEN RAISE EXCEPTION 'INV-70221 regression fixture unavailable'; END IF;
  BEGIN
    SELECT to_jsonb(q) INTO before_queue FROM public.xero_sync_queue q
    WHERE q.tenant_id=i.tenant_id AND q.entity_type='invoice' AND q.entity_id=i.id;
    FOREACH next_status IN ARRAY ARRAY['part_paid','paid','overdue','sent','issued']::public.billing_status[] LOOP
      UPDATE public.invoices SET status=next_status WHERE id=i.id;
      SELECT to_jsonb(q) INTO after_queue FROM public.xero_sync_queue q
      WHERE q.tenant_id=i.tenant_id AND q.entity_type='invoice' AND q.entity_id=i.id;
      IF after_queue IS DISTINCT FROM before_queue THEN
        RAISE EXCEPTION 'Local status % requeued an already-synced invoice',next_status;
      END IF;
    END LOOP;
    -- Unsynced invoices must still enter the queue even if paid locally.
    UPDATE public.invoices SET xero_invoice_id=NULL,status='paid' WHERE id=i.id;
    IF NOT EXISTS (SELECT 1 FROM public.xero_sync_queue WHERE tenant_id=i.tenant_id
      AND entity_type='invoice' AND entity_id=i.id AND status='pending' AND attempts=0) THEN
      RAISE EXCEPTION 'Unsynced invoice did not queue';
    END IF;
    IF EXISTS (SELECT 1 FROM public.xero_settings WHERE tenant_id=i.tenant_id AND sync_payments) THEN
      RAISE EXCEPTION 'Payment sync must remain disabled';
    END IF;
    IF EXISTS (SELECT 1 FROM public.xero_sync_queue WHERE tenant_id=i.tenant_id
      AND entity_type='payment' AND status IN ('pending','processing','failed')) THEN
      RAISE EXCEPTION 'Payments must not be queued for Xero';
    END IF;
    RAISE EXCEPTION USING ERRCODE='P0002',MESSAGE='XERO_PAYMENT_STATUS_TEST_ROLLBACK';
  EXCEPTION WHEN no_data_found THEN
    IF SQLERRM<>'XERO_PAYMENT_STATUS_TEST_ROLLBACK' THEN RAISE; END IF;
  END;
END $$;