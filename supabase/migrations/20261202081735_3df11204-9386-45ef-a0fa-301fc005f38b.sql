ALTER TABLE public.hotel_grooming_requests ADD COLUMN IF NOT EXISTS is_additional boolean NOT NULL DEFAULT false;
DROP INDEX IF EXISTS public.hotel_grooming_requests_booking_pet_uq;
CREATE UNIQUE INDEX hotel_grooming_requests_booking_pet_uq
  ON public.hotel_grooming_requests(hotel_booking_id, COALESCE(pet_id::text, lower(coalesce(pet_name,''))))
  WHERE NOT is_additional;

CREATE OR REPLACE FUNCTION public.sync_hotel_grooming_requests(p_booking_id uuid, p_payload jsonb)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_b public.bookings%ROWTYPE; v_pet jsonb; v_pet_id uuid; v_name text;
  v_keep uuid[] := '{}'; v_id uuid; v_any boolean := false;
BEGIN
  SELECT * INTO v_b FROM public.bookings WHERE id = p_booking_id;
  IF NOT FOUND THEN RETURN; END IF;
  IF v_b.service_type::text NOT IN ('hotel_dog','hotel_cat') THEN RETURN; END IF;

  FOR v_pet IN SELECT * FROM jsonb_array_elements(COALESCE(p_payload->'pets','[]'::jsonb))
  LOOP
    IF NOT COALESCE((v_pet->>'grooming_required')::boolean, false) THEN CONTINUE; END IF;
    v_any := true;
    v_pet_id := NULLIF(v_pet->>'pet_id','')::uuid;
    v_name := NULLIF(v_pet->>'name','');
    INSERT INTO public.hotel_grooming_requests(tenant_id, hotel_booking_id, pet_id, customer_id, pet_name, window_start, window_end, customer_notes, status)
    VALUES (v_b.tenant_id, p_booking_id, v_pet_id, v_b.customer_id, v_name,
      COALESCE(v_b.start_date, v_b.start_at::date), COALESCE(v_b.end_date, v_b.end_at::date),
      NULLIF(v_pet->>'grooming_notes',''), 'pending')
    ON CONFLICT (hotel_booking_id, COALESCE(pet_id::text, lower(coalesce(pet_name,'')))) WHERE NOT is_additional
    DO UPDATE SET
      customer_notes = COALESCE(EXCLUDED.customer_notes, public.hotel_grooming_requests.customer_notes),
      window_start = EXCLUDED.window_start, window_end = EXCLUDED.window_end,
      pet_name = COALESCE(EXCLUDED.pet_name, public.hotel_grooming_requests.pet_name),
      status = CASE WHEN public.hotel_grooming_requests.status = 'cancelled' THEN 'pending' ELSE public.hotel_grooming_requests.status END,
      updated_at = now()
    RETURNING id INTO v_id;
    UPDATE public.hotel_grooming_requests SET package_id = (SELECT gp.id FROM public.grooming_packages gp WHERE gp.id::text=v_pet->>'grooming_package_id' AND gp.tenant_id=v_b.tenant_id AND gp.active) WHERE id=v_id AND (status='pending' OR (package_id IS NULL AND billed_invoice_id IS NULL AND status='scheduled')) AND v_pet ? 'grooming_package_id';
    v_keep := array_append(v_keep, v_id);
  END LOOP;

  IF NOT v_any AND COALESCE((p_payload->>'grooming_required')::boolean, false) THEN
    FOR v_pet_id, v_name IN
      SELECT p.id, p.name FROM public.booking_pets bp JOIN public.pets p ON p.id = bp.pet_id WHERE bp.booking_id = p_booking_id
    LOOP
      INSERT INTO public.hotel_grooming_requests(tenant_id, hotel_booking_id, pet_id, customer_id, pet_name, window_start, window_end, customer_notes, status)
      VALUES (v_b.tenant_id, p_booking_id, v_pet_id, v_b.customer_id, v_name,
        COALESCE(v_b.start_date, v_b.start_at::date), COALESCE(v_b.end_date, v_b.end_at::date),
        NULLIF(p_payload->>'grooming_instructions',''), 'pending')
      ON CONFLICT (hotel_booking_id, COALESCE(pet_id::text, lower(coalesce(pet_name,'')))) WHERE NOT is_additional
      DO UPDATE SET updated_at = now()
      RETURNING id INTO v_id;
      v_keep := array_append(v_keep, v_id);
    END LOOP;
  END IF;

  -- Staff-added extra grooms are never cancelled by a form resync.
  UPDATE public.hotel_grooming_requests SET status = 'cancelled', updated_at = now()
   WHERE hotel_booking_id = p_booking_id AND status = 'pending' AND NOT is_additional AND NOT (id = ANY(v_keep));
END; $function$;