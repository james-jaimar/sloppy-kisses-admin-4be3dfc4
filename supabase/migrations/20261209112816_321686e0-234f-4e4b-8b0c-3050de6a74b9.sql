DO $$
DECLARE
 v_bookings jsonb;
 v_invoice jsonb;
 v_lines jsonb;
 v_today jsonb;
 v_removed integer;
BEGIN
 PERFORM 1 FROM public.bookings WHERE id IN ('843c3694-c39a-4ce9-bdbc-9e4688b3055a','1ec63549-7b5e-4403-bdee-aaa9a46bf430') ORDER BY id FOR UPDATE;
 IF NOT EXISTS(SELECT 1 FROM public.bookings WHERE id='843c3694-c39a-4ce9-bdbc-9e4688b3055a' AND tenant_id='75cc6a9e-9d17-4268-92ee-8b595c842dee' AND customer_id='e4bb037a-1a56-48b2-826f-acc66631dd65' AND booking_number='BK00458' AND start_at='2026-12-15 08:00:00+02' AND end_at='2026-12-15 08:30:00+02') OR NOT EXISTS(SELECT 1 FROM public.bookings WHERE id='1ec63549-7b5e-4403-bdee-aaa9a46bf430' AND tenant_id='75cc6a9e-9d17-4268-92ee-8b595c842dee' AND customer_id='e4bb037a-1a56-48b2-826f-acc66631dd65' AND booking_number='BK00459' AND start_at='2026-12-15 08:30:00+02' AND end_at='2026-12-15 09:00:00+02') THEN RAISE EXCEPTION 'Bookings changed since review; correction aborted'; END IF;
 SELECT jsonb_agg(to_jsonb(b) ORDER BY b.id) INTO v_bookings FROM public.bookings b WHERE id IN ('843c3694-c39a-4ce9-bdbc-9e4688b3055a','1ec63549-7b5e-4403-bdee-aaa9a46bf430');
 SELECT to_jsonb(i) INTO v_invoice FROM public.invoices i WHERE id='e8f970f0-596d-4ddc-b0db-99895ac32b50';
 SELECT jsonb_agg(to_jsonb(i) ORDER BY i.id) INTO v_lines FROM public.invoice_items i WHERE invoice_id='e8f970f0-596d-4ddc-b0db-99895ac32b50';
 SELECT jsonb_agg(to_jsonb(b) ORDER BY b.id) INTO v_today FROM public.bookings b WHERE tenant_id='75cc6a9e-9d17-4268-92ee-8b595c842dee' AND start_at>='2026-12-09 00:00+02' AND start_at<'2026-12-10 00:00+02';
 DELETE FROM public.booking_pets WHERE id='251d00b9-5678-4959-a9c7-b69848b48a4e' AND tenant_id='75cc6a9e-9d17-4268-92ee-8b595c842dee' AND booking_id='1ec63549-7b5e-4403-bdee-aaa9a46bf430' AND pet_id='cd77c32c-b8c2-4bbf-9b54-b2c733e09f6a';
 GET DIAGNOSTICS v_removed=ROW_COUNT;
 IF v_removed<>1 THEN RAISE EXCEPTION 'Expected exactly one duplicate pet link'; END IF;
 IF (SELECT count(*) FROM public.booking_pets WHERE booking_id='843c3694-c39a-4ce9-bdbc-9e4688b3055a')<>1 OR NOT EXISTS(SELECT 1 FROM public.booking_pets WHERE booking_id='843c3694-c39a-4ce9-bdbc-9e4688b3055a' AND pet_id='cd77c32c-b8c2-4bbf-9b54-b2c733e09f6a') THEN RAISE EXCEPTION 'Skye booking must contain Skye only'; END IF;
 IF (SELECT count(*) FROM public.booking_pets WHERE booking_id='1ec63549-7b5e-4403-bdee-aaa9a46bf430')<>1 OR NOT EXISTS(SELECT 1 FROM public.booking_pets WHERE booking_id='1ec63549-7b5e-4403-bdee-aaa9a46bf430' AND pet_id='c154c528-8770-47b4-844e-cc4bb1818615') THEN RAISE EXCEPTION 'Jonty booking must contain Jonty only'; END IF;
 IF v_bookings IS DISTINCT FROM (SELECT jsonb_agg(to_jsonb(b) ORDER BY b.id) FROM public.bookings b WHERE id IN ('843c3694-c39a-4ce9-bdbc-9e4688b3055a','1ec63549-7b5e-4403-bdee-aaa9a46bf430')) OR v_invoice IS DISTINCT FROM (SELECT to_jsonb(i) FROM public.invoices i WHERE id='e8f970f0-596d-4ddc-b0db-99895ac32b50') OR v_lines IS DISTINCT FROM (SELECT jsonb_agg(to_jsonb(i) ORDER BY i.id) FROM public.invoice_items i WHERE invoice_id='e8f970f0-596d-4ddc-b0db-99895ac32b50') OR v_today IS DISTINCT FROM (SELECT jsonb_agg(to_jsonb(b) ORDER BY b.id) FROM public.bookings b WHERE tenant_id='75cc6a9e-9d17-4268-92ee-8b595c842dee' AND start_at>='2026-12-09 00:00+02' AND start_at<'2026-12-10 00:00+02') THEN RAISE EXCEPTION 'Unrelated booking or invoice changes detected; correction rolled back'; END IF;
END $$;