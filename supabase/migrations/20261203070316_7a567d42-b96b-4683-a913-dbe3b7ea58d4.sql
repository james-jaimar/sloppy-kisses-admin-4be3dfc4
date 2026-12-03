ALTER FUNCTION public.preview_hotel_daycare_free_groom(uuid,date) SET SCHEMA hotel_private;
ALTER FUNCTION public.preview_daycare_free_groom(uuid,uuid,date,uuid) SET SCHEMA hotel_private;
CREATE FUNCTION public.preview_hotel_daycare_free_groom(p_request_id uuid,p_day date DEFAULT NULL) RETURNS boolean LANGUAGE sql SECURITY INVOKER SET search_path=public AS $$ SELECT hotel_private.preview_hotel_daycare_free_groom(p_request_id,p_day) $$;
CREATE FUNCTION public.preview_daycare_free_groom(p_tenant uuid,p_pet uuid,p_day date,p_exclude_booking uuid DEFAULT NULL) RETURNS boolean LANGUAGE sql SECURITY INVOKER SET search_path=public AS $$ SELECT hotel_private.preview_daycare_free_groom(p_tenant,p_pet,p_day,p_exclude_booking) $$;
REVOKE ALL ON FUNCTION public.preview_hotel_daycare_free_groom(uuid,date),public.preview_daycare_free_groom(uuid,uuid,date,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.preview_hotel_daycare_free_groom(uuid,date),public.preview_daycare_free_groom(uuid,uuid,date,uuid) TO authenticated,service_role;
GRANT USAGE ON SCHEMA hotel_private TO authenticated,service_role;