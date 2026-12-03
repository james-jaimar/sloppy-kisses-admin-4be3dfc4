ALTER TABLE public.hotel_grooming_requests ADD COLUMN use_daycare_free_groom boolean NOT NULL DEFAULT true, ADD COLUMN daycare_free_groom_applied boolean NOT NULL DEFAULT false, ADD COLUMN daycare_free_groom_day date;

CREATE OR REPLACE FUNCTION public.hotel_daycare_free_groom_available(p_tenant uuid,p_pet uuid,p_day date,p_exclude_booking uuid DEFAULT NULL,p_exclude_request uuid DEFAULT NULL)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE allowance integer; used integer;
BEGIN
 SELECT max(dp.free_grooms_per_month) INTO allowance FROM public.daycare_enrolments e JOIN public.daycare_plans dp ON dp.id=e.daycare_plan_id AND dp.tenant_id=e.tenant_id WHERE e.tenant_id=p_tenant AND e.pet_id=p_pet AND e.active AND dp.active AND e.start_date<=p_day AND (e.end_date IS NULL OR e.end_date>=p_day) AND NOT(e.paused_from IS NOT NULL AND p_day BETWEEN e.paused_from AND coalesce(e.paused_to,p_day));
 IF coalesce(allowance,0)=0 THEN RETURN false; END IF;
 SELECT count(*) INTO used FROM (
 SELECT DISTINCT b.id FROM public.bookings b JOIN public.booking_pets bp ON bp.booking_id=b.id JOIN public.invoice_items i ON i.booking_id=b.id JOIN public.invoices inv ON inv.id=i.invoice_id WHERE b.tenant_id=p_tenant AND bp.pet_id=p_pet AND b.service_type='grooming_inhouse' AND b.status NOT IN ('cancelled','no_show') AND b.id IS DISTINCT FROM p_exclude_booking AND date_trunc('month',b.start_at AT TIME ZONE 'Africa/Johannesburg')=date_trunc('month',p_day::timestamp) AND i.description LIKE '%monthly daycare free groom%' AND i.discount_pct=100 AND inv.status<>'cancelled'
 AND NOT EXISTS(SELECT 1 FROM public.hotel_grooming_requests gr WHERE gr.grooming_booking_id=b.id AND gr.daycare_free_groom_applied)
 UNION ALL
 SELECT gr.id FROM public.hotel_grooming_requests gr JOIN public.bookings h ON h.id=gr.hotel_booking_id LEFT JOIN public.bookings gb ON gb.id=gr.grooming_booking_id WHERE gr.tenant_id=p_tenant AND gr.pet_id=p_pet AND gr.id IS DISTINCT FROM p_exclude_request AND (p_exclude_booking IS NULL OR gr.grooming_booking_id IS DISTINCT FROM p_exclude_booking) AND gr.daycare_free_groom_applied AND gr.status IN ('pending','scheduled') AND h.status NOT IN ('cancelled','no_show') AND (gb.id IS NULL OR gb.status NOT IN ('cancelled','no_show')) AND date_trunc('month',gr.daycare_free_groom_day::timestamp)=date_trunc('month',p_day::timestamp)
 ) claims;
 RETURN used<allowance;
END $$;
REVOKE ALL ON FUNCTION public.hotel_daycare_free_groom_available(uuid,uuid,date,uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.hotel_daycare_free_groom_available(uuid,uuid,date,uuid,uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.daycare_free_groom_available(p_tenant uuid,p_pet uuid,p_day date,p_exclude_booking uuid DEFAULT NULL) RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$ SELECT public.hotel_daycare_free_groom_available(p_tenant,p_pet,p_day,p_exclude_booking,NULL) $$;

CREATE OR REPLACE FUNCTION public.preview_hotel_daycare_free_groom(p_request_id uuid,p_day date DEFAULT NULL) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.hotel_grooming_requests;
BEGIN
 SELECT * INTO r FROM public.hotel_grooming_requests WHERE id=p_request_id;
 IF r.id IS NULL OR NOT public.user_has_tenant_access(r.tenant_id) THEN RAISE EXCEPTION 'Not authorised'; END IF;
 RETURN public.hotel_daycare_free_groom_available(r.tenant_id,r.pet_id,coalesce(p_day,r.daycare_free_groom_day,r.window_end),r.grooming_booking_id,r.id);
END $$;
REVOKE ALL ON FUNCTION public.preview_hotel_daycare_free_groom(uuid,date) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.preview_hotel_daycare_free_groom(uuid,date) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.preview_daycare_free_groom(p_tenant uuid,p_pet uuid,p_day date,p_exclude_booking uuid DEFAULT NULL) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.user_has_tenant_access(p_tenant) AND NOT EXISTS(SELECT 1 FROM public.pets p WHERE p.id=p_pet AND p.tenant_id=p_tenant AND p.customer_id=public.current_customer_id(p_tenant)) THEN RAISE EXCEPTION 'Not authorised'; END IF;
 RETURN public.daycare_free_groom_available(p_tenant,p_pet,p_day,p_exclude_booking);
END $$;

CREATE OR REPLACE FUNCTION public.hotel_groom_reserve_daycare_perk() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE h public.bookings; d date;
BEGIN
 SELECT * INTO h FROM public.bookings WHERE id=NEW.hotel_booking_id;
 IF h.id IS NULL OR h.tenant_id<>NEW.tenant_id THEN RAISE EXCEPTION 'Hotel booking not found'; END IF;
 IF NEW.pet_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.booking_pets bp WHERE bp.booking_id=h.id AND bp.pet_id=NEW.pet_id AND bp.tenant_id=NEW.tenant_id) THEN RAISE EXCEPTION 'Link this pet to the hotel stay first'; END IF;
 IF TG_OP='UPDATE' AND OLD.billed_invoice_id IS NOT NULL AND EXISTS(SELECT 1 FROM public.invoices i WHERE i.id=OLD.billed_invoice_id AND i.status<>'cancelled') THEN
  IF NEW.use_daycare_free_groom IS DISTINCT FROM OLD.use_daycare_free_groom OR (OLD.daycare_free_groom_applied AND date_trunc('month',NEW.daycare_free_groom_day::timestamp) IS DISTINCT FROM date_trunc('month',OLD.daycare_free_groom_day::timestamp)) THEN RAISE EXCEPTION 'This groom is already invoiced. Use Adjust & re-bill to change its free-groom allowance.'; END IF;
  NEW.daycare_free_groom_applied:=OLD.daycare_free_groom_applied; RETURN NEW;
 END IF;
 IF TG_OP='UPDATE' AND NEW.use_daycare_free_groom IS NOT DISTINCT FROM OLD.use_daycare_free_groom AND NEW.daycare_free_groom_day IS NOT DISTINCT FROM OLD.daycare_free_groom_day AND NEW.package_id IS NOT DISTINCT FROM OLD.package_id AND NEW.status IS NOT DISTINCT FROM OLD.status AND NEW.pet_id IS NOT DISTINCT FROM OLD.pet_id AND NEW.window_end IS NOT DISTINCT FROM OLD.window_end AND NEW.grooming_booking_id IS NOT DISTINCT FROM OLD.grooming_booking_id THEN
  NEW.daycare_free_groom_applied:=OLD.daycare_free_groom_applied; RETURN NEW;
 END IF;
 d:=coalesce(NEW.daycare_free_groom_day,NEW.window_end,h.end_date,(h.end_at AT TIME ZONE 'Africa/Johannesburg')::date);
 IF d IS NULL OR d<coalesce(h.start_date,(h.start_at AT TIME ZONE 'Africa/Johannesburg')::date) OR d>coalesce(h.end_date,(h.end_at AT TIME ZONE 'Africa/Johannesburg')::date) THEN RAISE EXCEPTION 'Choose a free-groom date inside the hotel stay'; END IF;
 NEW.daycare_free_groom_day:=d;
 IF NEW.pet_id IS NOT NULL THEN PERFORM pg_advisory_xact_lock(hashtextextended(NEW.tenant_id::text||NEW.pet_id::text||date_trunc('month',d)::text,0)); END IF;
 NEW.daycare_free_groom_applied:=NEW.use_daycare_free_groom AND NEW.package_id IS NOT NULL AND NEW.pet_id IS NOT NULL AND NEW.status IN ('pending','scheduled') AND h.status NOT IN ('cancelled','no_show') AND public.hotel_daycare_free_groom_available(NEW.tenant_id,NEW.pet_id,d,NEW.grooming_booking_id,NEW.id);
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.hotel_groom_reserve_daycare_perk() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER trg_hotel_groom_reserve_daycare_perk BEFORE INSERT OR UPDATE ON public.hotel_grooming_requests FOR EACH ROW EXECUTE FUNCTION public.hotel_groom_reserve_daycare_perk();
DROP TRIGGER trg_hotel_groom_requests_quote_sync ON public.hotel_grooming_requests;
CREATE TRIGGER trg_hotel_groom_requests_quote_sync AFTER INSERT OR DELETE OR UPDATE OF package_id,addon_ids,status,use_daycare_free_groom,daycare_free_groom_day ON public.hotel_grooming_requests FOR EACH ROW EXECUTE FUNCTION public.hotel_groom_requests_quote_sync();

DO $$ DECLARE d text; BEGIN
 d:=pg_get_functiondef('public.hotel_quote_sync_grooms(uuid)'::regprocedure);
 d:=replace(d,'gp.name||CASE WHEN v_pct>0','gp.name||CASE WHEN gr.daycare_free_groom_applied THEN '' · monthly daycare free groom'' WHEN v_pct>0');
 d:=replace(d,'ROUND(gp.price_zar*(1-v_pct/100),2)','CASE WHEN gr.daycare_free_groom_applied THEN 0 ELSE ROUND(gp.price_zar*(1-v_pct/100),2) END');
 EXECUTE d;
 d:=pg_get_functiondef('public.schedule_hotel_groom(uuid,timestamptz,timestamptz,uuid,uuid,text)'::regprocedure);
 d:=replace(d,'  v_num := public.next_booking_number(v_r.tenant_id);',E'  IF v_r.daycare_free_groom_applied AND date_trunc(''month'',(p_start_at AT TIME ZONE ''Africa/Johannesburg'')) IS DISTINCT FROM date_trunc(''month'',v_r.daycare_free_groom_day::timestamp) THEN RAISE EXCEPTION ''The free groom is reserved in another month. Change its date on the hotel request before scheduling.''; END IF;\n  UPDATE public.hotel_grooming_requests SET daycare_free_groom_day=(p_start_at AT TIME ZONE ''Africa/Johannesburg'')::date WHERE id=p_request_id;\n  SELECT * INTO v_r FROM public.hotel_grooming_requests WHERE id=p_request_id;\n  v_num := public.next_booking_number(v_r.tenant_id);');
 d:=replace(d,'duration_minutes, grooming_notes)','duration_minutes, loyalty_free_groom, grooming_notes)');
 d:=replace(d,'''inhouse'', p_package_id, v_minutes,','''inhouse'', p_package_id, v_minutes, v_r.daycare_free_groom_applied,');
 EXECUTE d;
 d:=pg_get_functiondef('public.apply_grooming_price_list_rules()'::regprocedure);
 d:=replace(d,'if public.daycare_free_groom_available(b.tenant_id,pet,day,b.id) then','if NOT EXISTS(SELECT 1 FROM public.hotel_grooming_requests gr WHERE gr.grooming_booking_id=b.id) AND public.daycare_free_groom_available(b.tenant_id,pet,day,b.id) then');
 EXECUTE d;
END $$;