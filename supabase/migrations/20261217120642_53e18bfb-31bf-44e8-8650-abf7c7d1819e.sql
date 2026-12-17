ALTER TABLE public.xero_settings
  ADD COLUMN IF NOT EXISTS credit_account text,
  ADD COLUMN IF NOT EXISTS credit_sync_from timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.customer_credit_ledger
  ADD COLUMN IF NOT EXISTS xero_ref_id text,
  ADD COLUMN IF NOT EXISTS xero_amount numeric(12,2),
  ADD COLUMN IF NOT EXISTS xero_synced_at timestamptz,
  ADD COLUMN IF NOT EXISTS xero_sync_note text;

CREATE INDEX IF NOT EXISTS customer_credit_ledger_invoice_alloc_idx
  ON public.customer_credit_ledger (source_invoice_id) WHERE entry_type = 'allocation';
CREATE INDEX IF NOT EXISTS customer_credit_ledger_payment_idx
  ON public.customer_credit_ledger (source_payment_id) WHERE source_payment_id IS NOT NULL;

ALTER TABLE public.xero_sync_queue DROP CONSTRAINT xero_sync_queue_entity_type_check;
ALTER TABLE public.xero_sync_queue ADD CONSTRAINT xero_sync_queue_entity_type_check
  CHECK (entity_type = ANY (ARRAY['customer','invoice','payment','credit_note','quote','credit_entry']));

CREATE OR REPLACE FUNCTION public.xero_enqueue(_tenant_id uuid, _entity_type text, _entity_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.xero_settings s
    WHERE s.tenant_id = _tenant_id AND s.enabled AND s.auto_push
      AND (_entity_type NOT IN ('payment','credit_entry') OR s.sync_payments)
      AND (_entity_type <> 'credit_entry' OR nullif(btrim(s.credit_account), '') IS NOT NULL)
  ) THEN RETURN; END IF;
  INSERT INTO public.xero_sync_queue (tenant_id, entity_type, entity_id, status, run_after, attempts, last_error)
  VALUES (_tenant_id, _entity_type, _entity_id, 'pending', now(), 0, NULL)
  ON CONFLICT (tenant_id, entity_type, entity_id) DO UPDATE SET status='pending', run_after=now(), attempts=0, last_error=NULL, updated_at=now();
END; $function$;

-- New credit entries go to the Xero queue.
CREATE OR REPLACE FUNCTION customer_credit_private.queue_credit_entry_for_xero()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  PERFORM public.xero_enqueue(NEW.tenant_id, 'credit_entry', NEW.id);
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION customer_credit_private.queue_credit_entry_for_xero() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS customer_credit_ledger_xero_queue ON public.customer_credit_ledger;
CREATE TRIGGER customer_credit_ledger_xero_queue
  AFTER INSERT ON public.customer_credit_ledger
  FOR EACH ROW EXECUTE FUNCTION customer_credit_private.queue_credit_entry_for_xero();

-- Switching credit syncing on queues the entries made since the start date that have not been sent.
CREATE OR REPLACE FUNCTION customer_credit_private.queue_unsent_credit_entries()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_now boolean := NEW.enabled AND NEW.auto_push AND NEW.sync_payments AND nullif(btrim(NEW.credit_account), '') IS NOT NULL;
  v_before boolean := OLD.enabled AND OLD.auto_push AND OLD.sync_payments AND nullif(btrim(OLD.credit_account), '') IS NOT NULL;
BEGIN
  IF v_now AND NOT v_before THEN
    INSERT INTO public.xero_sync_queue (tenant_id, entity_type, entity_id, status, run_after, attempts, last_error, created_at)
    SELECT l.tenant_id, 'credit_entry', l.id, 'pending', now(), 0, NULL, l.created_at
    FROM public.customer_credit_ledger l
    WHERE l.tenant_id = NEW.tenant_id AND l.xero_synced_at IS NULL AND l.created_at >= NEW.credit_sync_from
    ON CONFLICT (tenant_id, entity_type, entity_id) DO UPDATE SET status='pending', run_after=now(), attempts=0, last_error=NULL, updated_at=now();
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION customer_credit_private.queue_unsent_credit_entries() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS xero_settings_credit_sync_started ON public.xero_settings;
CREATE TRIGGER xero_settings_credit_sync_started
  AFTER UPDATE OF enabled, auto_push, sync_payments, credit_account ON public.xero_settings
  FOR EACH ROW EXECUTE FUNCTION customer_credit_private.queue_unsent_credit_entries();