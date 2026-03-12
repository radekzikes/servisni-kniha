-- ============================================================
-- Servisní Kniha - Initial Schema
-- ============================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- TABLES
-- ============================================================

-- user_profiles (extends auth.users)
CREATE TABLE public.user_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    display_name TEXT NOT NULL,
    is_admin BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- cars
CREATE TABLE public.cars (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    license_plate TEXT,
    vin TEXT,
    make TEXT,
    model TEXT,
    year INT,
    engine TEXT,
    fuel_type TEXT CHECK (fuel_type IN ('petrol', 'diesel', 'lpg', 'cng', 'electric', 'hybrid', 'plugin_hybrid')),
    color TEXT,
    photo_url TEXT,
    initial_mileage INT NOT NULL DEFAULT 0,
    current_mileage INT NOT NULL DEFAULT 0,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- car_users (sharing / access control)
CREATE TABLE public.car_users (
    car_id UUID NOT NULL REFERENCES public.cars(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'editor' CHECK (role IN ('owner', 'editor', 'viewer')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (car_id, user_id)
);

-- service_categories
CREATE TABLE public.service_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    icon TEXT,
    color TEXT,
    sort_order INT NOT NULL DEFAULT 0,
    is_system BOOLEAN NOT NULL DEFAULT TRUE,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

-- service_records
CREATE TABLE public.service_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    car_id UUID NOT NULL REFERENCES public.cars(id) ON DELETE CASCADE,
    category_id UUID REFERENCES public.service_categories(id) ON DELETE SET NULL,
    record_date DATE NOT NULL,
    mileage INT,
    cost NUMERIC(10, 2),
    description TEXT,
    notes TEXT,
    garage_name TEXT,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- fuel_records
CREATE TABLE public.fuel_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    car_id UUID NOT NULL REFERENCES public.cars(id) ON DELETE CASCADE,
    record_date DATE NOT NULL,
    mileage INT NOT NULL,
    liters NUMERIC(8, 2) NOT NULL,
    price_per_liter NUMERIC(6, 2) NOT NULL,
    total_cost NUMERIC(10, 2) NOT NULL,
    fuel_type TEXT,
    station_name TEXT,
    is_full_tank BOOLEAN NOT NULL DEFAULT TRUE,
    notes TEXT,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- documents
CREATE TABLE public.documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    car_id UUID NOT NULL REFERENCES public.cars(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    doc_type TEXT CHECK (doc_type IN ('stk', 'insurance', 'registration', 'receipt', 'other')),
    file_path TEXT,
    external_url TEXT,
    valid_from DATE,
    valid_until DATE,
    notes TEXT,
    uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- reminders
CREATE TABLE public.reminders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    car_id UUID NOT NULL REFERENCES public.cars(id) ON DELETE CASCADE,
    reminder_type TEXT NOT NULL CHECK (reminder_type IN ('stk', 'oil_change', 'insurance', 'highway_sticker', 'tire_swap', 'emissions', 'custom')),
    title TEXT NOT NULL,
    due_date DATE,
    due_mileage INT,
    repeat_months INT,
    repeat_km INT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_completed_at TIMESTAMPTZ,
    notify_days_before INT NOT NULL DEFAULT 30,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- INDEXES
-- ============================================================

-- car_users
CREATE INDEX idx_car_users_user_id ON public.car_users(user_id);
CREATE INDEX idx_car_users_car_id ON public.car_users(car_id);

-- service_records
CREATE INDEX idx_service_records_car_id ON public.service_records(car_id);
CREATE INDEX idx_service_records_record_date ON public.service_records(record_date DESC);
CREATE INDEX idx_service_records_category_id ON public.service_records(category_id);

-- fuel_records
CREATE INDEX idx_fuel_records_car_id ON public.fuel_records(car_id);
CREATE INDEX idx_fuel_records_record_date ON public.fuel_records(record_date DESC);

-- documents
CREATE INDEX idx_documents_car_id ON public.documents(car_id);
CREATE INDEX idx_documents_valid_until ON public.documents(valid_until);

-- reminders
CREATE INDEX idx_reminders_car_id ON public.reminders(car_id);
CREATE INDEX idx_reminders_due_date ON public.reminders(due_date);
CREATE INDEX idx_reminders_is_active ON public.reminders(is_active) WHERE is_active = TRUE;

-- cars
CREATE INDEX idx_cars_created_by ON public.cars(created_by);

-- ============================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================

-- Generic updated_at trigger function
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at triggers
CREATE TRIGGER set_updated_at_user_profiles
    BEFORE UPDATE ON public.user_profiles
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_updated_at_cars
    BEFORE UPDATE ON public.cars
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_updated_at_service_records
    BEFORE UPDATE ON public.service_records
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_updated_at_reminders
    BEFORE UPDATE ON public.reminders
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Auto-update cars.current_mileage from service_records
CREATE OR REPLACE FUNCTION public.update_car_mileage_from_service()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.mileage IS NOT NULL THEN
        UPDATE public.cars
        SET current_mileage = GREATEST(current_mileage, NEW.mileage)
        WHERE id = NEW.car_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_mileage_on_service_insert
    AFTER INSERT OR UPDATE ON public.service_records
    FOR EACH ROW EXECUTE FUNCTION public.update_car_mileage_from_service();

-- Auto-update cars.current_mileage from fuel_records
CREATE OR REPLACE FUNCTION public.update_car_mileage_from_fuel()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.cars
    SET current_mileage = GREATEST(current_mileage, NEW.mileage)
    WHERE id = NEW.car_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_mileage_on_fuel_insert
    AFTER INSERT OR UPDATE ON public.fuel_records
    FOR EACH ROW EXECUTE FUNCTION public.update_car_mileage_from_fuel();

-- Auto-create user_profile on auth.users insert
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.user_profiles (id, display_name)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data ->> 'display_name', NEW.email, 'Uživatel')
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- SEED: Default service categories
-- ============================================================

INSERT INTO public.service_categories (id, name, icon, color, sort_order, is_system) VALUES
    (uuid_generate_v4(), 'Výměna oleje', 'Droplets', '#f59e0b', 1, TRUE),
    (uuid_generate_v4(), 'Výměna filtrů', 'Filter', '#8b5cf6', 2, TRUE),
    (uuid_generate_v4(), 'Pneumatiky - nákup', 'Circle', '#3b82f6', 3, TRUE),
    (uuid_generate_v4(), 'Přezutí pneumatik', 'RefreshCw', '#06b6d4', 4, TRUE),
    (uuid_generate_v4(), 'STK', 'ClipboardCheck', '#10b981', 5, TRUE),
    (uuid_generate_v4(), 'Emise', 'Wind', '#6366f1', 6, TRUE),
    (uuid_generate_v4(), 'Pojištění', 'Shield', '#ec4899', 7, TRUE),
    (uuid_generate_v4(), 'Dálniční známka', 'Ticket', '#f97316', 8, TRUE),
    (uuid_generate_v4(), 'Oprava', 'Wrench', '#ef4444', 9, TRUE),
    (uuid_generate_v4(), 'Porucha', 'AlertTriangle', '#dc2626', 10, TRUE),
    (uuid_generate_v4(), 'Karoserie/lak', 'Paintbrush', '#a855f7', 11, TRUE),
    (uuid_generate_v4(), 'DPF aditivum', 'Flame', '#78716c', 12, TRUE),
    (uuid_generate_v4(), 'Brzdové destičky', 'Disc', '#64748b', 13, TRUE),
    (uuid_generate_v4(), 'Baterie/akumulátor', 'Battery', '#eab308', 14, TRUE),
    (uuid_generate_v4(), 'Jiné', 'MoreHorizontal', '#9ca3af', 99, TRUE);
