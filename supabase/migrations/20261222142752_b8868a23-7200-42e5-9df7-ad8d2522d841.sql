CREATE OR REPLACE VIEW public.customer_aging WITH (security_invoker = true) AS
SELECT i.tenant_id,
    i.customer_id,
    c.full_name AS customer_name,
    c.customer_number,
    c.email AS customer_email,
    sum(CASE WHEN i.due_date >= CURRENT_DATE THEN i.balance_due ELSE 0::numeric END) AS current_bucket,
    sum(CASE WHEN i.due_date < CURRENT_DATE AND i.due_date >= (CURRENT_DATE - 30) THEN i.balance_due ELSE 0::numeric END) AS days_1_30,
    sum(CASE WHEN i.due_date < (CURRENT_DATE - 30) AND i.due_date >= (CURRENT_DATE - 60) THEN i.balance_due ELSE 0::numeric END) AS days_31_60,
    sum(CASE WHEN i.due_date < (CURRENT_DATE - 60) AND i.due_date >= (CURRENT_DATE - 90) THEN i.balance_due ELSE 0::numeric END) AS days_61_90,
    sum(CASE WHEN i.due_date < (CURRENT_DATE - 90) THEN i.balance_due ELSE 0::numeric END) AS days_over_90,
    sum(i.balance_due) AS total_due,
    COALESCE(( SELECT b.balance FROM customer_credit_balances b
          WHERE b.tenant_id = i.tenant_id AND b.customer_id = i.customer_id), 0::numeric) AS credit_balance,
    sum(i.balance_due) - COALESCE(( SELECT b.balance FROM customer_credit_balances b
          WHERE b.tenant_id = i.tenant_id AND b.customer_id = i.customer_id), 0::numeric) AS net_due
   FROM invoices i
     JOIN customers c ON c.id = i.customer_id
  WHERE (i.status = ANY (ARRAY['issued'::billing_status, 'sent'::billing_status, 'part_paid'::billing_status, 'overdue'::billing_status])) AND i.balance_due > 0::numeric
  GROUP BY i.tenant_id, i.customer_id, c.full_name, c.customer_number, c.email;