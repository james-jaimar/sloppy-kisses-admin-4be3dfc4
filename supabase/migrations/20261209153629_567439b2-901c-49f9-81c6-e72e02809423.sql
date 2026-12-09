CREATE OR REPLACE FUNCTION public.yoco_department_selection_allows(p_settings jsonb, p_departments text[]) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = public AS $$
 SELECT CASE WHEN NOT coalesce(p_settings,'{}'::jsonb) ? 'payment_link_departments' THEN true
 WHEN jsonb_typeof(p_settings->'payment_link_departments') <> 'array' THEN false
 ELSE cardinality(p_departments)>0 AND NOT EXISTS (SELECT 1 FROM unnest(p_departments) d WHERE NOT (p_settings->'payment_link_departments' ? d)) END
$$;
REVOKE ALL ON FUNCTION public.yoco_department_selection_allows(jsonb,text[]) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.yoco_department_selection_allows(jsonb,text[]) TO service_role;
CREATE OR REPLACE FUNCTION public.invoice_yoco_enabled(p_invoice_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_inv public.invoices; v_provider public.payment_providers; v_services text[]; v_departments text[];
BEGIN
 SELECT * INTO v_inv FROM public.invoices WHERE id=p_invoice_id;
 IF v_inv.id IS NULL OR v_inv.status IN ('draft','cancelled') THEN RETURN false; END IF;
 SELECT * INTO v_provider FROM public.payment_providers WHERE tenant_id=v_inv.tenant_id AND provider='yoco';
 IF v_provider.id IS NULL OR NOT v_provider.enabled OR coalesce(v_provider.settings->>'secret_key','')='' OR coalesce(v_provider.settings->>'webhook_secret','')='' THEN RETURN false; END IF;
 -- A directly booked invoice belongs to its lead service: hotel extras remain hotel, grooming shop extras remain grooming.
 IF v_inv.booking_id IS NOT NULL THEN
 SELECT ARRAY[service_type::text] INTO v_services FROM public.bookings WHERE id=v_inv.booking_id AND tenant_id=v_inv.tenant_id;
 ELSE
 SELECT array_agg(DISTINCT b.service_type::text) INTO v_services FROM public.invoice_items ii JOIN public.bookings b ON b.id=ii.booking_id AND b.tenant_id=v_inv.tenant_id WHERE ii.invoice_id=v_inv.id AND ii.tenant_id=v_inv.tenant_id;
 END IF;
 IF coalesce(cardinality(v_services),0)>0 THEN
 SELECT array_agg(DISTINCT CASE WHEN s IN ('hotel_dog','hotel_cat') THEN 'hotel' WHEN s IN ('daycare','daycare_assessment') THEN 'daycare' WHEN s='pickup_dropoff' THEN 'transport' WHEN s IN ('grooming_inhouse','grooming_mobile') THEN s ELSE 'other' END) INTO v_departments FROM unnest(v_services) s;
 ELSE
 v_departments := ARRAY[CASE WHEN EXISTS(SELECT 1 FROM public.invoice_items WHERE invoice_id=v_inv.id AND tenant_id=v_inv.tenant_id AND product_id IS NOT NULL) THEN 'retail' ELSE 'other' END];
 END IF;
 RETURN public.yoco_department_selection_allows(v_provider.settings,v_departments);
END;
$$;
REVOKE ALL ON FUNCTION public.invoice_yoco_enabled(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.invoice_yoco_enabled(uuid) TO service_role;
DO $$ DECLARE def text; old text := 'v_yoco := EXISTS (SELECT 1 FROM public.payment_providers WHERE tenant_id = v_inv.tenant_id AND provider = ''yoco'' AND enabled
                    AND coalesce(settings->>''secret_key'','''') <> '''' AND coalesce(settings->>''webhook_secret'','''') <> '''');'; BEGIN
 SELECT pg_get_functiondef('public.get_public_invoice(uuid)'::regprocedure) INTO def;
 IF position(old in def)=0 THEN RAISE EXCEPTION 'Current public invoice Yoco rule not found'; END IF;
 EXECUTE replace(def,old,'v_yoco := public.invoice_yoco_enabled(v_inv.id);');
END $$;
DO $$ BEGIN
 IF NOT public.yoco_department_selection_allows('{}',ARRAY['hotel']) THEN RAISE EXCEPTION 'Legacy selection regression'; END IF;
 IF NOT public.yoco_department_selection_allows('{"payment_link_departments":["hotel"]}',ARRAY['hotel']) THEN RAISE EXCEPTION 'Selected department regression'; END IF;
 IF public.yoco_department_selection_allows('{"payment_link_departments":["hotel"]}',ARRAY['grooming_mobile']) THEN RAISE EXCEPTION 'Excluded department regression'; END IF;
 IF public.yoco_department_selection_allows('{"payment_link_departments":[]}',ARRAY['hotel']) THEN RAISE EXCEPTION 'All disabled regression'; END IF;
 IF public.yoco_department_selection_allows('{"payment_link_departments":["hotel"]}',ARRAY['hotel','grooming_mobile']) THEN RAISE EXCEPTION 'Mixed departments regression'; END IF;
END $$;