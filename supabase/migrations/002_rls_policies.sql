-- ============================================================
-- Servisní Kniha - Row Level Security Policies
-- ============================================================

-- ============================================================
-- HELPER FUNCTIONS
-- ============================================================

-- Check if a user has any access to a car
CREATE OR REPLACE FUNCTION public.user_has_car_access(p_car_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1
        FROM public.car_users
        WHERE car_id = p_car_id
          AND user_id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Check if a user can edit a car (owner or editor role)
CREATE OR REPLACE FUNCTION public.user_can_edit_car(p_car_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1
        FROM public.car_users
        WHERE car_id = p_car_id
          AND user_id = auth.uid()
          AND role IN ('owner', 'editor')
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Check if the current user is an admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1
        FROM public.user_profiles
        WHERE id = auth.uid()
          AND is_admin = TRUE
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ============================================================
-- ENABLE RLS ON ALL TABLES
-- ============================================================

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cars ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.car_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fuel_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- user_profiles POLICIES
-- ============================================================

-- Users can read their own profile
CREATE POLICY "user_profiles_select_own"
    ON public.user_profiles FOR SELECT
    TO authenticated
    USING (id = auth.uid() OR public.is_admin());

-- Users can update their own profile
CREATE POLICY "user_profiles_update_own"
    ON public.user_profiles FOR UPDATE
    TO authenticated
    USING (id = auth.uid())
    WITH CHECK (id = auth.uid());

-- Admins can update any profile
CREATE POLICY "user_profiles_update_admin"
    ON public.user_profiles FOR UPDATE
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Admins can insert profiles (for creating users)
CREATE POLICY "user_profiles_insert_admin"
    ON public.user_profiles FOR INSERT
    TO authenticated
    WITH CHECK (public.is_admin() OR id = auth.uid());

-- ============================================================
-- cars POLICIES
-- ============================================================

-- Users can see cars they have access to
CREATE POLICY "cars_select_access"
    ON public.cars FOR SELECT
    TO authenticated
    USING (public.user_has_car_access(id) OR public.is_admin());

-- Authenticated users can insert cars
CREATE POLICY "cars_insert_authenticated"
    ON public.cars FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() IS NOT NULL);

-- Users with edit access can update cars
CREATE POLICY "cars_update_editor"
    ON public.cars FOR UPDATE
    TO authenticated
    USING (public.user_can_edit_car(id) OR public.is_admin())
    WITH CHECK (public.user_can_edit_car(id) OR public.is_admin());

-- Car owners and admins can delete cars
CREATE POLICY "cars_delete_owner"
    ON public.cars FOR DELETE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.car_users
            WHERE car_id = cars.id
              AND user_id = auth.uid()
              AND role = 'owner'
        )
        OR public.is_admin()
    );

-- ============================================================
-- car_users POLICIES
-- ============================================================

-- Users can see car_users for cars they have access to
CREATE POLICY "car_users_select_access"
    ON public.car_users FOR SELECT
    TO authenticated
    USING (public.user_has_car_access(car_id) OR public.is_admin());

-- Car owners and admins can manage car_users
CREATE POLICY "car_users_insert_owner"
    ON public.car_users FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.car_users cu
            WHERE cu.car_id = car_users.car_id
              AND cu.user_id = auth.uid()
              AND cu.role = 'owner'
        )
        OR public.is_admin()
        -- Allow the car creator to add themselves as owner
        OR (user_id = auth.uid() AND role = 'owner')
    );

CREATE POLICY "car_users_update_owner"
    ON public.car_users FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.car_users cu
            WHERE cu.car_id = car_users.car_id
              AND cu.user_id = auth.uid()
              AND cu.role = 'owner'
        )
        OR public.is_admin()
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.car_users cu
            WHERE cu.car_id = car_users.car_id
              AND cu.user_id = auth.uid()
              AND cu.role = 'owner'
        )
        OR public.is_admin()
    );

CREATE POLICY "car_users_delete_owner"
    ON public.car_users FOR DELETE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.car_users cu
            WHERE cu.car_id = car_users.car_id
              AND cu.user_id = auth.uid()
              AND cu.role = 'owner'
        )
        OR public.is_admin()
        -- Users can remove themselves
        OR user_id = auth.uid()
    );

-- ============================================================
-- service_categories POLICIES
-- ============================================================

-- All authenticated users can read categories
CREATE POLICY "service_categories_select_all"
    ON public.service_categories FOR SELECT
    TO authenticated
    USING (TRUE);

-- Only admins can insert categories
CREATE POLICY "service_categories_insert_admin"
    ON public.service_categories FOR INSERT
    TO authenticated
    WITH CHECK (public.is_admin());

-- Only admins can update categories
CREATE POLICY "service_categories_update_admin"
    ON public.service_categories FOR UPDATE
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Only admins can delete categories
CREATE POLICY "service_categories_delete_admin"
    ON public.service_categories FOR DELETE
    TO authenticated
    USING (public.is_admin());

-- ============================================================
-- service_records POLICIES
-- ============================================================

CREATE POLICY "service_records_select_access"
    ON public.service_records FOR SELECT
    TO authenticated
    USING (public.user_has_car_access(car_id) OR public.is_admin());

CREATE POLICY "service_records_insert_editor"
    ON public.service_records FOR INSERT
    TO authenticated
    WITH CHECK (public.user_can_edit_car(car_id) OR public.is_admin());

CREATE POLICY "service_records_update_editor"
    ON public.service_records FOR UPDATE
    TO authenticated
    USING (public.user_can_edit_car(car_id) OR public.is_admin())
    WITH CHECK (public.user_can_edit_car(car_id) OR public.is_admin());

CREATE POLICY "service_records_delete_editor"
    ON public.service_records FOR DELETE
    TO authenticated
    USING (public.user_can_edit_car(car_id) OR public.is_admin());

-- ============================================================
-- fuel_records POLICIES
-- ============================================================

CREATE POLICY "fuel_records_select_access"
    ON public.fuel_records FOR SELECT
    TO authenticated
    USING (public.user_has_car_access(car_id) OR public.is_admin());

CREATE POLICY "fuel_records_insert_editor"
    ON public.fuel_records FOR INSERT
    TO authenticated
    WITH CHECK (public.user_can_edit_car(car_id) OR public.is_admin());

CREATE POLICY "fuel_records_update_editor"
    ON public.fuel_records FOR UPDATE
    TO authenticated
    USING (public.user_can_edit_car(car_id) OR public.is_admin())
    WITH CHECK (public.user_can_edit_car(car_id) OR public.is_admin());

CREATE POLICY "fuel_records_delete_editor"
    ON public.fuel_records FOR DELETE
    TO authenticated
    USING (public.user_can_edit_car(car_id) OR public.is_admin());

-- ============================================================
-- documents POLICIES
-- ============================================================

CREATE POLICY "documents_select_access"
    ON public.documents FOR SELECT
    TO authenticated
    USING (public.user_has_car_access(car_id) OR public.is_admin());

CREATE POLICY "documents_insert_editor"
    ON public.documents FOR INSERT
    TO authenticated
    WITH CHECK (public.user_can_edit_car(car_id) OR public.is_admin());

CREATE POLICY "documents_update_editor"
    ON public.documents FOR UPDATE
    TO authenticated
    USING (public.user_can_edit_car(car_id) OR public.is_admin())
    WITH CHECK (public.user_can_edit_car(car_id) OR public.is_admin());

CREATE POLICY "documents_delete_editor"
    ON public.documents FOR DELETE
    TO authenticated
    USING (public.user_can_edit_car(car_id) OR public.is_admin());

-- ============================================================
-- reminders POLICIES
-- ============================================================

CREATE POLICY "reminders_select_access"
    ON public.reminders FOR SELECT
    TO authenticated
    USING (public.user_has_car_access(car_id) OR public.is_admin());

CREATE POLICY "reminders_insert_editor"
    ON public.reminders FOR INSERT
    TO authenticated
    WITH CHECK (public.user_can_edit_car(car_id) OR public.is_admin());

CREATE POLICY "reminders_update_editor"
    ON public.reminders FOR UPDATE
    TO authenticated
    USING (public.user_can_edit_car(car_id) OR public.is_admin())
    WITH CHECK (public.user_can_edit_car(car_id) OR public.is_admin());

CREATE POLICY "reminders_delete_editor"
    ON public.reminders FOR DELETE
    TO authenticated
    USING (public.user_can_edit_car(car_id) OR public.is_admin());
