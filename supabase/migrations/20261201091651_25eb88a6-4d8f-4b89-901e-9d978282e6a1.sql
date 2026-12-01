CREATE OR REPLACE FUNCTION public.grooming_checkout_discount_pct(p_booking_id uuid)
RETURNS numeric LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_b public.bookings; v_pct numeric(5,2); v_day date;
BEGIN
 SELECT * INTO v_b FROM public.bookings WHERE id=p_booking_id;
 IF v_b.id IS NULL OR v_b.service_type::text NOT IN ('grooming_inhouse','grooming_mobile') THEN RETURN 0; END IF;
 SELECT COALESCE(checkout_groom_discount_pct,0) INTO v_pct FROM public.hotel_workflow_settings WHERE tenant_id=v_b.tenant_id LIMIT 1;
 IF COALESCE(v_pct,0)<=0 THEN RETURN 0; END IF;
 v_day:=COALESCE(v_b.start_date,(v_b.start_at AT TIME ZONE 'Africa/Johannesburg')::date);
 IF EXISTS (
 SELECT 1 FROM public.hotel_grooming_requests r JOIN public.bookings h ON h.id=r.hotel_booking_id
 WHERE r.grooming_booking_id=v_b.id AND r.tenant_id=v_b.tenant_id AND h.tenant_id=v_b.tenant_id
 AND COALESCE(r.status,'') NOT IN ('cancelled','declined') AND h.status::text NOT IN ('cancelled','no_show')
 AND v_day BETWEEN COALESCE(h.start_date,(h.start_at AT TIME ZONE 'Africa/Johannesburg')::date)
 AND COALESCE(h.end_date,(h.end_at AT TIME ZONE 'Africa/Johannesburg')::date)
 ) THEN RETURN v_pct; END IF;
 RETURN 0;
END;
$function$;
-- Preserve all existing billing and permission logic; only replace future line descriptions.
DO $migration$
DECLARE fn regprocedure; definition text;
BEGIN
 FOREACH fn IN ARRAY ARRAY['public.hotel_quote_sync_grooms(uuid)'::regprocedure,'public.grooming_details_auto_invoice()'::regprocedure]
 LOOP
  SELECT pg_get_functiondef(fn) INTO definition;
  definition:=replace(definition,'departure groom:','hotel stay groom:');
  definition:=replace(definition,'hotel checkout groom','hotel stay groom');
  EXECUTE definition;
 END LOOP;
END;
$migration$;