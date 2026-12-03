INSERT INTO public.permissions (id, code, label, description)
VALUES (
  gen_random_uuid(),
  'pets.manage',
  'Manage pet health',
  'Record preventative treatments and manage pet health holds'
)
ON CONFLICT (code) DO UPDATE
SET label = EXCLUDED.label,
    description = EXCLUDED.description;

INSERT INTO public.role_permissions (id, role_id, permission_id)
SELECT gen_random_uuid(), r.id, p.id
FROM public.roles r
CROSS JOIN public.permissions p
WHERE p.code = 'pets.manage'
  AND r.code IN (
    'staff_frontdesk',
    'staff_hotel',
    'staff_daycare',
    'tenant_admin',
    'tenant_owner',
    'platform_owner'
  )
ON CONFLICT (role_id, permission_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.charge_arrival_parasite_treatment(
  p_booking_id uuid,
  p_pet_id uuid,
  p_kind text DEFAULT 'tick_flea'::text,
  p_product text DEFAULT NULL::text,
  p_note text DEFAULT NULL::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_b record;
  v_fee numeric;
  v_label text;
  v_invoice uuid;
BEGIN
  SELECT * INTO v_b FROM public.bookings WHERE id = p_booking_id;
  IF v_b.id IS NULL THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;
  IF NOT public.user_has_tenant_access(v_b.tenant_id)
     OR NOT public.user_has_permission(v_b.tenant_id, 'pets.manage') THEN
    RAISE EXCEPTION 'Not permitted';
  END IF;
  IF NOT EXISTS (
    SELECT 1
    FROM public.booking_pets bp
    WHERE bp.booking_id = p_booking_id
      AND bp.pet_id = p_pet_id
  ) THEN
    RAISE EXCEPTION 'Pet is not linked to this booking';
  END IF;

  SELECT coalesce(parasite_treatment_fee_zar, 0) INTO v_fee
  FROM public.policy_settings
  WHERE tenant_id = v_b.tenant_id;

  SELECT label INTO v_label
  FROM public.parasite_treatment_rules
  WHERE tenant_id = v_b.tenant_id
    AND kind = p_kind;

  IF v_label IS NULL THEN
    RAISE EXCEPTION 'Parasite treatment rule not found';
  END IF;

  INSERT INTO public.pet_parasite_treatments (
    tenant_id,
    pet_id,
    kind,
    administered_on,
    product_name,
    notes,
    recorded_by
  )
  VALUES (
    v_b.tenant_id,
    p_pet_id,
    p_kind,
    current_date,
    p_product,
    coalesce(p_note, 'Applied on arrival — no proof of treatment'),
    auth.uid()
  );

  IF coalesce(v_fee, 0) > 0 THEN
    v_invoice := public.ensure_draft_invoice(p_booking_id);
    IF v_invoice IS NOT NULL THEN
      INSERT INTO public.invoice_items (
        tenant_id,
        invoice_id,
        booking_id,
        description,
        quantity,
        unit_price,
        sort_order
      )
      VALUES (
        v_b.tenant_id,
        v_invoice,
        p_booking_id,
        v_label || ' applied on arrival',
        1,
        v_fee,
        coalesce((
          SELECT max(sort_order) + 1
          FROM public.invoice_items
          WHERE invoice_id = v_invoice
        ), 100)
      );
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'charged', coalesce(v_fee, 0),
    'invoice_id', v_invoice
  );
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.charge_arrival_parasite_treatment(uuid, uuid, text, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.charge_arrival_parasite_treatment(uuid, uuid, text, text, text) TO authenticated, service_role;

DO $$
DECLARE
  v_missing text[];
BEGIN
  SELECT array_agg(role_code ORDER BY role_code)
  INTO v_missing
  FROM (
    SELECT required.role_code
    FROM (VALUES
      ('staff_frontdesk'),
      ('staff_hotel'),
      ('staff_daycare'),
      ('tenant_admin'),
      ('tenant_owner')
    ) AS required(role_code)
    WHERE NOT EXISTS (
      SELECT 1
      FROM public.roles r
      JOIN public.role_permissions rp ON rp.role_id = r.id
      JOIN public.permissions p ON p.id = rp.permission_id
      WHERE r.code = required.role_code
        AND p.code = 'pets.manage'
    )
  ) missing;

  IF v_missing IS NOT NULL THEN
    RAISE EXCEPTION 'Pet health permission was not granted to: %', array_to_string(v_missing, ', ');
  END IF;
END;
$$;