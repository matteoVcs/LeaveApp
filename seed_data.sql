-- 1. Create Default Organization
DO $$
DECLARE
  v_org_id uuid;
  v_contract_id uuid;
BEGIN
  -- Insert Org if not exists
  INSERT INTO public.orgs (name)
  VALUES ('My Company')
  ON CONFLICT DO NOTHING;

  SELECT id INTO v_org_id FROM public.orgs WHERE name = 'My Company' LIMIT 1;

  -- 2. Create Default Team
  INSERT INTO public.teams (org_id, name)
  VALUES (v_org_id, 'Engineering')
  ON CONFLICT DO NOTHING;

  -- 3. Create Contract Types
  INSERT INTO public.contract_types (org_id, name)
  VALUES (v_org_id, 'Full Time (CDI)')
  ON CONFLICT DO NOTHING;

  SELECT id INTO v_contract_id FROM public.contract_types WHERE org_id = v_org_id LIMIT 1;

  -- 4. Create Leave Types
  -- Paid Leave
  INSERT INTO public.leave_types (org_id, contract_type_id, code, color, is_subject_required)
  VALUES (v_org_id, v_contract_id, 'Paid Leave', 'bg-blue-600', false);

  -- Sick Leave
  INSERT INTO public.leave_types (org_id, contract_type_id, code, color, is_subject_required)
  VALUES (v_org_id, v_contract_id, 'Sick Leave', 'bg-red-500', true);

  -- RTT
  INSERT INTO public.leave_types (org_id, contract_type_id, code, color, is_subject_required)
  VALUES (v_org_id, v_contract_id, 'RTT', 'bg-purple-500', false);

  -- Remote
  INSERT INTO public.leave_types (org_id, contract_type_id, code, color, is_subject_required)
  VALUES (v_org_id, v_contract_id, 'Remote', 'bg-emerald-500', true);

END $$;
