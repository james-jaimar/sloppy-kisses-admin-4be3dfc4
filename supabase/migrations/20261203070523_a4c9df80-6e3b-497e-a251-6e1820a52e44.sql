DO $$ DECLARE d text; BEGIN
 d:=pg_get_functiondef('public.hotel_groom_reserve_daycare_perk()'::regprocedure);
 d:=replace(d,'AND NEW.use_daycare_free_groom IS NOT DISTINCT FROM OLD.use_daycare_free_groom AND NEW.daycare_free_groom_day','AND NEW.daycare_free_groom_applied IS NOT DISTINCT FROM OLD.daycare_free_groom_applied AND NEW.use_daycare_free_groom IS NOT DISTINCT FROM OLD.use_daycare_free_groom AND NEW.daycare_free_groom_day');
 d:=replace(d,' d:=coalesce(NEW.daycare_free_groom_day',E' IF TG_OP=''UPDATE'' AND NEW.window_end IS DISTINCT FROM OLD.window_end AND NEW.daycare_free_groom_day=OLD.window_end THEN NEW.daycare_free_groom_day:=NEW.window_end; END IF;\n d:=coalesce(NEW.daycare_free_groom_day');
 EXECUTE d;
END $$;
CREATE OR REPLACE FUNCTION public.hotel_groom_perk_follow_slot() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NEW.start_at IS DISTINCT FROM OLD.start_at THEN
  UPDATE public.hotel_grooming_requests SET daycare_free_groom_day=(NEW.start_at AT TIME ZONE 'Africa/Johannesburg')::date WHERE grooming_booking_id=NEW.id;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.hotel_groom_perk_follow_slot() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER trg_hotel_groom_perk_follow_slot AFTER UPDATE OF start_at ON public.bookings FOR EACH ROW WHEN (NEW.service_type='grooming_inhouse') EXECUTE FUNCTION public.hotel_groom_perk_follow_slot();