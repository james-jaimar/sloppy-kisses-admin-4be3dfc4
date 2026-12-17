ALTER TABLE public.invoicing_settings ADD COLUMN IF NOT EXISTS auto_apply_customer_credit boolean NOT NULL DEFAULT true;
ALTER TABLE public.customer_credit_ledger ADD COLUMN IF NOT EXISTS auto_applied boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS customer_credit_ledger_invoice_alloc_idx
  ON public.customer_credit_ledger(source_invoice_id) WHERE entry_type = 'allocation';

CREATE SCHEMA IF NOT EXISTS customer_credit_private;
REVOKE ALL ON SCHEMA customer_credit_private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA customer_credit_private TO authenticated, service_role;

-- Keeps one invoice's credit allocations in step with what it still owes.
-- p_allow_apply = true may draw on available credit; false only hands back excess automatic credit.
CREATE OR REPLACE FUNCTION customer_credit_private.sync_invoice_credit(p_invoice_id uuid, p_allow_apply boolean)
RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_inv public.invoices;
  v_cash numeric(12,2); v_cn numeric(12,2); v_alloc numeric(12,2); v_auto numeric(12,2);
  v_owed numeric(12,2); v_move numeric(12,2) := 0;
  v_bal numeric(12,2); v_reserved numeric(12,2); v_new_bal numeric(12,2);
BEGIN
  IF p_invoice_id IS NULL THEN RETURN 0; END IF;
  SELECT * INTO v_inv FROM public.invoices WHERE id = p_invoice_id FOR UPDATE;
  IF v_inv.id IS NULL OR v_inv.status IN ('draft','cancelled') THEN RETURN 0; END IF;

  SELECT COALESCE((SELECT SUM(pa.amount) FROM public.payment_allocations pa WHERE pa.invoice_id = p_invoice_id), 0)
       + COALESCE((SELECT SUM(p.amount) FROM public.payments p
                   WHERE p.invoice_id = p_invoice_id
                     AND p.status NOT IN ('failed','cancelled','voided','refunded')
                     AND NOT EXISTS (SELECT 1 FROM public.payment_allocations pa2 WHERE pa2.payment_id = p.id)), 0)
    INTO v_cash;
  SELECT COALESCE(SUM(amount),0) INTO v_cn FROM public.credit_note_applications WHERE invoice_id = p_invoice_id;
  SELECT COALESCE(-SUM(amount),0), COALESCE(-SUM(amount) FILTER (WHERE auto_applied),0)
    INTO v_alloc, v_auto
    FROM public.customer_credit_ledger
    WHERE source_invoice_id = p_invoice_id AND entry_type = 'allocation';

  v_owed := v_inv.total - v_cash - v_cn - v_alloc;

  IF v_owed < -0.005 AND v_auto > 0.005 THEN
    -- Overpaid: hand automatically applied credit back to the customer.
    v_move := -LEAST(-v_owed, v_auto);
    INSERT INTO public.customer_credit_ledger(tenant_id, customer_id, entry_type, amount, source_invoice_id, notes, created_by, auto_applied)
    VALUES (v_inv.tenant_id, v_inv.customer_id, 'allocation', -v_move, v_inv.id,
            'Credit returned — not needed on ' || v_inv.invoice_number, auth.uid(), true);
  ELSIF v_owed > 0.005 AND p_allow_apply AND v_inv.total > 0
        AND COALESCE((SELECT s.auto_apply_customer_credit FROM public.invoicing_settings s WHERE s.tenant_id = v_inv.tenant_id), true)
        AND NOT EXISTS (SELECT 1 FROM public.stock_movements sm
                        WHERE sm.tenant_id = v_inv.tenant_id AND sm.ref_type = 'invoice' AND sm.ref_id = v_inv.id) THEN
    PERFORM pg_advisory_xact_lock(hashtextextended('customer-credit:' || v_inv.customer_id::text, 0));
    SELECT COALESCE(SUM(amount),0) INTO v_bal FROM public.customer_credit_ledger
      WHERE tenant_id = v_inv.tenant_id AND customer_id = v_inv.customer_id;
    -- Credit held for another re-billed invoice that is still a draft stays reserved for it.
    SELECT COALESCE(SUM(GREATEST(h.held, 0)), 0) INTO v_reserved
    FROM (
      SELECT (SELECT COALESCE(SUM(l.amount),0) FROM public.customer_credit_ledger l
              WHERE l.tenant_id = d.tenant_id AND l.customer_id = d.customer_id
                AND l.source_credit_note_id = d.rebill_credit_note_id) AS held
      FROM public.invoices d
      WHERE d.tenant_id = v_inv.tenant_id AND d.customer_id = v_inv.customer_id
        AND d.status = 'draft' AND d.rebill_credit_note_id IS NOT NULL AND d.id <> v_inv.id
    ) h;
    v_move := round(LEAST(v_owed, GREATEST(v_bal - v_reserved, 0)), 2);
    IF v_move > 0 THEN
      INSERT INTO public.customer_credit_ledger(tenant_id, customer_id, entry_type, amount, source_invoice_id, notes, created_by, auto_applied)
      VALUES (v_inv.tenant_id, v_inv.customer_id, 'allocation', -v_move, v_inv.id,
              'Applied automatically to ' || v_inv.invoice_number, auth.uid(), true);
    ELSE
      v_move := 0;
    END IF;
  END IF;

  IF v_move = 0 THEN RETURN 0; END IF;

  v_alloc := v_alloc + v_move;
  v_new_bal := GREATEST(v_inv.total - v_cash - v_cn - v_alloc, 0);
  UPDATE public.invoices i SET
    amount_paid = v_cash + v_alloc,
    balance_due = v_new_bal,
    status = CASE
      WHEN v_new_bal <= 0.005 THEN 'paid'::billing_status
      WHEN v_cash + v_alloc + v_cn > 0 THEN 'part_paid'::billing_status
      WHEN i.status IN ('paid','part_paid') THEN 'issued'::billing_status
      ELSE i.status END,
    updated_at = now()
  WHERE i.id = v_inv.id;

  PERFORM public.log_invoice_event(v_inv.tenant_id, v_inv.id,
    CASE WHEN v_move > 0 THEN 'credit_allocated' ELSE 'credit_returned' END,
    jsonb_build_object('amount', abs(v_move), 'automatic', true,
      'notes', CASE WHEN v_move > 0 THEN 'Customer credit applied automatically' ELSE 'Customer credit returned' END));
  RETURN v_move;
END $$;
REVOKE ALL ON FUNCTION customer_credit_private.sync_invoice_credit(uuid, boolean) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION customer_credit_private.invoices_sync_credit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.status IN ('draft','cancelled') THEN RETURN NEW; END IF;
  IF OLD.status = 'draft' THEN
    PERFORM customer_credit_private.sync_invoice_credit(NEW.id, true);
  ELSIF NEW.total IS DISTINCT FROM OLD.total THEN
    PERFORM customer_credit_private.sync_invoice_credit(NEW.id, false);
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION customer_credit_private.invoices_sync_credit() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS invoices_sync_customer_credit_trg ON public.invoices;
CREATE TRIGGER invoices_sync_customer_credit_trg AFTER UPDATE OF status, total ON public.invoices
FOR EACH ROW EXECUTE FUNCTION customer_credit_private.invoices_sync_credit();

-- Balance recalculation now keeps credit that was used on the invoice.
CREATE OR REPLACE FUNCTION public.recompute_invoice_payments(p_invoice_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE
  v_paid numeric(12,2);
  v_credit numeric(12,2);
  v_alloc numeric(12,2);
BEGIN
  IF p_invoice_id IS NULL THEN RETURN; END IF;

  SELECT COALESCE((SELECT SUM(pa.amount) FROM public.payment_allocations pa WHERE pa.invoice_id = p_invoice_id), 0)
       + COALESCE((SELECT SUM(p.amount) FROM public.payments p
                   WHERE p.invoice_id = p_invoice_id
                     AND p.status NOT IN ('failed','cancelled','voided','refunded')
                     AND NOT EXISTS (SELECT 1 FROM public.payment_allocations pa2 WHERE pa2.payment_id = p.id)), 0)
    INTO v_paid;

  SELECT GREATEST(COALESCE(-SUM(amount),0), 0) INTO v_alloc FROM public.customer_credit_ledger
    WHERE source_invoice_id = p_invoice_id AND entry_type = 'allocation';
  v_paid := v_paid + v_alloc;

  SELECT COALESCE(SUM(amount),0) INTO v_credit FROM public.credit_note_applications WHERE invoice_id=p_invoice_id;
  UPDATE public.invoices i SET
    amount_paid = v_paid,
    balance_due = GREATEST(i.total - v_paid - v_credit, 0),
    status = CASE
      WHEN i.status IN ('draft','cancelled') THEN i.status
      WHEN v_paid + v_credit >= i.total - 0.005 THEN 'paid'::billing_status
      WHEN v_paid > 0 OR v_credit > 0 THEN 'part_paid'::billing_status
      WHEN i.status IN ('paid','part_paid') THEN 'issued'::billing_status
      ELSE i.status
    END
  WHERE i.id = p_invoice_id;

  PERFORM customer_credit_private.sync_invoice_credit(p_invoice_id, false);
END;
$function$;

-- Payment in advance: a real payment plus the same amount of customer credit.
CREATE OR REPLACE FUNCTION customer_credit_private.record_customer_prepayment(
  p_customer_id uuid, p_amount numeric, p_method text, p_reference text, p_paid_on date, p_notes text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_tenant uuid; v_amount numeric(12,2) := round(p_amount, 2);
  v_method public.payment_method; v_label text;
  v_today date := (now() AT TIME ZONE 'Africa/Johannesburg')::date;
  v_date date; v_payment uuid; v_ledger uuid; v_bal numeric(12,2);
  v_ref text := nullif(btrim(p_reference), ''); v_note text := nullif(btrim(p_notes), '');
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'You must be signed in to record a payment' USING ERRCODE = '42501';
  END IF;
  SELECT tenant_id INTO v_tenant FROM public.customers WHERE id = p_customer_id;
  IF v_tenant IS NULL THEN RAISE EXCEPTION 'Customer not found'; END IF;
  IF NOT (public.user_has_permission(v_tenant, 'payments.create')
          AND public.user_has_permission(v_tenant, 'customer_credit.adjust')) THEN
    RAISE EXCEPTION 'You do not have permission to record a payment in advance' USING ERRCODE = '42501';
  END IF;
  IF v_amount IS NULL OR v_amount <= 0 OR v_amount > 1000000 THEN
    RAISE EXCEPTION 'Amount must be greater than zero' USING ERRCODE = '22023';
  END IF;
  v_date := COALESCE(p_paid_on, v_today);
  IF v_date > v_today THEN
    RAISE EXCEPTION 'The payment date cannot be in the future' USING ERRCODE = '22023';
  END IF;
  SELECT pm.label INTO v_label FROM public.payment_methods pm
    WHERE pm.tenant_id = v_tenant AND pm.code = p_method AND pm.is_active;
  IF v_label IS NULL THEN
    RAISE EXCEPTION 'Choose an active payment method' USING ERRCODE = '22023';
  END IF;
  BEGIN
    v_method := p_method::public.payment_method;
  EXCEPTION WHEN invalid_text_representation THEN
    RAISE EXCEPTION 'Choose an active payment method' USING ERRCODE = '22023';
  END;

  PERFORM pg_advisory_xact_lock(hashtextextended('customer-credit:' || p_customer_id::text, 0));

  INSERT INTO public.payments(tenant_id, customer_id, invoice_id, amount, payment_method, payment_reference,
                              paid_at, status, notes, recorded_by)
  VALUES (v_tenant, p_customer_id, NULL, v_amount, v_method, v_ref,
          (v_date + time '10:00') AT TIME ZONE 'Africa/Johannesburg', 'received',
          'Payment in advance — held as customer credit' || COALESCE(' · ' || v_note, ''),
          public.current_profile_id())
  RETURNING id INTO v_payment;

  INSERT INTO public.customer_credit_ledger(tenant_id, customer_id, entry_type, amount, source_payment_id, entry_date, notes, created_by)
  VALUES (v_tenant, p_customer_id, 'overpayment', v_amount, v_payment, v_date,
          'Payment in advance · ' || v_label || COALESCE(' · ' || v_ref, '') || COALESCE(' · ' || v_note, ''),
          auth.uid())
  RETURNING id INTO v_ledger;

  SELECT COALESCE(SUM(amount),0) INTO v_bal FROM public.customer_credit_ledger
    WHERE tenant_id = v_tenant AND customer_id = p_customer_id;
  RETURN jsonb_build_object('payment_id', v_payment, 'ledger_id', v_ledger, 'amount', v_amount, 'balance', v_bal);
END $$;
REVOKE ALL ON FUNCTION customer_credit_private.record_customer_prepayment(uuid, numeric, text, text, date, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION customer_credit_private.record_customer_prepayment(uuid, numeric, text, text, date, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.record_customer_prepayment(
  p_customer_id uuid, p_amount numeric, p_method text,
  p_reference text DEFAULT NULL, p_paid_on date DEFAULT NULL, p_notes text DEFAULT NULL)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path TO 'public' AS $$
  SELECT customer_credit_private.record_customer_prepayment(p_customer_id, p_amount, p_method, p_reference, p_paid_on, p_notes);
$$;
REVOKE ALL ON FUNCTION public.record_customer_prepayment(uuid, numeric, text, text, date, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_customer_prepayment(uuid, numeric, text, text, date, text) TO authenticated;

-- Overpaying an invoice: the extra amount is kept as customer credit (the old insert named columns that do not exist).
DO $patch$
DECLARE d text; n text;
BEGIN
  SELECT pg_get_functiondef('public.allocate_payment(uuid,jsonb)'::regprocedure) INTO d;
  IF strpos(d, 'source_type, source_id') = 0 OR strpos(d, '''credit'', v_remainder,') = 0
     OR strpos(d, '''payment'', p_payment_id, ''Unallocated remainder from payment''') = 0
     OR strpos(d, 'IF v_remainder > 0.005 THEN') = 0 THEN
    RAISE EXCEPTION 'allocate_payment no longer matches the expected definition';
  END IF;
  n := replace(d, 'source_type, source_id', 'source_payment_id');
  n := replace(n, '''credit'', v_remainder,', '''overpayment'', v_remainder,');
  n := replace(n, '''payment'', p_payment_id, ''Unallocated remainder from payment''', 'p_payment_id, ''Overpayment kept as credit''');
  n := replace(n, 'IF v_remainder > 0.005 THEN',
    'IF v_remainder > 0.005 AND NOT EXISTS (SELECT 1 FROM public.customer_credit_ledger l WHERE l.source_payment_id = p_payment_id AND l.entry_type = ''overpayment'') THEN');
  EXECUTE n;
END $patch$;

-- Front Desk can add and apply customer credit.
INSERT INTO public.role_permissions(role_id, permission_id)
SELECT r.id, p.id FROM public.roles r CROSS JOIN public.permissions p
WHERE r.code = 'staff_frontdesk' AND p.code IN ('customer_credit.adjust', 'customer_credit.allocate')
ON CONFLICT DO NOTHING;