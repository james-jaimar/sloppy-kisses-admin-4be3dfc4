-- Exercise real invoice classification, saved selection and the public response.
-- All settings and invoice-view side effects roll back inside the exception block.
DO $$
DECLARE hotel public.invoices; mobile public.invoices;
BEGIN
  BEGIN
    SELECT i.* INTO hotel FROM public.invoices i JOIN public.bookings b ON b.id=i.booking_id
      JOIN public.payment_providers p ON p.tenant_id=i.tenant_id AND p.provider='yoco' AND p.enabled
      WHERE b.service_type IN ('hotel_dog','hotel_cat') AND i.status NOT IN ('draft','cancelled') LIMIT 1;
    IF hotel.id IS NULL THEN RAISE EXCEPTION 'No hotel fixture'; END IF;
    SELECT i.* INTO mobile FROM public.invoices i JOIN public.invoice_items ii ON ii.invoice_id=i.id
      JOIN public.bookings b ON b.id=ii.booking_id WHERE i.tenant_id=hotel.tenant_id
      AND b.service_type='grooming_mobile' AND i.booking_id IS NULL AND i.status NOT IN ('draft','cancelled') LIMIT 1;
    IF mobile.id IS NULL THEN RAISE EXCEPTION 'No mobile fixture'; END IF;
    UPDATE public.payment_providers SET settings=jsonb_set(settings,'{payment_link_departments}','["hotel"]')
      WHERE tenant_id=hotel.tenant_id AND provider='yoco';
    IF NOT public.invoice_yoco_enabled(hotel.id) THEN RAISE EXCEPTION 'Selected hotel invoice blocked'; END IF;
    IF public.invoice_yoco_enabled(mobile.id) THEN RAISE EXCEPTION 'Excluded mobile invoice permitted'; END IF;
    IF NOT (public.get_public_invoice(hotel.public_view_token)->>'yoco_enabled')::boolean THEN RAISE EXCEPTION 'Public hotel flag differs'; END IF;
    IF (public.get_public_invoice(mobile.public_view_token)->>'yoco_enabled')::boolean THEN RAISE EXCEPTION 'Public mobile flag differs'; END IF;
    UPDATE public.payment_providers SET settings=jsonb_set(settings,'{payment_link_departments}','[]')
      WHERE tenant_id=hotel.tenant_id AND provider='yoco';
    IF public.invoice_yoco_enabled(hotel.id) THEN RAISE EXCEPTION 'Empty selection permits payment'; END IF;
    RAISE EXCEPTION USING ERRCODE='PZ001', MESSAGE='Successful regression; rollback fixtures';
  EXCEPTION WHEN SQLSTATE 'PZ001' THEN NULL;
  END;
END $$;