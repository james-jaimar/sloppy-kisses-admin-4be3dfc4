CREATE OR REPLACE FUNCTION public.is_hotel_groom_notification(_tenant_id uuid, _booking_id uuid, _event_type text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT _event_type IN ('booking_created','booking_rescheduled','booking_status_changed','booking_cancelled','booking_reminder_24h','booking_cancellation_requested','booking_request_created','booking_request_status_changed') AND EXISTS (
 SELECT 1 FROM public.bookings b WHERE b.id=_booking_id AND b.tenant_id=_tenant_id AND b.service_type IN ('grooming_inhouse','grooming_mobile') AND (
 EXISTS (SELECT 1 FROM public.bookings p WHERE p.id=b.parent_booking_id AND p.tenant_id=b.tenant_id AND p.service_type IN ('hotel_dog','hotel_cat')) OR
 EXISTS (SELECT 1 FROM public.hotel_grooming_requests r JOIN public.bookings p ON p.id=r.hotel_booking_id AND p.tenant_id=r.tenant_id WHERE r.grooming_booking_id=b.id AND r.tenant_id=b.tenant_id AND p.service_type IN ('hotel_dog','hotel_cat'))));
$$;
REVOKE ALL ON FUNCTION public.is_hotel_groom_notification(uuid,uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_hotel_groom_notification(uuid,uuid,text) TO service_role;
CREATE OR REPLACE FUNCTION public.skip_hotel_groom_notification()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NEW.status IN ('pending','failed','blocked') AND public.is_hotel_groom_notification(NEW.tenant_id,NEW.booking_id,NEW.event_type::text) THEN
 NEW.status := 'skipped';
 NEW.error := 'Hotel-stay grooming: customer appointment notifications disabled';
 END IF;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.skip_hotel_groom_notification() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER notification_events_skip_hotel_groom BEFORE INSERT OR UPDATE ON public.notification_events FOR EACH ROW EXECUTE FUNCTION public.skip_hotel_groom_notification();
UPDATE public.notification_events SET status='skipped',error='Hotel-stay grooming: customer appointment notifications disabled' WHERE status IN ('pending','failed','blocked') AND public.is_hotel_groom_notification(tenant_id,booking_id,event_type::text);