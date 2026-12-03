-- Rollback-only regression for Keri's tick/flea and deworming access.
-- Verifies catalog grants and real staff/customer RLS behaviour; no rows survive.
DO $$
DECLARE
  t uuid;
  p uuid;
  staff_actor uuid;
  customer_actor uuid;
  treatment_id uuid;
  hold_id uuid;
  required_role text;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.permissions
    WHERE code = 'pets.manage'
      AND label = 'Manage pet health'
  ) THEN
    RAISE EXCEPTION 'The pets.manage permission catalog entry is missing';
  END IF;

  FOR required_role IN
    SELECT UNNEST(ARRAY[
      'staff_frontdesk',
      'staff_hotel',
      'staff_daycare',
      'tenant_admin',
      'tenant_owner',
      'platform_owner'
    ])
  LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM public.roles r
      JOIN public.role_permissions rp ON rp.role_id = r.id
      JOIN public.permissions permission ON permission.id = rp.permission_id
      WHERE r.code = required_role
        AND permission.code = 'pets.manage'
    ) THEN
      RAISE EXCEPTION 'Role % must have pets.manage', required_role;
    END IF;
  END LOOP;

  FOR required_role IN
    SELECT UNNEST(ARRAY['customer', 'staff_driver', 'staff_read_only'])
  LOOP
    IF EXISTS (
      SELECT 1
      FROM public.roles r
      JOIN public.role_permissions rp ON rp.role_id = r.id
      JOIN public.permissions permission ON permission.id = rp.permission_id
      WHERE r.code = required_role
        AND permission.code = 'pets.manage'
    ) THEN
      RAISE EXCEPTION 'Role % must not receive pets.manage', required_role;
    END IF;
  END LOOP;

  SELECT tu.tenant_id, prof.auth_user_id
  INTO t, staff_actor
  FROM public.tenant_users tu
  JOIN public.profiles prof ON prof.id = tu.profile_id
  JOIN public.user_roles ur ON ur.tenant_user_id = tu.id
  JOIN public.roles r ON r.id = ur.role_id
  WHERE tu.status = 'active'
    AND r.code = 'staff_frontdesk'
    AND prof.auth_user_id IS NOT NULL
  LIMIT 1;

  IF staff_actor IS NULL THEN
    RAISE EXCEPTION 'An active Front Desk staff fixture is required';
  END IF;

  SELECT id INTO p
  FROM public.pets
  WHERE tenant_id = t
  ORDER BY created_at DESC
  LIMIT 1;

  IF p IS NULL THEN
    RAISE EXCEPTION 'A pet fixture is required';
  END IF;

  BEGIN
    PERFORM set_config('request.jwt.claim.sub', staff_actor::text, true);
    EXECUTE 'SET LOCAL ROLE authenticated';

    INSERT INTO public.pet_parasite_treatments (
      tenant_id, pet_id, kind, administered_on, product_name, notes
    ) VALUES (
      t, p, 'tick_flea', current_date, 'Regression product', 'Rollback-only permission test'
    ) RETURNING id INTO treatment_id;

    UPDATE public.pet_parasite_treatments
    SET product_name = 'Updated regression product'
    WHERE id = treatment_id;

    IF NOT EXISTS (
      SELECT 1 FROM public.pet_parasite_treatments
      WHERE id = treatment_id
        AND product_name = 'Updated regression product'
    ) THEN
      RAISE EXCEPTION 'Front Desk must be able to record and edit preventative treatments';
    END IF;

    DELETE FROM public.pet_parasite_treatments WHERE id = treatment_id;

    INSERT INTO public.pet_health_holds (
      tenant_id, pet_id, reason, started_on, blocks_attendance, notes
    ) VALUES (
      t, p, 'other', current_date, false, 'Rollback-only permission test'
    ) RETURNING id INTO hold_id;

    UPDATE public.pet_health_holds
    SET clearance_notes = 'Regression clearance', cleared_at = now()
    WHERE id = hold_id;

    DELETE FROM public.pet_health_holds WHERE id = hold_id;

    SELECT prof.auth_user_id INTO customer_actor
    FROM public.customers c
    JOIN public.profiles prof ON prof.id = c.linked_profile_id
    WHERE c.tenant_id = t
      AND c.portal_access_enabled
      AND prof.auth_user_id IS NOT NULL
      AND NOT public.user_has_tenant_access(c.tenant_id)
    LIMIT 1;

    IF customer_actor IS NOT NULL THEN
      PERFORM set_config('request.jwt.claim.sub', customer_actor::text, true);
      BEGIN
        INSERT INTO public.pet_health_holds (
          tenant_id, pet_id, reason, started_on, blocks_attendance
        ) VALUES (
          t, p, 'other', current_date, true
        );
        RAISE EXCEPTION 'Customer unexpectedly created a staff health hold';
      EXCEPTION WHEN insufficient_privilege THEN NULL;
      END;
    END IF;

    RAISE EXCEPTION USING ERRCODE = 'P0002', MESSAGE = 'PET_HEALTH_PERMISSIONS_PASSED_ROLLBACK';
  EXCEPTION WHEN no_data_found THEN
    IF SQLERRM <> 'PET_HEALTH_PERMISSIONS_PASSED_ROLLBACK' THEN
      RAISE;
    END IF;
  END;
END;
$$;
