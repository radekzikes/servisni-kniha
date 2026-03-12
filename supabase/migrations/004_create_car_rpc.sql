-- RPC function to create a car and assign the creator as owner atomically.
-- This avoids RLS issues with the two-step insert (cars + car_users).
CREATE OR REPLACE FUNCTION public.create_car_with_owner(
  p_name TEXT,
  p_license_plate TEXT DEFAULT NULL,
  p_vin TEXT DEFAULT NULL,
  p_make TEXT DEFAULT NULL,
  p_model TEXT DEFAULT NULL,
  p_year INTEGER DEFAULT NULL,
  p_engine TEXT DEFAULT NULL,
  p_fuel_type TEXT DEFAULT NULL,
  p_tank_size INTEGER DEFAULT NULL,
  p_color TEXT DEFAULT NULL,
  p_initial_mileage INTEGER DEFAULT 0,
  p_photo_url TEXT DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
  new_car public.cars;
BEGIN
  -- Insert the car
  INSERT INTO public.cars (
    name, license_plate, vin, make, model, year, engine,
    fuel_type, tank_size, color, initial_mileage, current_mileage,
    photo_url, created_by
  ) VALUES (
    p_name, p_license_plate, p_vin, p_make, p_model, p_year, p_engine,
    p_fuel_type, p_tank_size, p_color, p_initial_mileage, p_initial_mileage,
    p_photo_url, auth.uid()
  )
  RETURNING * INTO new_car;

  -- Assign creator as owner
  INSERT INTO public.car_users (car_id, user_id, role)
  VALUES (new_car.id, auth.uid(), 'owner');

  RETURN row_to_json(new_car);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
