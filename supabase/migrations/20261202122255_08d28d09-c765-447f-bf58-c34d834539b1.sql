DO $migration$
DECLARE d text; needle text;
BEGIN
 SELECT pg_get_functiondef('public.accept_estimate(uuid)'::regprocedure) INTO d;
 needle:='start_at, end_at, start_date, end_date, source, notes)';
 IF position(needle IN d)=0 THEN RAISE EXCEPTION 'Expected retired booking notes reference not found'; END IF;
 d:=replace(d,needle,'start_at, end_at, start_date, end_date, source, notes_internal)');
 EXECUTE d;
END $migration$;