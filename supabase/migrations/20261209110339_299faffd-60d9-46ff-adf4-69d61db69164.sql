-- Rollback-only: all appointments, allocations and side effects are discarded.
DO $$
DECLARE
 t uuid; actor uuid; c1 uuid; c2 uuid; c3 uuid;
 b1 uuid:=gen_random_uuid(); b2 uuid:=gen_random_uuid(); b3 uuid:=gen_random_uuid(); b4 uuid:=gen_random_uuid();
 d date:='2099-06-01'; n integer; denied boolean:=false;
BEGIN
 BEGIN
  SELECT tu.tenant_id,p.auth_user_id INTO t,actor
  FROM public.tenant_users tu JOIN public.profiles p ON p.id=tu.profile_id
  JOIN public.user_roles ur ON ur.tenant_user_id=tu.id
  JOIN public.role_permissions rp ON rp.role_id=ur.role_id
  JOIN public.permissions perm ON perm.id=rp.permission_id
  WHERE tu.status='active' AND perm.code='grooming.view' AND p.auth_user_id IS NOT NULL LIMIT 1;
  SELECT id INTO c1 FROM public.customers WHERE tenant_id=t ORDER BY id LIMIT 1;
  SELECT id INTO c2 FROM public.customers WHERE tenant_id=t AND id<>c1 ORDER BY id LIMIT 1;
  SELECT id INTO c3 FROM public.customers WHERE tenant_id=t AND id NOT IN(c1,c2) ORDER BY id LIMIT 1;
  IF actor IS NULL OR c3 IS NULL THEN RAISE EXCEPTION 'Staff and three customers required'; END IF;
  PERFORM set_config('request.jwt.claim.sub',actor::text,true);
  INSERT INTO public.bookings(id,tenant_id,customer_id,booking_number,service_type,status,start_at,end_at,closure_override,suppress_initial_emails)
  VALUES
   (b1,t,c1,'TEST-'||b1,'grooming_inhouse','draft',(d::timestamp AT TIME ZONE 'Africa/Johannesburg')+ interval '8 hours',(d::timestamp AT TIME ZONE 'Africa/Johannesburg')+ interval '9 hours',true,true),
   (b2,t,c2,'TEST-'||b2,'grooming_inhouse','draft',(d::timestamp AT TIME ZONE 'Africa/Johannesburg')+ interval '9 hours',(d::timestamp AT TIME ZONE 'Africa/Johannesburg')+ interval '10 hours',true,true),
   (b3,t,c1,'TEST-'||b3,'grooming_inhouse','draft',(d::timestamp AT TIME ZONE 'Africa/Johannesburg')+ interval '10 hours',(d::timestamp AT TIME ZONE 'Africa/Johannesburg')+ interval '11 hours',true,true);
  SELECT waiting_number INTO n FROM public.grooming_numbers_for_day(t,d) WHERE booking_id=b1;
  IF n IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'First family must have number 1'; END IF;
  SELECT waiting_number INTO n FROM public.grooming_numbers_for_day(t,d) WHERE booking_id=b3;
  IF n IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'Same customer must have ONE number across appointments'; END IF;
  UPDATE public.bookings SET start_at=(d::timestamp AT TIME ZONE 'Africa/Johannesburg')+ interval '16 hours',end_at=(d::timestamp AT TIME ZONE 'Africa/Johannesburg')+ interval '17 hours',resource_id=NULL WHERE id=b1;
  SELECT waiting_number INTO n FROM public.grooming_numbers_for_day(t,d) WHERE booking_id=b1;
  IF n IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'Moving an appointment changed its number'; END IF;
  INSERT INTO public.bookings(id,tenant_id,customer_id,booking_number,service_type,status,start_at,end_at,closure_override,suppress_initial_emails)
  VALUES(b4,t,c3,'TEST-'||b4,'grooming_inhouse','draft',(d::timestamp AT TIME ZONE 'Africa/Johannesburg')+ interval '7 hours',(d::timestamp AT TIME ZONE 'Africa/Johannesburg')+ interval '8 hours',true,true);
  SELECT waiting_number INTO n FROM public.grooming_numbers_for_day(t,d) WHERE booking_id=b4;
  IF n IS DISTINCT FROM 3 THEN RAISE EXCEPTION 'Earlier new appointment must append number 3'; END IF;
  SELECT waiting_number INTO n FROM public.grooming_numbers_for_day(t,d) WHERE booking_id=b2;
  IF n IS DISTINCT FROM 2 THEN RAISE EXCEPTION 'Adding a family changed an existing number'; END IF;
  UPDATE public.bookings SET status='cancelled',cancellation_fee_waived=true WHERE id=b2;
  SELECT waiting_number INTO n FROM public.grooming_day_numbers WHERE tenant_id=t AND service_day=d AND family_key='customer:'||c2;
  IF n IS DISTINCT FROM 2 THEN RAISE EXCEPTION 'Cancelled number must remain reserved'; END IF;
  UPDATE public.bookings SET start_at=((d+1)::timestamp AT TIME ZONE 'Africa/Johannesburg')+ interval '8 hours',end_at=((d+1)::timestamp AT TIME ZONE 'Africa/Johannesburg')+ interval '9 hours' WHERE id=b1;
  SELECT waiting_number INTO n FROM public.grooming_numbers_for_day(t,d+1) WHERE booking_id=b1;
  IF n IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'New day must have independent numbering'; END IF;
  SELECT waiting_number INTO n FROM public.grooming_numbers_for_day(t,d) WHERE booking_id=b3;
  IF n IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'Moving one dog to another date changed remaining family number'; END IF;
  PERFORM set_config('request.jwt.claim.sub','',true);
  BEGIN PERFORM public.grooming_numbers_for_day(t,d); EXCEPTION WHEN OTHERS THEN denied:=true; END;
  IF NOT denied THEN RAISE EXCEPTION 'Unauthenticated number allocation must be rejected'; END IF;
  RAISE EXCEPTION SQLSTATE 'ZX001' USING MESSAGE='rollback successful numbering regression';
 EXCEPTION WHEN SQLSTATE 'ZX001' THEN NULL;
 END;
END; $$;