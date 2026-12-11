CREATE TABLE public.bank_statement_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  statement_name text,
  line_hash text NOT NULL,
  txn_date date NOT NULL,
  description text NOT NULL,
  amount numeric(12,2) NOT NULL,
  balance numeric(14,2),
  status text NOT NULL DEFAULT 'needs_manual' CHECK (status IN ('matched','already_recorded','merchant_payout','needs_manual','reconciled','ignored')),
  match_reason text,
  invoice_id uuid REFERENCES public.invoices(id) ON DELETE SET NULL,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  payment_id uuid REFERENCES public.payments(id) ON DELETE SET NULL,
  reconciled_at timestamptz,
  reconciled_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, line_hash)
);
CREATE INDEX bank_statement_lines_tenant_date_idx ON public.bank_statement_lines (tenant_id, txn_date);
CREATE INDEX bank_statement_lines_invoice_idx ON public.bank_statement_lines (invoice_id);
CREATE INDEX bank_statement_lines_customer_idx ON public.bank_statement_lines (customer_id);
CREATE INDEX bank_statement_lines_payment_idx ON public.bank_statement_lines (payment_id);
GRANT SELECT, INSERT, UPDATE ON public.bank_statement_lines TO authenticated;
GRANT ALL ON public.bank_statement_lines TO service_role;
ALTER TABLE public.bank_statement_lines ENABLE ROW LEVEL SECURITY;
CREATE POLICY bsl_select ON public.bank_statement_lines FOR SELECT TO authenticated
  USING (user_has_tenant_access(tenant_id) AND user_has_permission(tenant_id, 'payments.view'));
CREATE POLICY bsl_insert ON public.bank_statement_lines FOR INSERT TO authenticated
  WITH CHECK (user_has_tenant_access(tenant_id) AND user_has_permission(tenant_id, 'payments.create'));
CREATE POLICY bsl_update ON public.bank_statement_lines FOR UPDATE TO authenticated
  USING (user_has_tenant_access(tenant_id) AND user_has_permission(tenant_id, 'payments.create'))
  WITH CHECK (user_has_tenant_access(tenant_id) AND user_has_permission(tenant_id, 'payments.create'));
CREATE TRIGGER bsl_updated_at BEFORE UPDATE ON public.bank_statement_lines
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();