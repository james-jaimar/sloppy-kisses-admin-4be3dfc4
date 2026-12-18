-- customer_notes write policies checked 'customers.edit', a permission code that does not exist
-- (the real code is 'customers.update'), so only platform owners could write notes.
DROP POLICY IF EXISTS "Staff can add customer notes" ON public.customer_notes;
DROP POLICY IF EXISTS "Staff can edit customer notes" ON public.customer_notes;
DROP POLICY IF EXISTS "Staff can delete customer notes" ON public.customer_notes;

-- Daycare staff may also add a note: the daycare "lasting note" option saves onto the customer record.
CREATE POLICY "Staff can add customer notes"
  ON public.customer_notes FOR INSERT TO authenticated
  WITH CHECK (
    public.user_has_permission(tenant_id, 'customers.update')
    OR public.user_has_permission(tenant_id, 'daycare.notes')
  );

CREATE POLICY "Staff can edit customer notes"
  ON public.customer_notes FOR UPDATE TO authenticated
  USING (public.user_has_permission(tenant_id, 'customers.update'))
  WITH CHECK (public.user_has_permission(tenant_id, 'customers.update'));

CREATE POLICY "Staff can delete customer notes"
  ON public.customer_notes FOR DELETE TO authenticated
  USING (public.user_has_permission(tenant_id, 'customers.update'));