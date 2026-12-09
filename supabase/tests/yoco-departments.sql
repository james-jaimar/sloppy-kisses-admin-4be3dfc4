-- Read-only checks for department selection; no customer data is changed.
DO $$ BEGIN
  IF NOT public.yoco_department_selection_allows('{}', ARRAY['hotel']) THEN RAISE EXCEPTION 'Existing providers must retain availability'; END IF;
  IF NOT public.yoco_department_selection_allows('{"payment_link_departments":["hotel"]}', ARRAY['hotel']) THEN RAISE EXCEPTION 'Hotel must be eligible when selected'; END IF;
  IF public.yoco_department_selection_allows('{"payment_link_departments":["hotel"]}', ARRAY['grooming_mobile']) THEN RAISE EXCEPTION 'Mobile must be excluded when not selected'; END IF;
  IF public.yoco_department_selection_allows('{"payment_link_departments":[]}', ARRAY['hotel']) THEN RAISE EXCEPTION 'Empty selection must disable every department'; END IF;
  IF public.yoco_department_selection_allows('{"payment_link_departments":["hotel"]}', ARRAY['hotel','grooming_mobile']) THEN RAISE EXCEPTION 'Unselected service must block a mixed unbooked invoice'; END IF;
END $$;