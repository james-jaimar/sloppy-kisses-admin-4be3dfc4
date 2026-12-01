DO $patch$
DECLARE d text; first_pos integer; last_pos integer; old text;
BEGIN
 d:=pg_get_functiondef('hotel_private.hotel_review_action(uuid,text,jsonb)'::regprocedure);
 old:=E'   INSERT INTO public.estimate_items(tenant_id,estimate_id,booking_id,description,quantity,unit_price,line_total)\n   SELECT b.tenant_id,e,b.id,\n     COALESCE(gr.pet_name,''Pet'')||'' — departure groom: ''';
 first_pos:=strpos(d,old);
 IF first_pos=0 THEN RAISE EXCEPTION 'Hotel grooming quote block changed; refusing unsafe replacement'; END IF;
 last_pos:=strpos(substring(d from first_pos), '   SELECT COALESCE(SUM(line_total),0) INTO total FROM public.estimate_items WHERE estimate_id=e;');
 IF last_pos=0 THEN RAISE EXCEPTION 'Hotel grooming quote end not found'; END IF;
 d:=substring(d from 1 for first_pos-1)||E'   PERFORM public.hotel_quote_sync_grooms(e);\n'||substring(d from first_pos+last_pos-1);
 EXECUTE d;
END $patch$;