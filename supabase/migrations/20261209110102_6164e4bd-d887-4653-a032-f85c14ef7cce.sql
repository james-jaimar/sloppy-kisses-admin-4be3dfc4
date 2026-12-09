CREATE SCHEMA IF NOT EXISTS private;
ALTER FUNCTION public.grooming_numbers_for_day(uuid,date) SET SCHEMA private;
GRANT USAGE ON SCHEMA private TO authenticated,service_role;
CREATE FUNCTION public.grooming_numbers_for_day(p_tenant uuid,p_day date)
RETURNS TABLE(booking_id uuid,waiting_number integer)
LANGUAGE sql SECURITY INVOKER SET search_path=public AS $$ SELECT * FROM private.grooming_numbers_for_day(p_tenant,p_day); $$;
REVOKE ALL ON FUNCTION public.grooming_numbers_for_day(uuid,date) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.grooming_numbers_for_day(uuid,date) TO authenticated,service_role;