ALTER TABLE public.hotel_workflow_settings ADD COLUMN staff_quote_accept_email_enabled boolean NOT NULL DEFAULT false, ADD COLUMN staff_quote_accept_email text;

CREATE UNIQUE INDEX hotel_staff_quote_accept_once ON public.notification_events (tenant_id, (payload->>'estimate_id')) WHERE payload->>'hotel_quote_accept_staff' = 'true';

CREATE OR REPLACE FUNCTION public.notify_staff_hotel_quote_accepted() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE b record; s record; c text; pets_text text;
BEGIN
  IF NEW.status::text <> 'accepted' OR OLD.status::text = 'accepted' OR NEW.booking_id IS NULL THEN RETURN NEW; END IF;
  SELECT id, tenant_id, customer_id, service_type, booking_number, start_at, end_at, status INTO b FROM public.bookings WHERE id=NEW.booking_id AND tenant_id=NEW.tenant_id;
  IF b.id IS NULL OR b.service_type::text NOT IN ('hotel_dog','hotel_cat') OR b.status::text IN ('cancelled','no_show','completed','checked_out') THEN RETURN NEW; END IF;
  SELECT staff_quote_accept_email_enabled, staff_quote_accept_email INTO s FROM public.hotel_workflow_settings WHERE tenant_id=b.tenant_id;
  IF NOT COALESCE(s.staff_quote_accept_email_enabled,false) OR nullif(trim(s.staff_quote_accept_email),'') IS NULL THEN RETURN NEW; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.message_templates WHERE tenant_id=b.tenant_id AND event_code='hotel_quote_accepted_staff' AND channel='email' AND is_active AND auto_send) THEN RETURN NEW; END IF;
  SELECT full_name INTO c FROM public.customers WHERE id=b.customer_id AND tenant_id=b.tenant_id;
  SELECT string_agg(p.name, ', ' ORDER BY p.name) INTO pets_text FROM public.booking_pets bp JOIN public.pets p ON p.id=bp.pet_id AND p.tenant_id=b.tenant_id WHERE bp.booking_id=b.id AND bp.tenant_id=b.tenant_id;
  INSERT INTO public.notification_events (tenant_id,event_type,booking_id,customer_id,channel,recipient_email,payload)
  VALUES (b.tenant_id,'manual_message',b.id,NULL,'email',trim(s.staff_quote_accept_email), jsonb_build_object('hotel_quote_accept_staff',true,'estimate_id',NEW.id,'estimate_number',NEW.estimate_number,'customer_name',c,'pets',pets_text,'total',to_char(NEW.total,'FM9999999990.00'),'stay_start',to_char(b.start_at AT TIME ZONE 'Africa/Johannesburg','DD Mon YYYY'),'stay_end',to_char(b.end_at AT TIME ZONE 'Africa/Johannesburg','DD Mon YYYY'))) ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.notify_staff_hotel_quote_accepted() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER hotel_quote_accepted_staff AFTER UPDATE OF status ON public.estimates FOR EACH ROW EXECUTE FUNCTION public.notify_staff_hotel_quote_accepted();

INSERT INTO public.message_templates (tenant_id,event_code,channel,name,subject,body,send_to,is_active,auto_send,body_format)
SELECT tenant_id,'hotel_quote_accepted_staff','email','Hotel quote accepted — staff alert','Quote {{payload.estimate_number}} accepted by {{payload.customer_name}} — review & invoice',E'{{payload.customer_name}} accepted hotel quote {{payload.estimate_number}} for R{{payload.total}}.\n\nPets: {{payload.pets}}\nStay: {{payload.stay_start}} – {{payload.stay_end}}\nBooking: {{booking.booking_number}}\n\nReview the stay and confirm & issue its invoice:\n{{booking.staff_url}}','staff',true,true,'text' FROM public.hotel_workflow_settings s WHERE NOT EXISTS (SELECT 1 FROM public.message_templates m WHERE m.tenant_id=s.tenant_id AND m.event_code='hotel_quote_accepted_staff' AND m.channel='email');