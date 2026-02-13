DO $$
DECLARE
  v_team_id uuid;
  v_contract_id uuid;
  -- IDs from your screenshot
  v_employee_id uuid := '7eb2f3c0-30c4-4843-8faf-80c308719ec1';
  v_manager_id uuid := '271f015c-9227-46c5-85d7-c8dbd1f24df2';
  v_rh_id uuid := '75834865-108a-4bf2-82cc-276238ab023d';
BEGIN
  -- Get Team and Contract IDs (from seed_data.sql)
  SELECT id INTO v_team_id FROM public.teams WHERE name = 'Engineering' LIMIT 1;
  SELECT id INTO v_contract_id FROM public.contract_types WHERE name = 'Full Time (CDI)' LIMIT 1;

  -- 1. Link Manager
  INSERT INTO public.profiles (id, email, role, team_id, contract_type_id, first_name, last_name)
  VALUES (v_manager_id, 'manager@test.com', 'manager', v_team_id, v_contract_id, 'Michel', 'Manager')
  ON CONFLICT (id) DO UPDATE SET
    role = EXCLUDED.role,
    team_id = EXCLUDED.team_id,
    contract_type_id = EXCLUDED.contract_type_id,
    first_name = EXCLUDED.first_name,
    last_name = EXCLUDED.last_name;

  -- 2. Link Employee (assign Manager)
  INSERT INTO public.profiles (id, email, role, team_id, manager_id, contract_type_id, first_name, last_name)
  VALUES (v_employee_id, 'employe@test.com', 'employee', v_team_id, v_manager_id, v_contract_id, 'Jean', 'Employe')
  ON CONFLICT (id) DO UPDATE SET
    role = EXCLUDED.role,
    team_id = EXCLUDED.team_id,
    manager_id = EXCLUDED.manager_id,
    contract_type_id = EXCLUDED.contract_type_id,
    first_name = EXCLUDED.first_name,
    last_name = EXCLUDED.last_name;

  -- 3. Link HR/Admin
  INSERT INTO public.profiles (id, email, role, team_id, contract_type_id, first_name, last_name)
  VALUES (v_rh_id, 'rh@test.com', 'admin', v_team_id, v_contract_id, 'Sophie', 'RH')
  ON CONFLICT (id) DO UPDATE SET
    role = EXCLUDED.role,
    team_id = EXCLUDED.team_id,
    contract_type_id = EXCLUDED.contract_type_id,
    first_name = EXCLUDED.first_name,
    last_name = EXCLUDED.last_name;

END $$;
