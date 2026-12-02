DROP TRIGGER hotel_invalidate_details ON public.hotel_booking_details;
ALTER TABLE public.hotel_booking_details
 ADD COLUMN discount_mode text NOT NULL DEFAULT 'percentage' CHECK (discount_mode IN ('percentage','amount')),
 ADD COLUMN discount_amount_zar numeric(12,2) NOT NULL DEFAULT 0 CHECK (discount_amount_zar >= 0),
 ALTER COLUMN discount_pct TYPE numeric;

CREATE OR REPLACE FUNCTION hotel_private.hotel_priced_stay_lines(p_booking_id uuid)
RETURNS TABLE(description text,quantity numeric,unit_price numeric,line_total numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE h public.hotel_booking_details; b public.bookings; ws public.hotel_workflow_settings;
 gross numeric; automatic numeric; manual numeric; automatic_pct numeric;
BEGIN
 SELECT * INTO b FROM public.bookings WHERE id=p_booking_id;
 SELECT * INTO h FROM public.hotel_booking_details WHERE booking_id=b.id;
 SELECT * INTO ws FROM public.hotel_workflow_settings WHERE tenant_id=b.tenant_id;
 SELECT COALESCE(sum(l.line_total),0) INTO gross FROM public.hotel_booking_stay_lines(b.id) l;
 automatic_pct:=CASE WHEN ws.long_stay_min_nights IS NOT NULL AND COALESCE(b.end_date,b.end_at::date)-COALESCE(b.start_date,b.start_at::date)>=ws.long_stay_min_nights THEN LEAST(100,GREATEST(0,COALESCE(ws.long_stay_discount_pct,0))) ELSE 0 END;
 automatic:=LEAST(gross,round(gross*automatic_pct/100,2));
 manual:=LEAST(GREATEST(0,gross-automatic),CASE WHEN h.discount_mode='amount' THEN h.discount_amount_zar ELSE round(gross*LEAST(100,GREATEST(0,COALESCE(h.discount_pct,0)))/100,2) END);
 RETURN QUERY SELECT l.description,l.quantity,l.unit_price,l.line_total FROM public.hotel_booking_stay_lines(b.id) l;
 IF automatic>0 THEN RETURN QUERY SELECT 'Long-stay discount ('||automatic_pct||'%)',1::numeric,-automatic,-automatic; END IF;
 IF manual>0 THEN RETURN QUERY SELECT 'Stay discount'||CASE WHEN h.discount_mode='percentage' THEN ' ('||round(h.discount_pct,6)||'%)' ELSE '' END||CASE WHEN NULLIF(trim(h.discount_reason),'') IS NOT NULL THEN ' — '||trim(h.discount_reason) ELSE '' END,1::numeric,-manual,-manual; END IF;
END $$;
REVOKE ALL ON FUNCTION hotel_private.hotel_priced_stay_lines(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION hotel_private.hotel_priced_stay_lines(uuid) TO service_role;

-- Patch only the accommodation pricing branch; retain quote reuse, acceptance,
-- imports, permissions, grooming synchronization and confirmation unchanged.
DO $$
DECLARE def text; before text; factor text;
BEGIN
 SELECT pg_get_functiondef('hotel_private.hotel_review_action(uuid,text,jsonb)'::regprocedure) INTO before;
 def:=replace(before,'FOR line IN SELECT * FROM public.hotel_booking_stay_lines(b.id) LOOP','FOR line IN SELECT * FROM hotel_private.hotel_priced_stay_lines(b.id) LOOP');
 factor:='ROUND(line.unit_price*(1-LEAST(100,COALESCE(h.discount_pct,0)+CASE WHEN ws.long_stay_min_nights IS NOT NULL AND en-st>=ws.long_stay_min_nights THEN COALESCE(ws.long_stay_discount_pct,0) ELSE 0 END)/100),2)';
 IF position(factor IN def)=0 OR def=before THEN RAISE EXCEPTION 'Hotel review pricing branch differs from expected source'; END IF;
 def:=replace(def,factor,'line.unit_price');
 factor:=replace(factor,'line.unit_price','line.line_total');
 IF position(factor IN def)=0 THEN RAISE EXCEPTION 'Hotel quote total branch differs from expected source'; END IF;
 def:=replace(def,factor,'line.line_total');
 EXECUTE def;

 SELECT pg_get_functiondef('public.hotel_details_auto_invoice()'::regprocedure) INTO before;
 def:=replace(before,'public.hotel_stay_lines_pets(NEW.tenant_id, v_species, v_start, v_end, v_pets)','hotel_private.hotel_priced_stay_lines(v_booking.id)');
 IF def=before THEN RAISE EXCEPTION 'Hotel draft invoice pricing differs from expected source'; END IF;
 EXECUTE def;
END $$;

CREATE TRIGGER hotel_invalidate_details AFTER UPDATE OF accommodation_type,discount_pct,discount_mode,discount_amount_zar,discount_reason ON public.hotel_booking_details
FOR EACH ROW WHEN (OLD.accommodation_type IS DISTINCT FROM NEW.accommodation_type OR OLD.discount_pct IS DISTINCT FROM NEW.discount_pct OR OLD.discount_mode IS DISTINCT FROM NEW.discount_mode OR OLD.discount_amount_zar IS DISTINCT FROM NEW.discount_amount_zar OR OLD.discount_reason IS DISTINCT FROM NEW.discount_reason)
EXECUTE FUNCTION public.hotel_invalidate_approval();
DROP TRIGGER trg_hotel_details_auto_invoice ON public.hotel_booking_details;
CREATE TRIGGER trg_hotel_details_auto_invoice AFTER INSERT OR UPDATE OF accommodation_type,separate_rooms,discount_pct,discount_mode,discount_amount_zar,discount_reason ON public.hotel_booking_details
FOR EACH ROW EXECUTE FUNCTION public.hotel_details_auto_invoice();

-- Fixed credits use an equivalent discount over the original pet allocation,
-- not a stale percentage field. Existing issued invoice lines stay untouched.
DO $$
DECLARE def text; before text;
BEGIN
 SELECT pg_get_functiondef('hotel_private.draft_hotel_pet_removal_credit(uuid,jsonb)'::regprocedure) INTO before;
 def:=replace(before,'SELECT COALESCE(discount_pct, 0) INTO v_disc FROM public.hotel_booking_details WHERE booking_id = b.id;',
 $replacement$SELECT CASE WHEN h.discount_mode='amount' THEN CASE WHEN original.gross>0 THEN LEAST(100,h.discount_amount_zar/original.gross*100) ELSE 0 END ELSE COALESCE(h.discount_pct,0) END INTO v_disc
 FROM public.hotel_booking_details h
 CROSS JOIN LATERAL (SELECT COALESCE(sum(l.line_total),0) gross FROM public.hotel_stay_lines_pets(b.tenant_id,v_species,b.start_at::date,b.end_at::date,p_old_pets) l) original
 WHERE h.booking_id=b.id;$replacement$);
 IF def=before THEN RAISE EXCEPTION 'Hotel pet credit branch differs from expected source'; END IF;
 EXECUTE def;
END $$;