ALTER TABLE public.hotel_rate_cards DROP CONSTRAINT hotel_rate_cards_species_check;
ALTER TABLE public.hotel_rate_cards ADD CONSTRAINT hotel_rate_cards_species_check CHECK (species IN ('dog','cat','other'));
ALTER TABLE public.resources ADD COLUMN hotel_species text;
ALTER TABLE public.resources ADD CONSTRAINT resources_hotel_species_check CHECK (hotel_species IS NULL OR hotel_species IN ('dog','cat','other'));
DO $patch$
DECLARE d text; old text;
BEGIN
SELECT pg_get_functiondef('public.hotel_allocate_pet_room()'::regprocedure) INTO d;
old:=d;
d:=replace(d,'IF pet.species NOT IN (''dog'',''cat'') THEN RAISE EXCEPTION ''Hotel rooms support dogs and cats only''; END IF;','IF pet.species NOT IN (''dog'',''cat'',''other'') THEN RAISE EXCEPTION ''Choose a supported hotel pet species''; END IF;');
d:=replace(d,'active AND type::text=wanted','active AND type::text=wanted AND COALESCE(hotel_species,CASE WHEN type=''cattery_area'' THEN ''cat'' ELSE ''dog'' END)=pet.species::text');
d:=replace(d,'CASE WHEN pet.species=''cat'' THEN ''Cat Hotel'' ELSE ''Dog Hotel'' END','CASE WHEN pet.species=''cat'' THEN ''Cat Hotel'' WHEN pet.species=''other'' THEN ''Bird Hotel'' ELSE ''Dog Hotel'' END');
IF d=old OR position('Hotel rooms support dogs and cats only' in d)>0 THEN RAISE EXCEPTION 'Room allocation patch did not match'; END IF;
EXECUTE d;
SELECT pg_get_functiondef('public.hotel_house_availability(uuid,date,date,text)'::regprocedure) INTO d;
old:=d;
d:=replace(d,'r.active AND r.type::text=CASE WHEN p_species=''cat'' THEN ''cattery_area'' ELSE ''hotel_area'' END','r.active AND r.type::text=CASE WHEN p_species=''cat'' THEN ''cattery_area'' ELSE ''hotel_area'' END AND COALESCE(r.hotel_species,CASE WHEN r.type=''cattery_area'' THEN ''cat'' ELSE ''dog'' END)=p_species');
d:=replace(d,'p_species IN (''dog'',''cat'')','p_species IN (''dog'',''cat'',''other'')');
d:=replace(d,'st.service_type::text=CASE WHEN p_species=''cat'' THEN ''hotel_cat'' ELSE ''hotel_dog'' END AND NOT EXISTS','p_species IN (''dog'',''cat'') AND st.service_type::text=CASE WHEN p_species=''cat'' THEN ''hotel_cat'' ELSE ''hotel_dog'' END AND NOT EXISTS');
IF d=old OR position('r.hotel_species' in d)=0 THEN RAISE EXCEPTION 'House availability patch did not match'; END IF;
EXECUTE d;
END $patch$;