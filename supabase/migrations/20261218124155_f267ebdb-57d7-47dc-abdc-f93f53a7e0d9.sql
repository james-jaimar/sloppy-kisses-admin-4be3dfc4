DO $test$
DECLARE total numeric; cap integer; rejected boolean:=false;
BEGIN
SELECT sum(line_total) INTO total FROM public.hotel_stay_lines_pets('75cc6a9e-9d17-4268-92ee-8b595c842dee','other','2026-12-18','2026-12-21','[{"name":"Bird check","species":"other","accommodation_type":"bird_hotel"}]');
IF total IS DISTINCT FROM 360::numeric THEN RAISE EXCEPTION 'Expected R360, got %',total; END IF;
SELECT sum(line_total) INTO total FROM public.hotel_stay_lines_pets('75cc6a9e-9d17-4268-92ee-8b595c842dee','other','2026-12-18','2026-12-21','[{"name":"Bird check","species":"other","accommodation_type":"bird_hotel"},{"name":"Second bird","species":"other","accommodation_type":"bird_hotel"}]');
IF total IS DISTINCT FROM 720::numeric THEN RAISE EXCEPTION 'Expected R720, got %',total; END IF;
SELECT capacity INTO cap FROM public.hotel_house_availability('75cc6a9e-9d17-4268-92ee-8b595c842dee','2026-12-18','2026-12-19','other') LIMIT 1;
IF cap IS DISTINCT FROM 5 THEN RAISE EXCEPTION 'Expected five bird spaces, got %',cap; END IF;
BEGIN
PERFORM * FROM public.hotel_stay_lines_pets('75cc6a9e-9d17-4268-92ee-8b595c842dee','other','2026-12-18','2026-12-21','[{"name":"Bird check","species":"other","accommodation_type":"hotel"}]');
EXCEPTION WHEN raise_exception THEN rejected:=true;
END;
IF NOT rejected THEN RAISE EXCEPTION 'Bird accepted dog rate'; END IF;
END $test$;