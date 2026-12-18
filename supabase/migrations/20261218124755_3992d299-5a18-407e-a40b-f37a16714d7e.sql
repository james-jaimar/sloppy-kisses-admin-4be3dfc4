ALTER FUNCTION public.guard_hotel_resource_species() SECURITY DEFINER;
DO $test$
DECLARE rejected boolean:=false;
BEGIN
BEGIN
UPDATE public.resources SET hotel_species='other' WHERE id='06286823-b97f-47ee-963e-05bffac1cee0' AND tenant_id='75cc6a9e-9d17-4268-92ee-8b595c842dee';
RAISE EXCEPTION USING ERRCODE='ZX001', MESSAGE='Room guard did not reject occupied dog room';
EXCEPTION WHEN raise_exception THEN
IF SQLERRM NOT LIKE 'Move existing hotel guests%' THEN RAISE; END IF;
rejected:=true;
END;
IF NOT rejected THEN RAISE EXCEPTION 'Room species guard test failed'; END IF;
END $test$;