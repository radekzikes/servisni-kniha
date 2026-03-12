-- Demo data: VW Transporter T5 with 10 years of history
-- Run with: docker exec supabase_db_servisni-kniha psql -U postgres -d postgres -f /dev/stdin < supabase/seed_demo.sql

DO $$
DECLARE
  admin_id UUID := 'f216c582-8c32-4abd-86b6-af4c4e5f8337';
  car_id UUID := '11111111-1111-1111-1111-111111111111';
  cat_olej UUID;
  cat_filtry UUID;
  cat_pneu UUID;
  cat_prezuti UUID;
  cat_stk UUID;
  cat_emise UUID;
  cat_pojisteni UUID;
  cat_znamka UUID;
  cat_oprava UUID;
  cat_porucha UUID;
  cat_karoserie UUID;
  cat_dpf UUID;
  cat_brzdy UUID;
  cat_baterie UUID;
  cat_jine UUID;
BEGIN
  -- Get category IDs
  SELECT id INTO cat_olej FROM service_categories WHERE name = 'Výměna oleje';
  SELECT id INTO cat_filtry FROM service_categories WHERE name = 'Výměna filtrů';
  SELECT id INTO cat_pneu FROM service_categories WHERE name = 'Pneumatiky - nákup';
  SELECT id INTO cat_prezuti FROM service_categories WHERE name = 'Přezutí pneumatik';
  SELECT id INTO cat_stk FROM service_categories WHERE name = 'STK';
  SELECT id INTO cat_emise FROM service_categories WHERE name = 'Emise';
  SELECT id INTO cat_pojisteni FROM service_categories WHERE name = 'Pojištění';
  SELECT id INTO cat_znamka FROM service_categories WHERE name = 'Dálniční známka';
  SELECT id INTO cat_oprava FROM service_categories WHERE name = 'Oprava';
  SELECT id INTO cat_porucha FROM service_categories WHERE name = 'Porucha';
  SELECT id INTO cat_karoserie FROM service_categories WHERE name = 'Karoserie/lak';
  SELECT id INTO cat_dpf FROM service_categories WHERE name = 'DPF aditivum';
  SELECT id INTO cat_brzdy FROM service_categories WHERE name = 'Brzdové destičky';
  SELECT id INTO cat_baterie FROM service_categories WHERE name = 'Baterie/akumulátor';
  SELECT id INTO cat_jine FROM service_categories WHERE name = 'Jiné';

  -- Create car
  INSERT INTO cars (id, name, license_plate, vin, make, model, year, engine, fuel_type, tank_size, color, initial_mileage, current_mileage, created_by)
  VALUES (car_id, 'Transporter T5', '4B2 6789', 'WV2ZZZ7HZ6H012345', 'Volkswagen', 'Transporter T5', 2016, '2.0 TDI 110kW', 'diesel', 80, 'Stříbrná', 45000, 287500, admin_id);

  INSERT INTO car_users (car_id, user_id, role) VALUES (car_id, admin_id, 'owner');

  -- =============================================
  -- SERVICE RECORDS (~65 records over 10 years)
  -- =============================================

  -- 2016
  INSERT INTO service_records (car_id, category_id, record_date, mileage, cost, description, notes, garage_name, created_by) VALUES
  (car_id, cat_olej, '2016-04-15', 48500, 2800, 'Výměna oleje + filtr - první servis', 'Castrol Edge 5W-30', 'Auto Brož s.r.o.', admin_id),
  (car_id, cat_prezuti, '2016-04-20', 48500, 600, 'Přezutí na letní pneu', NULL, 'Pneuservis Rychlý', admin_id),
  (car_id, cat_pojisteni, '2016-03-01', 46000, 8500, 'Povinné ručení + havarijní', 'Allianz, platnost do 2017-03-01', 'Allianz', admin_id),
  (car_id, cat_znamka, '2016-01-10', 45200, 1500, 'Dálniční známka 2016', NULL, NULL, admin_id),
  (car_id, cat_prezuti, '2016-10-25', 63000, 600, 'Přezutí na zimní pneu', NULL, 'Pneuservis Rychlý', admin_id),
  (car_id, cat_olej, '2016-10-30', 63200, 2800, 'Výměna oleje + filtr', 'Castrol Edge 5W-30, 7l', 'Auto Brož s.r.o.', admin_id);

  -- 2017
  INSERT INTO service_records (car_id, category_id, record_date, mileage, cost, description, notes, garage_name, created_by) VALUES
  (car_id, cat_znamka, '2017-01-05', 67000, 1500, 'Dálniční známka 2017', NULL, NULL, admin_id),
  (car_id, cat_pojisteni, '2017-03-01', 72000, 8900, 'Pojištění - prodloužení', 'Allianz', 'Allianz', admin_id),
  (car_id, cat_prezuti, '2017-04-05', 74000, 600, 'Přezutí na letní', NULL, 'Pneuservis Rychlý', admin_id),
  (car_id, cat_olej, '2017-05-10', 78000, 2900, 'Výměna oleje + olejový filtr + vzduchový filtr', 'Castrol Edge 5W-30', 'Auto Brož s.r.o.', admin_id),
  (car_id, cat_stk, '2017-06-12', 80500, 800, 'STK - prošlo bez závad', NULL, 'STK Brno', admin_id),
  (car_id, cat_emise, '2017-06-12', 80500, 500, 'Měření emisí - OK', NULL, 'STK Brno', admin_id),
  (car_id, cat_prezuti, '2017-10-20', 92000, 600, 'Přezutí na zimní', NULL, 'Pneuservis Rychlý', admin_id),
  (car_id, cat_brzdy, '2017-11-05', 94000, 4500, 'Výměna brzdových destiček přední náprava', 'Textar destičky', 'Auto Brož s.r.o.', admin_id);

  -- 2018
  INSERT INTO service_records (car_id, category_id, record_date, mileage, cost, description, notes, garage_name, created_by) VALUES
  (car_id, cat_znamka, '2018-01-08', 98000, 1500, 'Dálniční známka 2018', NULL, NULL, admin_id),
  (car_id, cat_pojisteni, '2018-03-01', 103000, 9200, 'Pojištění', 'Allianz', 'Allianz', admin_id),
  (car_id, cat_prezuti, '2018-04-02', 105000, 600, 'Přezutí na letní', NULL, 'Pneuservis Rychlý', admin_id),
  (car_id, cat_olej, '2018-04-10', 105500, 3100, 'Výměna oleje + filtry komplet', 'Shell Helix Ultra 5W-30', 'Autoservis Kovář', admin_id),
  (car_id, cat_pneu, '2018-04-15', 105500, 14200, 'Sada letních pneu 205/65 R16C', 'Continental VanContact Eco', 'Pneuservis Rychlý', admin_id),
  (car_id, cat_porucha, '2018-08-20', 118000, 6800, 'Porucha turbodmychadla - oprava', 'Výměna hadice od turba, wastegate ventil', 'Auto Brož s.r.o.', admin_id),
  (car_id, cat_prezuti, '2018-10-22', 123000, 600, 'Přezutí na zimní', NULL, 'Pneuservis Rychlý', admin_id),
  (car_id, cat_olej, '2018-11-05', 124000, 2900, 'Výměna oleje', 'Shell Helix Ultra 5W-30', 'Autoservis Kovář', admin_id);

  -- 2019
  INSERT INTO service_records (car_id, category_id, record_date, mileage, cost, description, notes, garage_name, created_by) VALUES
  (car_id, cat_znamka, '2019-01-07', 128000, 1500, 'Dálniční známka 2019', NULL, NULL, admin_id),
  (car_id, cat_pojisteni, '2019-03-01', 133000, 9500, 'Pojištění', 'Allianz', 'Allianz', admin_id),
  (car_id, cat_prezuti, '2019-03-28', 135000, 600, 'Přezutí na letní', NULL, 'Pneuservis Rychlý', admin_id),
  (car_id, cat_olej, '2019-05-15', 142000, 2900, 'Výměna oleje + olejový filtr', 'Shell Helix Ultra 5W-30', 'Autoservis Kovář', admin_id),
  (car_id, cat_stk, '2019-06-10', 145000, 800, 'STK - prošlo', 'Drobná závada: prasklý kryt mlhovky', 'STK Brno', admin_id),
  (car_id, cat_emise, '2019-06-10', 145000, 500, 'Emise OK', NULL, 'STK Brno', admin_id),
  (car_id, cat_oprava, '2019-09-12', 155000, 8500, 'Výměna rozvodů + vodní pumpa', 'INA sada rozvodů', 'Auto Brož s.r.o.', admin_id),
  (car_id, cat_prezuti, '2019-10-18', 158000, 600, 'Přezutí na zimní', NULL, 'Pneuservis Rychlý', admin_id),
  (car_id, cat_olej, '2019-11-20', 160000, 3100, 'Výměna oleje + filtry', NULL, 'Autoservis Kovář', admin_id);

  -- 2020
  INSERT INTO service_records (car_id, category_id, record_date, mileage, cost, description, notes, garage_name, created_by) VALUES
  (car_id, cat_znamka, '2020-01-06', 163000, 1500, 'Dálniční známka 2020', NULL, NULL, admin_id),
  (car_id, cat_pojisteni, '2020-03-01', 166000, 9800, 'Pojištění', 'Allianz', 'Allianz', admin_id),
  (car_id, cat_prezuti, '2020-04-10', 167000, 600, 'Přezutí na letní', NULL, 'Pneuservis Rychlý', admin_id),
  (car_id, cat_olej, '2020-05-08', 170000, 3200, 'Výměna oleje + olejový filtr + vzduchový filtr', NULL, 'Autoservis Kovář', admin_id),
  (car_id, cat_brzdy, '2020-07-15', 176000, 5200, 'Výměna brzdových destiček + kotoučů zadní', 'ATE destičky + kotouče', 'Auto Brož s.r.o.', admin_id),
  (car_id, cat_prezuti, '2020-10-20', 182000, 600, 'Přezutí na zimní', NULL, 'Pneuservis Rychlý', admin_id),
  (car_id, cat_olej, '2020-11-10', 183000, 3200, 'Výměna oleje', NULL, 'Autoservis Kovář', admin_id);

  -- 2021
  INSERT INTO service_records (car_id, category_id, record_date, mileage, cost, description, notes, garage_name, created_by) VALUES
  (car_id, cat_znamka, '2021-01-04', 186000, 1500, 'Dálniční známka 2021', NULL, NULL, admin_id),
  (car_id, cat_pojisteni, '2021-03-01', 190000, 10200, 'Pojištění - změna na Generali', 'Generali', 'Generali', admin_id),
  (car_id, cat_prezuti, '2021-04-05', 192000, 700, 'Přezutí na letní', NULL, 'Pneuservis Rychlý', admin_id),
  (car_id, cat_stk, '2021-06-08', 198000, 800, 'STK - prošlo', NULL, 'STK Brno', admin_id),
  (car_id, cat_emise, '2021-06-08', 198000, 500, 'Emise OK', NULL, 'STK Brno', admin_id),
  (car_id, cat_olej, '2021-06-15', 199000, 3300, 'Výměna oleje + filtry komplet', 'Motul 8100 X-cess 5W-40', 'Autoservis Kovář', admin_id),
  (car_id, cat_dpf, '2021-08-10', 205000, 450, 'Doplnění DPF aditivum Eolys', NULL, 'Autoservis Kovář', admin_id),
  (car_id, cat_pneu, '2021-10-05', 210000, 16500, 'Sada zimních pneu 205/65 R16C', 'Michelin Agilis Alpin', 'Pneuservis Rychlý', admin_id),
  (car_id, cat_prezuti, '2021-10-10', 210500, 700, 'Přezutí na zimní', NULL, 'Pneuservis Rychlý', admin_id),
  (car_id, cat_olej, '2021-12-01', 215000, 3300, 'Výměna oleje', 'Motul 8100 X-cess 5W-40', 'Autoservis Kovář', admin_id);

  -- 2022
  INSERT INTO service_records (car_id, category_id, record_date, mileage, cost, description, notes, garage_name, created_by) VALUES
  (car_id, cat_znamka, '2022-01-05', 218000, 1500, 'Dálniční známka 2022', NULL, NULL, admin_id),
  (car_id, cat_pojisteni, '2022-03-01', 222000, 10800, 'Pojištění Generali', NULL, 'Generali', admin_id),
  (car_id, cat_prezuti, '2022-04-01', 224000, 700, 'Přezutí na letní', NULL, 'Pneuservis Rychlý', admin_id),
  (car_id, cat_oprava, '2022-05-20', 230000, 12500, 'Výměna spojky + dvouhmotový setrvačník', 'LUK setrvačník + Sachs spojka', 'Auto Brož s.r.o.', admin_id),
  (car_id, cat_olej, '2022-05-20', 230000, 3300, 'Výměna oleje + filtry', NULL, 'Auto Brož s.r.o.', admin_id),
  (car_id, cat_baterie, '2022-08-15', 238000, 3800, 'Výměna akumulátoru', 'Varta Blue Dynamic 74Ah', 'Autoservis Kovář', admin_id),
  (car_id, cat_prezuti, '2022-10-15', 242000, 700, 'Přezutí na zimní', NULL, 'Pneuservis Rychlý', admin_id),
  (car_id, cat_olej, '2022-11-20', 245000, 3400, 'Výměna oleje', NULL, 'Autoservis Kovář', admin_id);

  -- 2023
  INSERT INTO service_records (car_id, category_id, record_date, mileage, cost, description, notes, garage_name, created_by) VALUES
  (car_id, cat_znamka, '2023-01-05', 248000, 2300, 'Dálniční známka 2023', NULL, NULL, admin_id),
  (car_id, cat_pojisteni, '2023-03-01', 252000, 11200, 'Pojištění Generali', NULL, 'Generali', admin_id),
  (car_id, cat_prezuti, '2023-03-30', 254000, 700, 'Přezutí na letní', NULL, 'Pneuservis Rychlý', admin_id),
  (car_id, cat_stk, '2023-06-05', 260000, 800, 'STK - prošlo', 'Koroze na prazích - sledovat', 'STK Brno', admin_id),
  (car_id, cat_emise, '2023-06-05', 260000, 500, 'Emise OK', NULL, 'STK Brno', admin_id),
  (car_id, cat_olej, '2023-06-10', 261000, 3500, 'Výměna oleje + filtry', 'Motul 8100 X-cess 5W-40', 'Autoservis Kovář', admin_id),
  (car_id, cat_karoserie, '2023-07-20', 264000, 15000, 'Oprava koroze prahů + nástřik Dinitrol', NULL, 'Autolakovka Novák', admin_id),
  (car_id, cat_prezuti, '2023-10-20', 270000, 700, 'Přezutí na zimní', NULL, 'Pneuservis Rychlý', admin_id),
  (car_id, cat_olej, '2023-12-05', 275000, 3500, 'Výměna oleje', NULL, 'Autoservis Kovář', admin_id);

  -- 2024-2026
  INSERT INTO service_records (car_id, category_id, record_date, mileage, cost, description, notes, garage_name, created_by) VALUES
  (car_id, cat_znamka, '2024-01-08', 277000, 2300, 'Dálniční známka 2024', NULL, NULL, admin_id),
  (car_id, cat_pojisteni, '2024-03-01', 280000, 11800, 'Pojištění Generali', NULL, 'Generali', admin_id),
  (car_id, cat_oprava, '2024-04-15', 282000, 3500, 'Výměna předních tlumičů', 'Monroe Original', 'Auto Brož s.r.o.', admin_id),
  (car_id, cat_olej, '2024-06-01', 285000, 3600, 'Výměna oleje + filtry komplet', 'Motul 8100 X-cess 5W-40', 'Autoservis Kovář', admin_id),
  (car_id, cat_prezuti, '2024-10-18', 286000, 700, 'Přezutí na zimní', NULL, 'Pneuservis Rychlý', admin_id),
  (car_id, cat_znamka, '2025-01-06', 286500, 2300, 'Dálniční známka 2025', NULL, NULL, admin_id),
  (car_id, cat_pojisteni, '2025-03-01', 287000, 12200, 'Pojištění Generali', NULL, 'Generali', admin_id),
  (car_id, cat_olej, '2025-11-15', 287500, 3600, 'Výměna oleje', NULL, 'Autoservis Kovář', admin_id);

  -- =============================================
  -- FUEL RECORDS (~100 tankování over 10 years)
  -- Diesel avg 8.5 l/100km, tank 80l, ~940km range
  -- =============================================
  INSERT INTO fuel_records (car_id, record_date, mileage, liters, price_per_liter, total_cost, fuel_type, station_name, is_full_tank, notes, created_by) VALUES
  -- 2016
  (car_id, '2016-02-10', 46800, 72.5, 26.90, 1950, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2016-03-15', 47700, 68.2, 27.10, 1848, 'nafta', 'OMV Brno', true, NULL, admin_id),
  (car_id, '2016-04-22', 49400, 73.1, 27.50, 2010, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2016-05-28', 50300, 65.8, 28.20, 1856, 'nafta', 'MOL', true, NULL, admin_id),
  (car_id, '2016-07-05', 51800, 71.4, 28.50, 2035, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2016-08-12', 53200, 74.2, 27.80, 2063, 'nafta', 'OMV Brno', true, NULL, admin_id),
  (car_id, '2016-09-18', 54500, 68.9, 27.90, 1922, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2016-10-15', 56000, 72.0, 28.30, 2038, 'nafta', 'Benzina', true, NULL, admin_id),
  (car_id, '2016-11-20', 57800, 75.5, 28.90, 2182, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2016-12-28', 59500, 70.1, 29.10, 2040, 'nafta', 'OMV Brno', true, NULL, admin_id),
  -- 2017
  (car_id, '2017-01-25', 61200, 72.8, 29.50, 2148, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2017-02-28', 63000, 74.1, 29.20, 2164, 'nafta', 'Benzina', true, NULL, admin_id),
  (car_id, '2017-04-08', 65000, 73.5, 29.80, 2190, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2017-05-15', 67200, 72.0, 29.50, 2124, 'nafta', 'OMV Brno', true, NULL, admin_id),
  (car_id, '2017-06-20', 69000, 68.4, 30.10, 2059, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2017-07-28', 71200, 74.8, 29.70, 2222, 'nafta', 'MOL', true, NULL, admin_id),
  (car_id, '2017-09-02', 73500, 73.2, 29.90, 2189, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2017-10-08', 75800, 75.0, 30.20, 2265, 'nafta', 'Benzina', true, '[ADITIVUM: Liqui Moly DPF čistič]', admin_id),
  (car_id, '2017-11-12', 78000, 71.6, 30.50, 2184, 'nafta', 'OMV Brno', true, NULL, admin_id),
  (car_id, '2017-12-18', 80000, 73.8, 30.10, 2221, 'nafta', 'Shell Brno', true, NULL, admin_id),
  -- 2018
  (car_id, '2018-01-22', 82000, 74.5, 30.80, 2295, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2018-02-25', 84200, 72.1, 30.50, 2199, 'nafta', 'Benzina', true, NULL, admin_id),
  (car_id, '2018-04-05', 86500, 75.2, 31.20, 2346, 'nafta', 'OMV Brno', true, NULL, admin_id),
  (car_id, '2018-05-10', 88800, 71.8, 32.10, 2305, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2018-06-15', 91200, 74.0, 32.50, 2405, 'nafta', 'MOL', true, NULL, admin_id),
  (car_id, '2018-07-22', 93500, 72.5, 32.80, 2378, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2018-08-28', 96000, 75.8, 33.10, 2509, 'nafta', 'OMV Brno', true, NULL, admin_id),
  (car_id, '2018-09-30', 98200, 70.2, 33.50, 2352, 'nafta', 'Benzina', true, NULL, admin_id),
  (car_id, '2018-11-05', 100500, 73.6, 32.90, 2421, 'nafta', 'Shell Brno', true, '[ADITIVUM: Ceratec]', admin_id),
  (car_id, '2018-12-10', 102800, 74.1, 32.20, 2386, 'nafta', 'OMV Brno', true, NULL, admin_id),
  -- 2019
  (car_id, '2019-01-18', 105000, 72.8, 31.80, 2315, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2019-02-22', 107200, 71.5, 31.50, 2252, 'nafta', 'Benzina', true, NULL, admin_id),
  (car_id, '2019-04-02', 109800, 75.0, 32.00, 2400, 'nafta', 'OMV Brno', true, NULL, admin_id),
  (car_id, '2019-05-08', 112000, 72.2, 32.80, 2368, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2019-06-15', 114500, 74.8, 32.50, 2431, 'nafta', 'MOL', true, NULL, admin_id),
  (car_id, '2019-07-20', 117000, 73.1, 32.90, 2405, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2019-08-25', 119500, 75.5, 32.20, 2431, 'nafta', 'Benzina', true, NULL, admin_id),
  (car_id, '2019-10-01', 122000, 72.0, 32.80, 2362, 'nafta', 'OMV Brno', true, NULL, admin_id),
  (car_id, '2019-11-05', 124500, 74.2, 33.10, 2456, 'nafta', 'Shell Brno', true, '[ADITIVUM: Liqui Moly DPF čistič]', admin_id),
  (car_id, '2019-12-12', 127000, 73.8, 32.50, 2399, 'nafta', 'OMV Brno', true, NULL, admin_id),
  -- 2020
  (car_id, '2020-01-20', 129500, 72.5, 32.80, 2378, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2020-03-05', 131000, 45.2, 30.50, 1379, 'nafta', 'Benzina', false, 'Částečné - covid', admin_id),
  (car_id, '2020-05-15', 133000, 74.0, 28.50, 2109, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2020-06-20', 135500, 73.2, 29.10, 2130, 'nafta', 'OMV Brno', true, NULL, admin_id),
  (car_id, '2020-07-28', 138000, 75.1, 29.80, 2238, 'nafta', 'MOL', true, NULL, admin_id),
  (car_id, '2020-09-02', 140500, 71.8, 30.20, 2168, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2020-10-08', 143000, 74.5, 30.50, 2272, 'nafta', 'Benzina', true, NULL, admin_id),
  (car_id, '2020-11-15', 145500, 73.0, 29.90, 2183, 'nafta', 'OMV Brno', true, NULL, admin_id),
  (car_id, '2020-12-20', 148000, 72.8, 29.50, 2148, 'nafta', 'Shell Brno', true, NULL, admin_id),
  -- 2021
  (car_id, '2021-01-25', 150500, 74.2, 30.10, 2233, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2021-03-02', 153000, 72.5, 31.20, 2262, 'nafta', 'Benzina', true, NULL, admin_id),
  (car_id, '2021-04-10', 155500, 75.0, 32.50, 2438, 'nafta', 'OMV Brno', true, NULL, admin_id),
  (car_id, '2021-05-18', 158000, 73.8, 33.80, 2494, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2021-06-22', 160500, 71.2, 34.20, 2435, 'nafta', 'MOL', true, NULL, admin_id),
  (car_id, '2021-08-01', 163000, 74.5, 34.50, 2570, 'nafta', 'Shell Brno', true, '[ADITIVUM: Ceratec]', admin_id),
  (car_id, '2021-09-08', 165500, 73.0, 34.80, 2540, 'nafta', 'Benzina', true, NULL, admin_id),
  (car_id, '2021-10-15', 168000, 75.2, 35.20, 2647, 'nafta', 'OMV Brno', true, NULL, admin_id),
  (car_id, '2021-11-20', 170500, 72.8, 36.10, 2628, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2021-12-28', 173000, 74.0, 36.50, 2701, 'nafta', 'OMV Brno', true, NULL, admin_id),
  -- 2022
  (car_id, '2022-01-30', 175500, 73.5, 37.20, 2734, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2022-03-08', 178000, 72.0, 42.50, 3060, 'nafta', 'Benzina', true, NULL, admin_id),
  (car_id, '2022-04-12', 180500, 74.8, 45.80, 3426, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2022-05-18', 183000, 71.5, 47.20, 3375, 'nafta', 'OMV Brno', true, NULL, admin_id),
  (car_id, '2022-06-25', 185500, 75.0, 48.50, 3638, 'nafta', 'MOL', true, NULL, admin_id),
  (car_id, '2022-08-02', 188000, 73.2, 46.80, 3426, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2022-09-10', 190500, 74.5, 44.50, 3315, 'nafta', 'Benzina', true, '[ADITIVUM: Liqui Moly DPF čistič]', admin_id),
  (car_id, '2022-10-18', 193000, 72.8, 43.20, 3145, 'nafta', 'OMV Brno', true, NULL, admin_id),
  (car_id, '2022-11-22', 195500, 75.2, 41.80, 3143, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2022-12-28', 198000, 73.0, 40.50, 2957, 'nafta', 'OMV Brno', true, NULL, admin_id),
  -- 2023
  (car_id, '2023-02-05', 200500, 74.5, 39.80, 2965, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2023-03-12', 203000, 72.2, 39.20, 2830, 'nafta', 'Benzina', true, NULL, admin_id),
  (car_id, '2023-04-18', 205500, 75.0, 38.50, 2888, 'nafta', 'OMV Brno', true, NULL, admin_id),
  (car_id, '2023-05-25', 208000, 73.8, 38.80, 2863, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2023-07-02', 210500, 71.5, 38.20, 2731, 'nafta', 'MOL', true, NULL, admin_id),
  (car_id, '2023-08-08', 213000, 74.2, 37.90, 2812, 'nafta', 'Shell Brno', true, '[ADITIVUM: Ceratec]', admin_id),
  (car_id, '2023-09-15', 215500, 73.0, 38.50, 2811, 'nafta', 'Benzina', true, NULL, admin_id),
  (car_id, '2023-10-22', 218000, 75.5, 38.10, 2878, 'nafta', 'OMV Brno', true, NULL, admin_id),
  (car_id, '2023-11-28', 220500, 72.8, 37.80, 2752, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2023-12-30', 223000, 74.0, 37.50, 2775, 'nafta', 'OMV Brno', true, NULL, admin_id),
  -- 2024
  (car_id, '2024-02-05', 225500, 73.5, 37.20, 2734, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2024-03-12', 228000, 72.0, 37.80, 2722, 'nafta', 'Benzina', true, NULL, admin_id),
  (car_id, '2024-04-18', 230500, 74.8, 37.50, 2805, 'nafta', 'OMV Brno', true, NULL, admin_id),
  (car_id, '2024-05-25', 233000, 71.5, 38.20, 2731, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2024-07-02', 235500, 75.0, 37.90, 2843, 'nafta', 'MOL', true, NULL, admin_id),
  (car_id, '2024-08-08', 238000, 73.2, 38.50, 2818, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2024-09-15', 240500, 74.5, 38.10, 2838, 'nafta', 'Benzina', true, '[ADITIVUM: Liqui Moly DPF čistič]', admin_id),
  (car_id, '2024-10-22', 243000, 72.8, 37.80, 2752, 'nafta', 'OMV Brno', true, NULL, admin_id),
  (car_id, '2024-11-28', 245500, 75.2, 37.50, 2820, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2024-12-30', 248000, 73.0, 37.20, 2716, 'nafta', 'OMV Brno', true, NULL, admin_id),
  -- 2025-2026
  (car_id, '2025-02-05', 250500, 74.5, 37.80, 2816, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2025-03-12', 253000, 72.0, 38.20, 2750, 'nafta', 'Benzina', true, NULL, admin_id),
  (car_id, '2025-05-01', 256000, 75.0, 38.50, 2888, 'nafta', 'OMV Brno', true, NULL, admin_id),
  (car_id, '2025-06-15', 259000, 73.8, 38.10, 2812, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2025-08-01', 262000, 74.2, 37.90, 2812, 'nafta', 'MOL', true, NULL, admin_id),
  (car_id, '2025-09-15', 265000, 73.5, 38.50, 2830, 'nafta', 'Shell Brno', true, NULL, admin_id),
  (car_id, '2025-11-01', 268000, 72.8, 38.20, 2781, 'nafta', 'Benzina', true, NULL, admin_id),
  (car_id, '2026-01-10', 271000, 75.0, 38.80, 2910, 'nafta', 'OMV Brno', true, NULL, admin_id),
  (car_id, '2026-02-15', 274000, 73.2, 38.50, 2818, 'nafta', 'Shell Brno', true, '[ADITIVUM: Ceratec]', admin_id),
  (car_id, '2026-03-05', 277000, 74.5, 38.90, 2898, 'nafta', 'OMV Brno', true, NULL, admin_id);

  -- =============================================
  -- DOCUMENTS
  -- =============================================
  INSERT INTO documents (car_id, name, doc_type, external_url, valid_from, valid_until, notes, uploaded_by) VALUES
  (car_id, 'Technický průkaz', 'registration', NULL, '2016-01-15', NULL, 'Velký TP uložen doma v trezoru', admin_id),
  (car_id, 'Pojistka Allianz 2016-2020', 'insurance', 'https://example.com/pojistka-allianz.pdf', '2016-03-01', '2020-03-01', 'Povinné ručení + havarijní', admin_id),
  (car_id, 'Pojistka Generali 2021-2025', 'insurance', 'https://example.com/pojistka-generali.pdf', '2021-03-01', '2025-03-01', 'Povinné ručení + havarijní', admin_id),
  (car_id, 'STK protokol 2017', 'stk', NULL, '2017-06-12', '2019-06-12', 'Bez závad', admin_id),
  (car_id, 'STK protokol 2019', 'stk', NULL, '2019-06-10', '2021-06-10', 'Drobná závada: kryt mlhovky', admin_id),
  (car_id, 'STK protokol 2021', 'stk', NULL, '2021-06-08', '2023-06-08', 'Bez závad', admin_id),
  (car_id, 'STK protokol 2023', 'stk', NULL, '2023-06-05', '2025-06-05', 'Koroze prahů - opraveno', admin_id),
  (car_id, 'Faktura - spojka + setrvačník 2022', 'receipt', 'https://example.com/faktura-spojka.pdf', '2022-05-20', NULL, 'Auto Brož, 12 500 Kč', admin_id),
  (car_id, 'Faktura - koroze prahů 2023', 'receipt', NULL, '2023-07-20', NULL, 'Autolakovka Novák, 15 000 Kč', admin_id),
  (car_id, 'Servisní knížka (sken)', 'other', 'https://example.com/servisni-knizka.pdf', NULL, NULL, 'Naskenovaná originální servisní knížka', admin_id),
  (car_id, 'Kupní smlouva', 'other', NULL, '2016-01-15', NULL, 'Originál v trezoru', admin_id);

  -- =============================================
  -- REMINDERS
  -- =============================================
  INSERT INTO reminders (car_id, reminder_type, title, due_date, due_mileage, repeat_months, repeat_km, is_active, notify_days_before, created_by) VALUES
  (car_id, 'stk', 'STK', '2025-06-05', NULL, 24, NULL, true, 30, admin_id),
  (car_id, 'emissions', 'Emise', '2025-06-05', NULL, 24, NULL, true, 30, admin_id),
  (car_id, 'oil_change', 'Výměna oleje', NULL, 302500, 6, 15000, true, 14, admin_id),
  (car_id, 'insurance', 'Pojištění Generali', '2026-03-01', NULL, 12, NULL, true, 30, admin_id),
  (car_id, 'highway_sticker', 'Dálniční známka', '2025-12-31', NULL, 12, NULL, true, 30, admin_id),
  (car_id, 'tire_swap', 'Přezutí na letní pneu', '2026-03-25', NULL, 6, NULL, true, 14, admin_id),
  (car_id, 'custom', 'Kontrola brzdové kapaliny', '2026-06-01', NULL, 24, NULL, true, 14, admin_id),
  (car_id, 'custom', 'DPF regenerace / aditivum', NULL, 295000, NULL, 30000, true, 7, admin_id);

  -- Update current mileage to match latest fuel record
  UPDATE cars SET current_mileage = 287500 WHERE id = car_id;

END $$;
