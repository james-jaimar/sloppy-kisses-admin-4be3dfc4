CREATE OR REPLACE FUNCTION public.xero_queue_invoice()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status NOT IN ('issued','sent','part_paid','paid','overdue') OR COALESCE(NEW.total,0) <= 0 THEN
    RETURN NEW;
  END IF;
  -- A linked, previously-issued invoice needs no new export for local
  -- collection/reminder status alone. Never suppress first issue or totals.
  IF TG_OP = 'UPDATE' THEN
    IF NULLIF(btrim(OLD.xero_invoice_id),'') IS NOT NULL
       AND NEW.xero_invoice_id IS NOT DISTINCT FROM OLD.xero_invoice_id
       AND OLD.status IN ('issued','sent','part_paid','paid','overdue')
       AND NEW.total IS NOT DISTINCT FROM OLD.total THEN
      RETURN NEW;
    END IF;
  END IF;
  PERFORM public.xero_enqueue(NEW.tenant_id,'invoice',NEW.id);
  RETURN NEW;
END;
$function$;

-- Only retire already-linked invoice retries with the observed Xero
-- payment-allocation rejection; unrelated failures stay actionable.
WITH retired AS (
 UPDATE public.xero_sync_queue q SET status='done',updated_at=now()
 FROM public.invoices i,public.xero_settings s
 WHERE q.entity_type='invoice' AND q.entity_id=i.id AND q.tenant_id=i.tenant_id
   AND s.tenant_id=q.tenant_id AND s.sync_payments IS FALSE
   AND q.status IN ('pending','failed')
   AND NULLIF(btrim(i.xero_invoice_id),'') IS NOT NULL
   AND i.status IN ('part_paid','paid')
   AND q.last_error LIKE '%The status AUTHORISED cannot be applied to the invoice because it has payments or credit notes allocated to it.%'
 RETURNING q.tenant_id,q.entity_id,q.last_error,i.invoice_number,i.xero_invoice_id
)
INSERT INTO public.xero_sync_log(tenant_id,entity_type,entity_id,entity_label,action,status,xero_id,error_message,payload)
SELECT tenant_id,'invoice',entity_id,invoice_number,'skip','skipped',xero_invoice_id,
 'Redundant local payment-status invoice retry retired; Xero bank reconciliation remains independent.',
 jsonb_build_object('previous_error',last_error,'reason','local_payment_status_retry_cleanup')
FROM retired;