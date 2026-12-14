DROP FUNCTION public.record_bank_statement_payment(uuid, uuid, jsonb);
DROP FUNCTION bank_recon_private.record_bank_statement_payment(uuid, uuid, jsonb);

CREATE FUNCTION bank_recon_private.record_bank_statement_payment(p_line_id uuid, p_customer_id uuid, p_allocations jsonb, p_settled jsonb DEFAULT '[]'::jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_line public.bank_statement_lines%ROWTYPE;
  v_inv public.invoices%ROWTYPE;
  v_alloc jsonb;
  v_inv_id uuid;
  v_amount numeric(12,2);
  v_label text;
  v_sum numeric(12,2) := 0;
  v_settled_sum numeric(12,2) := 0;
  v_payment_id uuid;
  v_profile_id uuid;
  v_invoice_ids uuid[] := '{}';
  v_labels text[] := '{}';
  v_settled_labels text[] := '{}';
  v_reason text;
BEGIN
  SELECT * INTO v_line FROM public.bank_statement_lines WHERE id = p_line_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Bank statement line not found'; END IF;
  IF NOT public.user_has_tenant_access(v_line.tenant_id)
    OR NOT public.user_has_permission(v_line.tenant_id, 'payments.create') THEN
    RAISE EXCEPTION 'Payment recording permission required';
  END IF;
  IF v_line.status = 'reconciled' THEN
    RETURN jsonb_build_object('payment_id', v_line.payment_id, 'allocated', v_line.amount, 'already_reconciled', true);
  END IF;
  IF v_line.status NOT IN ('matched', 'needs_manual') THEN
    RAISE EXCEPTION 'Only a matched or manually reviewed bank line can be recorded';
  END IF;
  IF v_line.amount <= 0 THEN RAISE EXCEPTION 'Bank payment amount must be greater than zero'; END IF;
  p_allocations := COALESCE(p_allocations, '[]'::jsonb);
  p_settled := COALESCE(p_settled, '[]'::jsonb);
  IF jsonb_typeof(p_allocations) <> 'array' OR jsonb_typeof(p_settled) <> 'array'
    OR jsonb_array_length(p_allocations) + jsonb_array_length(p_settled) = 0 THEN
    RAISE EXCEPTION 'Choose at least one invoice allocation';
  END IF;

  PERFORM 1 FROM public.customers WHERE id = p_customer_id AND tenant_id = v_line.tenant_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Customer not found for this tenant'; END IF;

  FOR v_alloc IN SELECT value FROM jsonb_array_elements(p_allocations) LOOP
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
    v_labels := v_labels || CONCAT(COALESCE(v_inv.invoice_number, v_inv.id::text), ' (', to_char(v_amount, 'FM999999990.00'), ')');
    v_sum := v_sum + v_amount;
  END LOOP;

  -- Already-settled portions: explained only, never a new payment.
  FOR v_alloc IN SELECT value FROM jsonb_array_elements(p_settled) LOOP
    v_inv_id := NULLIF(v_alloc->>'invoice_id', '')::uuid;
    v_amount := ROUND((v_alloc->>'amount')::numeric, 2);
    v_label := NULLIF(btrim(v_alloc->>'note'), '');
    IF v_amount IS NULL OR v_amount <= 0 THEN
      RAISE EXCEPTION 'Each settled portion needs an amount greater than zero';
    END IF;
    IF v_inv_id IS NOT NULL THEN
      IF v_inv_id = ANY(v_invoice_ids) THEN RAISE EXCEPTION 'An invoice can only be allocated once'; END IF;
      SELECT * INTO v_inv FROM public.invoices WHERE id = v_inv_id;
      IF NOT FOUND OR v_inv.tenant_id <> v_line.tenant_id OR v_inv.customer_id <> p_customer_id THEN
        RAISE EXCEPTION 'Every invoice must belong to the selected customer';
      END IF;
      IF v_inv.status IN ('draft', 'cancelled') OR COALESCE(v_inv.balance_due, 0) > 0.005 THEN
        RAISE EXCEPTION 'Invoice % is not fully paid; allocate it as a payment instead', COALESCE(v_inv.invoice_number, v_inv.id::text);
      END IF;
      IF v_amount > COALESCE(v_inv.total_amount, v_amount) + 0.005 THEN
        RAISE EXCEPTION 'Settled amount exceeds the total of invoice %', COALESCE(v_inv.invoice_number, v_inv.id::text);
      END IF;
      v_invoice_ids := v_invoice_ids || v_inv_id;
      v_label := COALESCE(v_inv.invoice_number, v_inv.id::text);
    ELSIF v_label IS NULL THEN
      RAISE EXCEPTION 'Add a note for a settled portion that is not linked to an invoice';
    END IF;
    v_settled_labels := v_settled_labels || CONCAT(LEFT(v_label, 80), ' (', to_char(v_amount, 'FM999999990.00'), ')');
    v_settled_sum := v_settled_sum + v_amount;
  END LOOP;

  IF ABS(v_sum + v_settled_sum - v_line.amount) > 0.005 THEN
    RAISE EXCEPTION 'Allocations (%) must equal the bank payment amount (%)', v_sum + v_settled_sum, v_line.amount;
  END IF;

  IF v_sum > 0 THEN
    SELECT id INTO v_profile_id FROM public.profiles WHERE auth_user_id = auth.uid() LIMIT 1;
    INSERT INTO public.payments(tenant_id, customer_id, invoice_id, amount, payment_method, payment_reference, paid_at, status, notes, recorded_by)
    VALUES (
      v_line.tenant_id, p_customer_id, NULL, v_sum, 'eft', LEFT(v_line.description, 120),
      (v_line.txn_date::timestamp + interval '10 hours') AT TIME ZONE 'Africa/Johannesburg', 'received',
      CONCAT('Bank statement', CASE WHEN v_line.statement_name IS NOT NULL THEN CONCAT(' ', v_line.statement_name) ELSE '' END,
        ' · split across ', jsonb_array_length(p_allocations), ' invoices',
        CASE WHEN v_settled_sum > 0 THEN CONCAT(' · ', to_char(v_settled_sum, 'FM999999990.00'), ' of ', to_char(v_line.amount, 'FM999999990.00'), ' already settled') ELSE '' END),
      v_profile_id
    ) RETURNING id INTO v_payment_id;

    FOR v_alloc IN SELECT value FROM jsonb_array_elements(p_allocations) LOOP
      v_inv_id := (v_alloc->>'invoice_id')::uuid;
      v_amount := ROUND((v_alloc->>'amount')::numeric, 2);
      INSERT INTO public.payment_allocations(tenant_id, payment_id, invoice_id, amount, created_by)
      VALUES (v_line.tenant_id, v_payment_id, v_inv_id, v_amount, auth.uid());
      PERFORM public.log_invoice_event(v_line.tenant_id, v_inv_id, 'payment_recorded',
        jsonb_build_object('amount', v_amount, 'method', 'eft', 'reference', LEFT(v_line.description, 120),
          'payment_id', v_payment_id, 'bank_statement_line_id', v_line.id, 'shared_payment', true));
    END LOOP;
  END IF;

  v_reason := CONCAT_WS('; ',
    CASE WHEN array_length(v_labels, 1) > 0 THEN CONCAT('Paid ', array_to_string(v_labels, ', ')) END,
    CASE WHEN array_length(v_settled_labels, 1) > 0 THEN CONCAT('Already settled ', array_to_string(v_settled_labels, ', ')) END);

  UPDATE public.bank_statement_lines SET
    status = 'reconciled', payment_id = v_payment_id, invoice_id = NULL, customer_id = p_customer_id,
    match_reason = LEFT(v_reason, 1000), reconciled_at = now(), reconciled_by = auth.uid()
  WHERE id = v_line.id;

  RETURN jsonb_build_object('payment_id', v_payment_id, 'allocated', v_sum, 'already_settled', v_settled_sum,
    'invoice_count', jsonb_array_length(p_allocations), 'already_reconciled', false);
END;
$function$;

REVOKE ALL ON FUNCTION bank_recon_private.record_bank_statement_payment(uuid, uuid, jsonb, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION bank_recon_private.record_bank_statement_payment(uuid, uuid, jsonb, jsonb) TO authenticated, service_role;

CREATE FUNCTION public.record_bank_statement_payment(p_line_id uuid, p_customer_id uuid, p_allocations jsonb, p_settled jsonb DEFAULT '[]'::jsonb)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path = public
AS $$ SELECT bank_recon_private.record_bank_statement_payment(p_line_id, p_customer_id, p_allocations, p_settled); $$;

REVOKE ALL ON FUNCTION public.record_bank_statement_payment(uuid, uuid, jsonb, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_bank_statement_payment(uuid, uuid, jsonb, jsonb) TO authenticated, service_role;