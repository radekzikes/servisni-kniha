-- Shared places table: garages and fuel stations shared across all users
CREATE TABLE IF NOT EXISTS public.places (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  place_type TEXT NOT NULL CHECK (place_type IN ('garage', 'station')),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(name, place_type)
);

ALTER TABLE public.places ENABLE ROW LEVEL SECURITY;

-- All authenticated users can read all places
CREATE POLICY "places_select_all" ON public.places FOR SELECT
  TO authenticated USING (TRUE);

-- All authenticated users can insert new places
CREATE POLICY "places_insert_authenticated" ON public.places FOR INSERT
  TO authenticated WITH CHECK (auth.uid() IS NOT NULL);

-- Seed existing garages and stations from current records
INSERT INTO public.places (name, place_type)
SELECT DISTINCT garage_name, 'garage'
FROM public.service_records
WHERE garage_name IS NOT NULL AND garage_name != ''
ON CONFLICT (name, place_type) DO NOTHING;

INSERT INTO public.places (name, place_type)
SELECT DISTINCT station_name, 'station'
FROM public.fuel_records
WHERE station_name IS NOT NULL AND station_name != ''
ON CONFLICT (name, place_type) DO NOTHING;
