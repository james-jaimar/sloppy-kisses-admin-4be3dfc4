ALTER TABLE public.grooming_booking_details
  ADD COLUMN IF NOT EXISTS visit_discount_zar numeric(12,2) NOT NULL DEFAULT 0 CHECK (visit_discount_zar >= 0),
  ADD COLUMN IF NOT EXISTS visit_discount_pct numeric(9,6) CHECK (visit_discount_pct IS NULL OR (visit_discount_pct >= 0 AND visit_discount_pct <= 100)),
  ADD COLUMN IF NOT EXISTS visit_discount_reason text;

ALTER TABLE public.grooming_workflow_settings
  ADD COLUMN IF NOT EXISTS manual_discount_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS manual_discount_max_pct numeric(5,2) NOT NULL DEFAULT 100 CHECK (manual_discount_max_pct >= 0 AND manual_discount_max_pct <= 100);

-- One "Discount" line per discounted grooming booking, kept within the visit total and the tenant's maximum.
CREATE OR REPLACE FUNCTION public.grooming_sync_visit_discount(p_invoice_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_inv public.invoices;
  v_enabled boolean;
  v_max numeric(5,2);
  v_rate numeric(5,2);
  v_gross numeric(14,2);
  v_left numeric(14,2);
  v_amt numeric(14,2);
  v_line uuid;
  v_desc text;
  r record;
BEGIN
  IF p_invoice_id IS NULL THEN RETURN; END IF;
  IF NOT EXISTS (
       SELECT 1 FROM public.bookings b JOIN public.grooming_booking_details d ON d.booking_id = b.id
        WHERE b.invoice_id = p_invoice_id AND d.visit_discount_zar > 0)
     AND NOT EXISTS (
       SELECT 1 FROM public.invoice_items WHERE invoice_id = p_invoice_id AND item_code = 'GROOM_VISIT_DISCOUNT')
  THEN RETURN; END IF;

  SELECT * INTO v_inv FROM public.invoices WHERE id = p_invoice_id FOR UPDATE;
  IF v_inv.id IS NULL OR public._invoice_locked(v_inv.id) THEN RETURN; END IF;
  IF NOT COALESCE(public._auto_invoice_enabled(v_inv.tenant_id, 'grooming'), true) THEN RETURN; END IF;

  SELECT manual_discount_enabled, manual_discount_max_pct INTO v_enabled, v_max
    FROM public.grooming_workflow_settings WHERE tenant_id = v_inv.tenant_id LIMIT 1;
  v_enabled := COALESCE(v_enabled, true);
  v_max := COALESCE(v_max, 100);
  SELECT COALESCE(default_vat_rate, 0) INTO v_rate FROM public.invoicing_settings WHERE tenant_id = v_inv.tenant_id;
  v_rate := COALESCE(v_rate, 0);

  SELECT COALESCE(SUM(line_total + COALESCE(vat_amount, 0)), 0) INTO v_gross
    FROM public.invoice_items
   WHERE invoice_id = p_invoice_id AND item_code IS DISTINCT FROM 'GROOM_VISIT_DISCOUNT';
  v_left := CASE WHEN v_enabled THEN ROUND(GREATEST(v_gross, 0) * v_max / 100.0, 2) ELSE 0 END;

  FOR r IN
    SELECT b.id AS booking_id, d.visit_discount_zar, d.visit_discount_pct, d.visit_discount_reason
      FROM public.bookings b
      JOIN public.grooming_booking_details d ON d.booking_id = b.id
     WHERE b.invoice_id = p_invoice_id AND b.tenant_id = v_inv.tenant_id
       AND b.service_type IN ('grooming_inhouse', 'grooming_mobile')
     ORDER BY b.created_at, b.id
  LOOP
    v_amt := LEAST(COALESCE(r.visit_discount_zar, 0), v_left);
    v_left := v_left - v_amt;
    SELECT id INTO v_line FROM public.invoice_items
     WHERE invoice_id = p_invoice_id AND booking_id = r.booking_id AND item_code = 'GROOM_VISIT_DISCOUNT'
     ORDER BY sort_order LIMIT 1;

    IF v_amt <= 0 THEN
      IF v_line IS NOT NULL THEN DELETE FROM public.invoice_items WHERE id = v_line; END IF;
      CONTINUE;
    END IF;

    v_desc := 'Discount'
      || CASE WHEN r.visit_discount_pct IS NOT NULL AND v_amt = r.visit_discount_zar
              THEN ' (' || TRIM(TO_CHAR(r.visit_discount_pct, 'FM990.99')) || '%)' ELSE '' END
      || CASE WHEN NULLIF(TRIM(r.visit_discount_reason), '') IS NOT NULL
              THEN ' — ' || TRIM(r.visit_discount_reason) ELSE '' END;
    v_desc := REPLACE(v_desc, '.%)', '%)');

    IF v_line IS NULL THEN
      INSERT INTO public.invoice_items(tenant_id, invoice_id, booking_id, item_code, description, quantity, unit_price, discount_pct, vat_rate, vat_inclusive, sort_order)
      SELECT v_inv.tenant_id, p_invoice_id, r.booking_id, 'GROOM_VISIT_DISCOUNT', v_desc, 1, -v_amt, 0, v_rate, true,
             COALESCE(MAX(sort_order), 0) + 1000
        FROM public.invoice_items WHERE invoice_id = p_invoice_id;
    ELSE
      UPDATE public.invoice_items
         SET unit_price = -v_amt, quantity = 1, discount_pct = 0, description = v_desc
       WHERE id = v_line AND (unit_price IS DISTINCT FROM -v_amt OR description IS DISTINCT FROM v_desc OR quantity <> 1);
    END IF;
  END LOOP;
END;
$function$;

CREATE OR REPLACE FUNCTION public.grooming_visit_discount_sync_trg()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE v_inv uuid;
BEGIN
  SELECT invoice_id INTO v_inv FROM public.bookings WHERE id = COALESCE(NEW.booking_id, OLD.booking_id);
  PERFORM public.grooming_sync_visit_discount(v_inv);
  RETURN COALESCE(NEW, OLD);
END;
$function$;

REVOKE ALL ON FUNCTION public.grooming_sync_visit_discount(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.grooming_visit_discount_sync_trg() FROM PUBLIC, anon, authenticated;

-- Named to run after the existing invoice-line triggers on each table.
DROP TRIGGER IF EXISTS zzz_grooming_visit_discount ON public.grooming_booking_details;
CREATE TRIGGER zzz_grooming_visit_discount
AFTER INSERT OR UPDATE OF visit_discount_zar, visit_discount_pct, visit_discount_reason, matted_surcharge_zar, travel_fee
ON public.grooming_booking_details
FOR EACH ROW EXECUTE FUNCTION public.grooming_visit_discount_sync_trg();

DROP TRIGGER IF EXISTS zz_grooming_addons_visit_discount ON public.grooming_booking_addons;
CREATE TRIGGER zz_grooming_addons_visit_discount
AFTER INSERT OR UPDATE OR DELETE ON public.grooming_booking_addons
FOR EACH ROW EXECUTE FUNCTION public.grooming_visit_discount_sync_trg();

DROP TRIGGER IF EXISTS zz_gbi_visit_discount ON public.grooming_booking_instructions;
CREATE TRIGGER zz_gbi_visit_discount
AFTER INSERT OR UPDATE ON public.grooming_booking_instructions
FOR EACH ROW EXECUTE FUNCTION public.grooming_visit_discount_sync_trg();