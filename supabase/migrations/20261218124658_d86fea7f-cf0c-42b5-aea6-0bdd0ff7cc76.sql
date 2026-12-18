CREATE OR REPLACE FUNCTION public.guard_hotel_resource_species() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $fn$
DECLARE target_species text;
BEGIN
IF NEW.type NOT IN ('hotel_area','cattery_area') THEN RETURN NEW; END IF;
target_species:=COALESCE(NEW.hotel_species,CASE WHEN NEW.type='cattery_area' THEN 'cat' ELSE 'dog' END);
IF NEW.type IS NOT DISTINCT FROM OLD.type AND target_species=COALESCE(OLD.hotel_species,CASE WHEN OLD.type='cattery_area' THEN 'cat' ELSE 'dog' END) THEN RETURN NEW; END IF;
PERFORM pg_advisory_xact_lock(hashtextextended(NEW.tenant_id::text||':hotel-rooms',0));
IF EXISTS(SELECT 1 FROM public.booking_pets bp JOIN public.bookings b ON b.id=bp.booking_id JOIN public.pets p ON p.id=bp.pet_id WHERE b.tenant_id=NEW.tenant_id AND b.service_type IN ('hotel_dog','hotel_cat') AND b.status NOT IN ('cancelled','no_show','completed','checked_out') AND COALESCE(bp.resource_id,b.resource_id)=NEW.id AND (b.end_at IS NULL OR b.end_at>now()) AND (p.species::text<>target_species OR NEW.type::text<>CASE WHEN p.species='cat' THEN 'cattery_area' ELSE 'hotel_area' END)) THEN RAISE EXCEPTION 'Move existing hotel guests to compatible rooms before changing this area''s species'; END IF;
RETURN NEW;
END $fn$;
REVOKE ALL ON FUNCTION public.guard_hotel_resource_species() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER guard_hotel_resource_species BEFORE UPDATE OF hotel_species,type ON public.resources FOR EACH ROW EXECUTE FUNCTION public.guard_hotel_resource_species();