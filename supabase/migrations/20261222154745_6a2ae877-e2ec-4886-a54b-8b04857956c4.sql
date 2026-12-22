DO $check$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.customers
    WHERE id = '05ed25fb-2fef-4420-8436-cff6344fdf31'
      AND customer_number = 'SK04512'
      AND tenant_id = '75cc6a9e-9d17-4268-92ee-8b595c842dee'
      AND status = 'active'
  ) THEN
    RAISE EXCEPTION 'Source customer SK04512 is missing or no longer active';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.customers
    WHERE id = '00332e2e-2e0c-49af-882e-7121873a1cff'
      AND customer_number = 'SK04703'
      AND tenant_id = '75cc6a9e-9d17-4268-92ee-8b595c842dee'
      AND status = 'active'
  ) THEN
    RAISE EXCEPTION 'Target customer SK04703 is missing or no longer active';
  END IF;

  IF (SELECT COUNT(*) FROM public.invoices WHERE customer_id = '05ed25fb-2fef-4420-8436-cff6344fdf31') <> 16
     OR EXISTS (SELECT 1 FROM public.invoices WHERE customer_id = '05ed25fb-2fef-4420-8436-cff6344fdf31' AND status <> 'paid') THEN
    RAISE EXCEPTION 'Source invoice history changed; merge stopped for review';
  END IF;

  IF (SELECT COUNT(*) FROM public.payments WHERE customer_id = '05ed25fb-2fef-4420-8436-cff6344fdf31') <> 15
     OR EXISTS (SELECT 1 FROM public.payments WHERE customer_id = '05ed25fb-2fef-4420-8436-cff6344fdf31' AND xero_payment_id IS NULL) THEN
    RAISE EXCEPTION 'Source payment history changed; merge stopped for review';
  END IF;

  IF (SELECT COUNT(*) FROM public.credit_notes WHERE customer_id = '05ed25fb-2fef-4420-8436-cff6344fdf31') <> 1 THEN
    RAISE EXCEPTION 'Source credit-note history changed; merge stopped for review';
  END IF;

  IF EXISTS (SELECT 1 FROM public.invoices WHERE customer_id = '00332e2e-2e0c-49af-882e-7121873a1cff')
     OR EXISTS (SELECT 1 FROM public.payments WHERE customer_id = '00332e2e-2e0c-49af-882e-7121873a1cff')
     OR EXISTS (SELECT 1 FROM public.credit_notes WHERE customer_id = '00332e2e-2e0c-49af-882e-7121873a1cff') THEN
    RAISE EXCEPTION 'Target customer has new financial history; merge stopped for review';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.pets
    WHERE id = '84c27574-5c47-4447-bc30-69eed38ec1ed'
      AND customer_id = '05ed25fb-2fef-4420-8436-cff6344fdf31'
      AND pet_number = 'SP5103'
      AND name = 'Hades'
  ) OR NOT EXISTS (
    SELECT 1 FROM public.pets
    WHERE id = 'e23b10d6-e9f1-4374-8620-28fd12e21934'
      AND customer_id = '00332e2e-2e0c-49af-882e-7121873a1cff'
      AND pet_number = 'SP05286'
      AND name = 'Hades'
  ) THEN
    RAISE EXCEPTION 'Expected Hades profiles are missing; merge stopped for review';
  END IF;
END
$check$;

CREATE OR REPLACE FUNCTION public.invoices_lock_after_send()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_locked billing_status[] := ARRAY['sent','part_paid','paid','overdue','cancelled']::billing_status[];
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.status = ANY(v_locked) THEN
    IF NEW.customer_id IS DISTINCT FROM OLD.customer_id
       OR NEW.invoice_number IS DISTINCT FROM OLD.invoice_number
       OR NEW.subtotal IS DISTINCT FROM OLD.subtotal
       OR NEW.total IS DISTINCT FROM OLD.total
       OR NEW.tenant_id IS DISTINCT FROM OLD.tenant_id
    THEN
      IF current_setting('app.customer_merge_active', true) = 'on' THEN
        NULL;
      ELSIF public.is_platform_owner() THEN
        NULL;
      ELSIF NEW.total IS DISTINCT FROM OLD.total
            OR NEW.subtotal IS DISTINCT FROM OLD.subtotal THEN
        RAISE EXCEPTION 'Invoice %/% is locked (status=%). Line-item and total changes are not allowed. Issue a credit note instead.',
          OLD.tenant_id, OLD.invoice_number, OLD.status
          USING ERRCODE = 'P0001';
      ELSE
        RAISE EXCEPTION 'Invoice %/% is locked (status=%). Only status/notes/xero/payment fields may change.',
          OLD.tenant_id, OLD.invoice_number, OLD.status
          USING ERRCODE = 'P0001';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.credit_notes_lock_and_log()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.status IN ('issued','applied','cancelled') THEN
    IF NEW.customer_id IS DISTINCT FROM OLD.customer_id
       OR NEW.invoice_id IS DISTINCT FROM OLD.invoice_id
       OR NEW.credit_note_number IS DISTINCT FROM OLD.credit_note_number
       OR NEW.subtotal IS DISTINCT FROM OLD.subtotal
       OR NEW.total IS DISTINCT FROM OLD.total
    THEN
      IF current_setting('app.customer_merge_active', true) <> 'on'
         AND NOT public.is_platform_owner() THEN
        RAISE EXCEPTION 'Credit note %/% is locked (status=%). Only status/notes may change.',
          OLD.tenant_id, OLD.credit_note_number, OLD.status
          USING ERRCODE = 'P0001';
      END IF;
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status = 'issued' AND OLD.status = 'draft' THEN
      IF NEW.invoice_id IS NOT NULL THEN
        PERFORM public.log_invoice_event(NEW.tenant_id, NEW.invoice_id, 'credit_note_issued',
          jsonb_build_object('credit_note_id', NEW.id, 'credit_note_number', NEW.credit_note_number, 'total', NEW.total));
      END IF;
    ELSIF NEW.status = 'cancelled' THEN
      IF NEW.invoice_id IS NOT NULL THEN
        PERFORM public.log_invoice_event(NEW.tenant_id, NEW.invoice_id, 'credit_note_cancelled',
          jsonb_build_object('credit_note_id', NEW.id, 'credit_note_number', NEW.credit_note_number));
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

SELECT set_config('app.customer_merge_active', 'on', true);

UPDATE public.invoices
SET customer_id = '00332e2e-2e0c-49af-882e-7121873a1cff'
WHERE customer_id = '05ed25fb-2fef-4420-8436-cff6344fdf31'
  AND tenant_id = '75cc6a9e-9d17-4268-92ee-8b595c842dee';

UPDATE public.credit_notes
SET customer_id = '00332e2e-2e0c-49af-882e-7121873a1cff'
WHERE customer_id = '05ed25fb-2fef-4420-8436-cff6344fdf31'
  AND tenant_id = '75cc6a9e-9d17-4268-92ee-8b595c842dee';

UPDATE public.payments
SET customer_id = '00332e2e-2e0c-49af-882e-7121873a1cff'
WHERE customer_id = '05ed25fb-2fef-4420-8436-cff6344fdf31'
  AND tenant_id = '75cc6a9e-9d17-4268-92ee-8b595c842dee';

UPDATE public.pets
SET status = 'archived'
WHERE id = '84c27574-5c47-4447-bc30-69eed38ec1ed'
  AND customer_id = '05ed25fb-2fef-4420-8436-cff6344fdf31';

UPDATE public.customers
SET status = 'archived',
    email = NULL,
    portal_access_enabled = false,
    notes_internal = concat_ws(
      E'\n',
      NULLIF(notes_internal, ''),
      'Merged into SK04703 on 22 Dec 2026. Original email: jemmahjansen2004@gmail.com. Sixteen paid invoices, fifteen payments and CN-00097 moved without financial changes; placeholder Hades SP5103 archived.'
    )
WHERE id = '05ed25fb-2fef-4420-8436-cff6344fdf31'
  AND customer_number = 'SK04512';

UPDATE public.customers
SET email = 'jemmahjansen2004@gmail.com',
    notes_internal = concat_ws(
      E'\n',
      NULLIF(notes_internal, ''),
      'Merged duplicate SK04512 into this account on 22 Dec 2026. Hades SP05286 retained; duplicate placeholder SP5103 archived.'
    )
WHERE id = '00332e2e-2e0c-49af-882e-7121873a1cff'
  AND customer_number = 'SK04703';

SELECT set_config('app.customer_merge_active', 'off', true);

CREATE OR REPLACE FUNCTION public.invoices_lock_after_send()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_locked billing_status[] := ARRAY['sent','part_paid','paid','overdue','cancelled']::billing_status[];
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.status = ANY(v_locked) THEN
    IF NEW.customer_id IS DISTINCT FROM OLD.customer_id
       OR NEW.invoice_number IS DISTINCT FROM OLD.invoice_number
       OR NEW.subtotal IS DISTINCT FROM OLD.subtotal
       OR NEW.total IS DISTINCT FROM OLD.total
       OR NEW.tenant_id IS DISTINCT FROM OLD.tenant_id
    THEN
      IF public.is_platform_owner() THEN
        NULL;
      ELSIF NEW.total IS DISTINCT FROM OLD.total
            OR NEW.subtotal IS DISTINCT FROM OLD.subtotal THEN
        RAISE EXCEPTION 'Invoice %/% is locked (status=%). Line-item and total changes are not allowed. Issue a credit note instead.',
          OLD.tenant_id, OLD.invoice_number, OLD.status
          USING ERRCODE = 'P0001';
      ELSE
        RAISE EXCEPTION 'Invoice %/% is locked (status=%). Only status/notes/xero/payment fields may change.',
          OLD.tenant_id, OLD.invoice_number, OLD.status
          USING ERRCODE = 'P0001';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.credit_notes_lock_and_log()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.status IN ('issued','applied','cancelled') THEN
    IF NEW.customer_id IS DISTINCT FROM OLD.customer_id
       OR NEW.invoice_id IS DISTINCT FROM OLD.invoice_id
       OR NEW.credit_note_number IS DISTINCT FROM OLD.credit_note_number
       OR NEW.subtotal IS DISTINCT FROM OLD.subtotal
       OR NEW.total IS DISTINCT FROM OLD.total
    THEN
      IF NOT public.is_platform_owner() THEN
        RAISE EXCEPTION 'Credit note %/% is locked (status=%). Only status/notes may change.',
          OLD.tenant_id, OLD.credit_note_number, OLD.status
          USING ERRCODE = 'P0001';
      END IF;
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status = 'issued' AND OLD.status = 'draft' THEN
      IF NEW.invoice_id IS NOT NULL THEN
        PERFORM public.log_invoice_event(NEW.tenant_id, NEW.invoice_id, 'credit_note_issued',
          jsonb_build_object('credit_note_id', NEW.id, 'credit_note_number', NEW.credit_note_number, 'total', NEW.total));
      END IF;
    ELSIF NEW.status = 'cancelled' THEN
      IF NEW.invoice_id IS NOT NULL THEN
        PERFORM public.log_invoice_event(NEW.tenant_id, NEW.invoice_id, 'credit_note_cancelled',
          jsonb_build_object('credit_note_id', NEW.id, 'credit_note_number', NEW.credit_note_number));
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;