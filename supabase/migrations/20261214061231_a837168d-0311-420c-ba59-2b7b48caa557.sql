CREATE OR REPLACE FUNCTION public.record_bank_statement_payment(
  p_line_id uuid,
  p_customer_id uuid,
  p_allocations jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_line public.bank_statement_lines%ROWTYPE;
  v_inv public.invoices%ROWTYPE;
  v_alloc jsonb;
  v_inv_id uuid;
  v_amount numeric(12,2);
  v_sum numeric(12,2) := 0;
  v_payment_id uuid;
  v_profile_id uuid;
  v_invoice_ids uuid[] := '{}';
  v_labels text[] := '{}';
BEGIN
  SELECT * INTO v_line FROM public.bank_statement_lines WHERE id = p_line_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Bank statement line not found'; END IF;

  IF NOT public.user_has_tenant_access(v_line.tenant_id)
    OR NOT public.user_has_permission(v_line.tenant_id, 'payments.create') THEN
    RAISE EXCEPTION 'Payment recording permission required';
  END IF;

  IF v_line.status = 'reconciled' AND v_line.payment_id IS NOT NULL THEN
    RETURN jsonb_build_object('payment_id', v_line.payment_id, 'allocated', v_line.amount, 'already_reconciled', true);
  END IF;
  IF v_line.status NOT IN ('matched', 'needs_manual') THEN
    RAISE EXCEPTION 'Only a matched or manually reviewed bank line can be recorded';
  END IF;
  IF v_line.amount <= 0 THEN RAISE EXCEPTION 'Bank payment amount must be greater than zero'; END IF;
  IF jsonb_typeof(p_allocations) <> 'array' OR jsonb_array_length(p_allocations) = 0 THEN
    RAISE EXCEPTION 'Choose at least one invoice allocation';
  END IF;

  PERFORM 1 FROM public.customers WHERE id = p_customer_id AND tenant_id = v_line.tenant_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Customer not found for this tenant'; END IF;

  FOR v_alloc IN SELECT value FROM jsonb_array_elements(p_allocations)
  LOOP
    v_inv_id := (v_alloc->>'invoice_id')::uuid;
    v_amount := ROUND((v_alloc->>'amount')::numeric, 2);
    IF v_inv_id IS NULL OR v_amount IS NULL OR v_amount <= 0 THEN
      RAISE EXCEPTION 'Each allocation needs an invoice and an amount greater than zero';
    END IF;
    IF v_inv_id = ANY(v_invoice_ids) THEN RAISE EXCEPTION 'An invoice can only be allocated once'; END IF;

    SELECT * INTO v_inv FROM public.invoices WHERE id = v_inv_id FOR UPDATE;
    IF NOT FOUND OR v_inv.tenant_id <> v_line.tenant_id OR v_inv.customer_id <> p_customer_id THEN
      RAISE EXCEPTION 'Every invoice must belong to the selected customer';
    END IF;
    IF v_inv.status IN ('draft', 'cancelled') OR COALESCE(v_inv.balance_due, 0) <= 0 THEN
      RAISE EXCEPTION 'Invoice % is not outstanding', COALESCE(v_inv.invoice_number, v_inv.id::text);
    END IF;
    IF v_amount > v_inv.balance_due + 0.005 THEN
      RAISE EXCEPTION 'Allocation exceeds the outstanding balance on invoice %', COALESCE(v_inv.invoice_number, v_inv.id::text);
    END IF;

    v_invoice_ids := v_invoice_ids || v_inv_id;
    v_labels := v_labels || COALESCE(v_inv.invoice_number, v_inv.id::text);
    v_sum := v_sum + v_amount;
  END LOOP;

  IF ABS(v_sum - v_line.amount) > 0.005 THEN
    RAISE EXCEPTION 'Allocations (%) must equal the bank payment amount (%)', v_sum, v_line.amount;
  END IF;

  SELECT id INTO v_profile_id FROM public.profiles WHERE auth_user_id = auth.uid() LIMIT 1;

  INSERT INTO public.payments(
    tenant_id, customer_id, invoice_id, amount, payment_method, payment_reference,
    paid_at, status, notes, recorded_by
  ) VALUES (
    v_line.tenant_id, p_customer_id, NULL, v_line.amount, 'eft', LEFT(v_line.description, 120),
    (v_line.txn_date::timestamp + interval '10 hours') AT TIME ZONE 'Africa/Johannesburg',
    'received',
    CONCAT('Bank statement', CASE WHEN v_line.statement_name IS NOT NULL THEN CONCAT(' ', v_line.statement_name) ELSE '' END,
      ' · split across ', array_length(v_invoice_ids, 1), ' invoices'),
    v_profile_id
  ) RETURNING id INTO v_payment_id;

  FOR v_alloc IN SELECT value FROM jsonb_array_elements(p_allocations)
  LOOP
    v_inv_id := (v_alloc->>'invoice_id')::uuid;
    v_amount := ROUND((v_alloc->>'amount')::numeric, 2);
    INSERT INTO public.payment_allocations(tenant_id, payment_id, invoice_id, amount, created_by)
    VALUES (v_line.tenant_id, v_payment_id, v_inv_id, v_amount, auth.uid());

    PERFORM public.log_invoice_event(
      v_line.tenant_id, v_inv_id, 'payment_recorded',
      jsonb_build_object(
        'amount', v_amount, 'method', 'eft', 'reference', LEFT(v_line.description, 120),
        'payment_id', v_payment_id, 'bank_statement_line_id', v_line.id, 'shared_payment', true
      )
    );
  END LOOP;

  UPDATE public.bank_statement_lines SET
    status = 'reconciled', payment_id = v_payment_id, invoice_id = NULL, customer_id = p_customer_id,
    match_reason = CONCAT('Split across ', array_length(v_labels, 1), ' invoices: ', array_to_string(v_labels, ', ')),
    reconciled_at = now(), reconciled_by = auth.uid()
  WHERE id = v_line.id;

  RETURN jsonb_build_object(
    'payment_id', v_payment_id, 'allocated', v_sum,
    'invoice_count', array_length(v_invoice_ids, 1), 'already_reconciled', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_bank_statement_payment(uuid, uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_bank_statement_payment(uuid, uuid, jsonb) TO authenticated, service_role;