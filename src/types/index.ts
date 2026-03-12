export type FuelType = 'petrol' | 'diesel' | 'lpg' | 'cng' | 'electric' | 'hybrid' | 'plugin_hybrid';

export type ReminderType = 'stk' | 'oil_change' | 'insurance' | 'highway_sticker' | 'tire_swap' | 'emissions' | 'custom';

export interface Car {
  id: string;
  name: string;
  license_plate: string | null;
  vin: string | null;
  make: string | null;
  model: string | null;
  year: number | null;
  engine: string | null;
  fuel_type: FuelType | null;
  tank_size: number | null;
  color: string | null;
  photo_url: string | null;
  initial_mileage: number;
  current_mileage: number;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface CarUser {
  car_id: string;
  user_id: string;
  role: 'owner' | 'editor' | 'viewer';
  created_at: string;
  user_profile?: UserProfile;
}

export interface UserProfile {
  id: string;
  display_name: string;
  is_admin: boolean;
  created_at: string;
  updated_at: string;
}

export interface ServiceCategory {
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
  sort_order: number;
  is_system: boolean;
}

export interface ServiceRecord {
  id: string;
  car_id: string;
  category_id: string | null;
  record_date: string;
  mileage: number | null;
  cost: number | null;
  description: string | null;
  notes: string | null;
  garage_name: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  category?: ServiceCategory;
}

export interface FuelRecord {
  id: string;
  car_id: string;
  record_date: string;
  mileage: number;
  liters: number;
  price_per_liter: number;
  total_cost: number;
  fuel_type: string | null;
  station_name: string | null;
  is_full_tank: boolean;
  notes: string | null;
  created_by: string;
  created_at: string;
}

export interface CarDocument {
  id: string;
  car_id: string;
  name: string;
  doc_type: 'stk' | 'insurance' | 'registration' | 'receipt' | 'other';
  file_path: string | null;
  external_url: string | null;
  valid_from: string | null;
  valid_until: string | null;
  notes: string | null;
  uploaded_by: string;
  created_at: string;
}

export interface Reminder {
  id: string;
  car_id: string;
  reminder_type: ReminderType;
  title: string;
  due_date: string | null;
  due_mileage: number | null;
  repeat_months: number | null;
  repeat_km: number | null;
  is_active: boolean;
  last_completed_at: string | null;
  notify_days_before: number;
  created_by: string;
  created_at: string;
  updated_at: string;
}

/** Context passed from Layout to child routes via Outlet */
export interface LayoutContext {
  selectedCarId: string | null;
  selectedCar: Car | null;
  cars: Car[];
  refreshCars: () => void;
}

export interface DashboardStats {
  totalCost: number;
  totalFuelCost: number;
  totalServiceCost: number;
  avgConsumption: number;
  totalDistance: number;
  recordCount: number;
}
