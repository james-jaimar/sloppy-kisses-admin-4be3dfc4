CREATE TABLE public.grooming_day_numbers (
 tenant_id uuid NOT NULL REFERENCES public.tenants(id),
 service_day date NOT NULL,
 family_key text NOT NULL,
 waiting_number integer NOT NULL CHECK(waiting_number > 0),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(tenant_id, service_day, family_key),
 UNIQUE(tenant_id, service_day, waiting_number)
);
GRANT SELECT ON public.grooming_day_numbers TO authenticated;
GRANT ALL ON public.grooming_day_numbers TO service_role;
ALTER TABLE public.grooming_day_numbers ENABLE ROW LEVEL SECURITY;
CREATE POLICY grooming_numbers_staff_read ON public.grooming_day_numbers FOR SELECT TO authenticated USING (
 public.user_has_tenant_access(tenant_id) AND (public.user_has_permission(tenant_id,'grooming.view') OR public.user_has_permission(tenant_id,'bookings.view') OR public.user_has_permission(tenant_id,'work.grooming'))
);

CREATE FUNCTION public.allocate_grooming_day_numbers(p_tenant uuid, p_day date) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_max integer;
BEGIN
 IF p_tenant IS NULL OR p_day IS NULL THEN RAISE EXCEPTION 'Tenant and day required'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('grooming-numbers:' || p_tenant::text || ':' || p_day::text,0));
 SELECT coalesce(max(waiting_number),0) INTO v_max FROM public.grooming_day_numbers WHERE tenant_id=p_tenant AND service_day=p_day;
 INSERT INTO public.grooming_day_numbers(tenant_id,service_day,family_key,waiting_number)
 SELECT p_tenant,p_day,f.family_key,v_max + row_number() OVER(ORDER BY f.first_at,f.first_station COLLATE "C",f.family_key)::integer
 FROM (
   SELECT DISTINCT ON (coalesce('customer:' || b.customer_id::text,'booking:' || b.id::text))
     coalesce('customer:' || b.customer_id::text,'booking:' || b.id::text) AS family_key,
     b.start_at AS first_at, coalesce(r.name,'Unassigned') AS first_station
   FROM public.bookings b LEFT JOIN public.resources r ON r.id=b.resource_id
   WHERE b.tenant_id=p_tenant AND b.service_type='grooming_inhouse'
     AND b.status NOT IN ('cancelled','no_show')
     AND b.start_at >= (p_day::timestamp AT TIME ZONE 'Africa/Johannesburg')
     AND b.start_at < ((p_day+1)::timestamp AT TIME ZONE 'Africa/Johannesburg')
   ORDER BY coalesce('customer:' || b.customer_id::text,'booking:' || b.id::text), b.start_at, coalesce(r.name,'Unassigned'), b.id
 ) f
 WHERE NOT EXISTS(SELECT 1 FROM public.grooming_day_numbers n WHERE n.tenant_id=p_tenant AND n.service_day=p_day AND n.family_key=f.family_key);
END; $$;
REVOKE ALL ON FUNCTION public.allocate_grooming_day_numbers(uuid,date) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.allocate_grooming_day_numbers(uuid,date) TO service_role;

CREATE FUNCTION public.grooming_numbers_for_day(p_tenant uuid,p_day date)
RETURNS TABLE(booking_id uuid, waiting_number integer)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.user_has_tenant_access(p_tenant) OR NOT (
 public.user_has_permission(p_tenant,'grooming.view') OR public.user_has_permission(p_tenant,'bookings.view') OR public.user_has_permission(p_tenant,'work.grooming')) THEN
 RAISE EXCEPTION 'Grooming access required'; END IF;
 PERFORM public.allocate_grooming_day_numbers(p_tenant,p_day);
 RETURN QUERY SELECT b.id,n.waiting_number FROM public.bookings b
 JOIN public.grooming_day_numbers n ON n.tenant_id=b.tenant_id AND n.service_day=p_day
 AND n.family_key=coalesce('customer:' || b.customer_id::text,'booking:' || b.id::text)
 WHERE b.tenant_id=p_tenant AND b.service_type='grooming_inhouse' AND b.status NOT IN ('cancelled','no_show')
 AND b.start_at >= (p_day::timestamp AT TIME ZONE 'Africa/Johannesburg')
 AND b.start_at < ((p_day+1)::timestamp AT TIME ZONE 'Africa/Johannesburg');
END; $$;
REVOKE ALL ON FUNCTION public.grooming_numbers_for_day(uuid,date) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.grooming_numbers_for_day(uuid,date) TO authenticated,service_role;

CREATE FUNCTION public.keep_grooming_waiting_numbers() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_day date;
BEGIN
 IF NEW.service_type='grooming_inhouse' AND NEW.start_at IS NOT NULL THEN
 v_day := (NEW.start_at AT TIME ZONE 'Africa/Johannesburg')::date;
 IF EXISTS(SELECT 1 FROM public.grooming_day_numbers WHERE tenant_id=NEW.tenant_id AND service_day=v_day) THEN
 PERFORM public.allocate_grooming_day_numbers(NEW.tenant_id,v_day);
 END IF;
 END IF;
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.keep_grooming_waiting_numbers() FROM public,anon,authenticated;
CREATE TRIGGER keep_grooming_waiting_numbers AFTER INSERT OR UPDATE OF start_at,customer_id,status,service_type ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.keep_grooming_waiting_numbers();