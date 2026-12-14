CREATE SCHEMA IF NOT EXISTS bank_recon_private;
REVOKE ALL ON SCHEMA bank_recon_private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA bank_recon_private TO authenticated, service_role;

ALTER FUNCTION public.record_bank_statement_payment(uuid, uuid, jsonb) SET SCHEMA bank_recon_private;
REVOKE ALL ON FUNCTION bank_recon_private.record_bank_statement_payment(uuid, uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION bank_recon_private.record_bank_statement_payment(uuid, uuid, jsonb) TO authenticated, service_role;

CREATE FUNCTION public.record_bank_statement_payment(p_line_id uuid, p_customer_id uuid, p_allocations jsonb)
RETURNS jsonb
LANGUAGE sql
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT bank_recon_private.record_bank_statement_payment(p_line_id, p_customer_id, p_allocations);
$$;

REVOKE ALL ON FUNCTION public.record_bank_statement_payment(uuid, uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_bank_statement_payment(uuid, uuid, jsonb) TO authenticated, service_role;