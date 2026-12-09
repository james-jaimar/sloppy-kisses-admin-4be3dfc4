CREATE OR REPLACE FUNCTION public.xero_settings_payment_sync_changed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF OLD.sync_payments IS DISTINCT FROM NEW.sync_payments THEN
    INSERT INTO public.audit_log (
      tenant_id,
      actor_profile_id,
      action,
      entity_type,
      entity_id,
      metadata
    )
    VALUES (
      NEW.tenant_id,
      public.current_profile_id(),
      'update',
      'xero_settings',
      NEW.id,
      jsonb_build_object(
        'before', jsonb_build_object('sync_payments', OLD.sync_payments),
        'after', jsonb_build_object('sync_payments', NEW.sync_payments)
      )
    );

    IF NOT NEW.sync_payments THEN
      WITH retired AS (
        UPDATE public.xero_sync_queue
        SET status = 'done', updated_at = now()
        WHERE tenant_id = NEW.tenant_id
          AND entity_type = 'payment'
          AND status IN ('pending', 'failed')
        RETURNING entity_id, last_error
      )
      INSERT INTO public.xero_sync_log (
        tenant_id,
        entity_type,
        entity_id,
        action,
        status,
        error_message
      )
      SELECT
        NEW.tenant_id,
        'payment',
        entity_id,
        'skip',
        'skipped',
        'Payment syncing disabled; bank reconciliation stays in Xero.' ||
          CASE WHEN last_error IS NOT NULL THEN ' Previous error: ' || last_error ELSE '' END
      FROM retired;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.xero_settings_payment_sync_changed() FROM PUBLIC, anon, authenticated;