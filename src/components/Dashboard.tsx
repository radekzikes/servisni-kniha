import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  Banknote,
  Fuel,
  Wrench,
  Gauge,
  AlertCircle,
  Clock,
  Car as CarIcon,
  ChevronRight,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
} from 'recharts';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthContext';
import t from '../i18n/cs';
import type { Car, ServiceRecord, FuelRecord, Reminder, DashboardStats, LayoutContext } from '../types';
import { formatPrice, formatDate, formatConsumption, formatMileage, daysUntil, cn } from '../lib/utils';

interface TimelineItem {
  id: string;
  type: 'service' | 'fuel';
  date: string;
  description: string;
  cost: number;
}

interface MonthlyData {
  month: string;
  fuel: number;
  service: number;
}

interface ConsumptionData {
  date: string;
  consumption: number;
}

function StatCard({
  icon: Icon,
  label,
  value,
  color,
  onClick,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  color: string;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm text-left hover:border-gray-300 hover:shadow-md transition-all active:scale-[0.98] w-full"
    >
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs text-gray-500 truncate">{label}</div>
          <div className="text-lg font-bold text-gray-900 truncate">{value}</div>
        </div>
        {onClick && <ChevronRight className="w-4 h-4 text-gray-300 shrink-0" />}
      </div>
    </button>
  );
}

function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm animate-pulse">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 bg-gray-200 rounded-lg" />
        <div className="flex-1">
          <div className="h-3 w-20 bg-gray-200 rounded mb-2" />
          <div className="h-5 w-28 bg-gray-200 rounded" />
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { selectedCarId, selectedCar, cars } = useOutletContext<LayoutContext>();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [rawServices, setRawServices] = useState<ServiceRecord[]>([]);
  const [rawFuels, setRawFuels] = useState<FuelRecord[]>([]);
  const [consumptionData, setConsumptionData] = useState<ConsumptionData[]>([]);
  const [loading, setLoading] = useState(true);
  const [chartMonths, setChartMonths] = useState(6);

  useEffect(() => {
    if (!selectedCarId) {
      setLoading(false);
      return;
    }

    async function fetchDashboardData() {
      setLoading(true);

      try {
        // Fetch all data in parallel
        const [serviceRes, fuelRes, reminderRes] = await Promise.all([
          supabase
            .from('service_records')
            .select('*, category:service_categories(*)')
            .eq('car_id', selectedCarId!)
            .order('record_date', { ascending: false }),
          supabase
            .from('fuel_records')
            .select('*')
            .eq('car_id', selectedCarId!)
            .order('record_date', { ascending: false }),
          supabase
            .from('reminders')
            .select('*')
            .eq('car_id', selectedCarId!)
            .eq('is_active', true)
            .order('due_date', { ascending: true }),
        ]);

        const services: ServiceRecord[] = serviceRes.data || [];
        const fuels: FuelRecord[] = fuelRes.data || [];
        const remindersData: Reminder[] = reminderRes.data || [];

        setRawServices(services);
        setRawFuels(fuels);

        // Calculate stats
        const totalServiceCost = services.reduce((sum, s) => sum + (s.cost || 0), 0);
        const totalFuelCost = fuels.reduce((sum, f) => sum + f.total_cost, 0);

        // Calculate average consumption from full-tank fill-ups
        let avgConsumption = 0;
        const fullTankFills = fuels.filter((f) => f.is_full_tank);
        if (fullTankFills.length >= 2) {
          let totalLiters = 0;
          let totalKm = 0;
          for (let i = 0; i < fullTankFills.length - 1; i++) {
            totalLiters += fullTankFills[i].liters;
            totalKm += fullTankFills[i].mileage - fullTankFills[i + 1].mileage;
          }
          if (totalKm > 0) {
            avgConsumption = (totalLiters / totalKm) * 100;
          }
        }

        setStats({
          totalCost: totalServiceCost + totalFuelCost,
          totalFuelCost,
          totalServiceCost,
          avgConsumption,
          totalDistance: selectedCar ? selectedCar.current_mileage - selectedCar.initial_mileage : 0,
          recordCount: services.length + fuels.length,
        });

        setReminders(remindersData);

        // Build timeline (last 5 combined items)
        const timelineItems: TimelineItem[] = [
          ...services.slice(0, 10).map((s) => ({
            id: s.id,
            type: 'service' as const,
            date: s.record_date,
            description: s.description || s.category?.name || 'Servis',
            cost: s.cost || 0,
          })),
          ...fuels.slice(0, 10).map((f) => ({
            id: f.id,
            type: 'fuel' as const,
            date: f.record_date,
            description: `Tankování${f.station_name ? ` - ${f.station_name}` : ''} (${f.liters} l)`,
            cost: f.total_cost,
          })),
        ];
        timelineItems.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        setTimeline(timelineItems.slice(0, 5));

        // Consumption chart data (last 10 fill-ups)
        const consumptionPoints: ConsumptionData[] = [];
        for (let i = 0; i < fullTankFills.length - 1 && i < 10; i++) {
          const km = fullTankFills[i].mileage - fullTankFills[i + 1].mileage;
          if (km > 0) {
            consumptionPoints.push({
              date: formatDate(fullTankFills[i].record_date),
              consumption: Math.round(((fullTankFills[i].liters / km) * 100) * 10) / 10,
            });
          }
        }
        consumptionPoints.reverse();
        setConsumptionData(consumptionPoints);
      } catch (err) {
        console.error('Dashboard fetch error:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
  }, [selectedCarId, selectedCar]);

  // Compute monthly chart data from raw records (no refetch needed)
  const monthlyData = useMemo(() => {
    if (!rawServices.length && !rawFuels.length) return [];
    const now = new Date();
    const monthly: MonthlyData[] = [];
    for (let i = chartMonths - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const monthLabel = new Intl.DateTimeFormat('cs-CZ', { month: 'short', timeZone: 'Europe/Prague' }).format(d);

      const fuelCost = rawFuels
        .filter((f) => f.record_date.startsWith(monthStr))
        .reduce((sum, f) => sum + f.total_cost, 0);

      const serviceCost = rawServices
        .filter((s) => s.record_date.startsWith(monthStr))
        .reduce((sum, s) => sum + (s.cost || 0), 0);

      monthly.push({ month: monthLabel, fuel: fuelCost, service: serviceCost });
    }
    return monthly;
  }, [rawServices, rawFuels, chartMonths]);

  // No car selected state
  if (!selectedCar && !loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <CarIcon className="w-12 h-12 text-gray-300 mb-4" />
        <h2 className="text-lg font-semibold text-gray-600">Nejprve vyberte nebo přidejte auto</h2>
        <p className="text-sm text-gray-400 mt-1">Pro zobrazení záznamů vyberte auto v horním menu</p>
        <a href="/cars" className="mt-4 text-blue-600 hover:underline text-sm">Spravovat auta</a>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page title */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{t.nav.dashboard}</h1>
        {selectedCar && (
          <p className="text-sm text-gray-500 mt-0.5">
            {selectedCar.name}
            {selectedCar.license_plate && ` - ${selectedCar.license_plate}`}
          </p>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {loading ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : (
          <>
            <StatCard
              icon={Banknote}
              label="Celkové náklady"
              value={formatPrice(stats?.totalCost || 0)}
              color="bg-blue-100 text-blue-600"
              onClick={() => navigate('/service')}
            />
            <StatCard
              icon={Fuel}
              label="Náklady na palivo"
              value={formatPrice(stats?.totalFuelCost || 0)}
              color="bg-green-100 text-green-600"
              onClick={() => navigate('/fuel')}
            />
            <StatCard
              icon={Wrench}
              label="Náklady na servis"
              value={formatPrice(stats?.totalServiceCost || 0)}
              color="bg-orange-100 text-orange-600"
              onClick={() => navigate('/service')}
            />
            <StatCard
              icon={Gauge}
              label="Průměrná spotřeba"
              value={
                stats?.avgConsumption
                  ? formatConsumption(stats.avgConsumption)
                  : '-- l/100km'
              }
              color="bg-purple-100 text-purple-600"
              onClick={() => navigate('/fuel')}
            />
          </>
        )}
      </div>

      {/* Upcoming Reminders */}
      {!loading && reminders.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Nadcházející upozornění</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {reminders.slice(0, 4).map((reminder) => {
              const days = reminder.due_date ? daysUntil(reminder.due_date) : null;
              let colorClass = 'border-green-200 bg-green-50';
              let textColor = 'text-green-700';
              let barColor = 'bg-green-500';

              if (days !== null) {
                if (days < 0) {
                  colorClass = 'border-red-200 bg-red-50';
                  textColor = 'text-red-700';
                  barColor = 'bg-red-500';
                } else if (days <= 7) {
                  colorClass = 'border-red-200 bg-red-50';
                  textColor = 'text-red-600';
                  barColor = 'bg-red-500';
                } else if (days <= 30) {
                  colorClass = 'border-amber-200 bg-amber-50';
                  textColor = 'text-amber-700';
                  barColor = 'bg-amber-500';
                }
              }

              const progress = days !== null ? Math.max(0, Math.min(100, ((90 - days) / 90) * 100)) : 0;

              return (
                <button
                  key={reminder.id}
                  onClick={() => navigate('/reminders')}
                  className={`rounded-xl border p-4 text-left hover:shadow-md active:scale-[0.98] transition-all ${colorClass}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-medium text-gray-900 truncate">
                        {reminder.title}
                      </div>
                      <div className={`text-sm font-medium mt-0.5 ${textColor}`}>
                        {days === null
                          ? 'Bez termínu'
                          : days < 0
                          ? `Zpožděno o ${Math.abs(days)} dní`
                          : days === 0
                          ? 'Dnes!'
                          : `Za ${days} dní`}
                      </div>
                    </div>
                    <AlertCircle className={`w-5 h-5 shrink-0 ${textColor}`} />
                  </div>
                  {days !== null && (
                    <div className="mt-3 w-full bg-gray-200 rounded-full h-1.5">
                      <div
                        className={`h-1.5 rounded-full ${barColor} transition-all`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Recent Activity */}
      {!loading && timeline.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Poslední aktivita</h2>
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm divide-y divide-gray-100">
            {timeline.map((item) => (
              <button
                key={item.id}
                onClick={() => navigate(item.type === 'service' ? '/service' : '/fuel')}
                className="flex items-center gap-3 px-4 py-3 w-full text-left hover:bg-gray-50 transition-colors"
              >
                <div
                  className={cn(
                    'p-2 rounded-lg shrink-0',
                    item.type === 'service'
                      ? 'bg-orange-100 text-orange-600'
                      : 'bg-green-100 text-green-600'
                  )}
                >
                  {item.type === 'service' ? (
                    <Wrench className="w-4 h-4" />
                  ) : (
                    <Fuel className="w-4 h-4" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-900 truncate">
                    {item.description}
                  </div>
                  <div className="text-xs text-gray-500">{formatDate(item.date)}</div>
                </div>
                <div className="text-sm font-semibold text-gray-900 shrink-0">
                  {formatPrice(item.cost)}
                </div>
                <ChevronRight className="w-4 h-4 text-gray-300 shrink-0" />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Costs Chart */}
        {!loading && monthlyData.some((m) => m.fuel > 0 || m.service > 0) && (
          <section className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-900">
                Měsíční náklady
              </h3>
              <div className="flex gap-1">
                {[
                  { label: '3M', value: 3 },
                  { label: '6M', value: 6 },
                  { label: '1R', value: 12 },
                  { label: 'Vše', value: 24 },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setChartMonths(opt.value)}
                    className={cn(
                      'px-2 py-1 text-xs rounded-md font-medium transition-colors',
                      chartMonths === opt.value
                        ? 'bg-blue-100 text-blue-700'
                        : 'text-gray-500 hover:bg-gray-100'
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip
                    formatter={(value: number) => formatPrice(value)}
                    contentStyle={{ fontSize: 12 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar
                    dataKey="fuel"
                    name="Palivo"
                    fill="#22c55e"
                    stackId="cost"
                    radius={[0, 0, 0, 0]}
                  />
                  <Bar
                    dataKey="service"
                    name="Servis"
                    fill="#f97316"
                    stackId="cost"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        {/* Consumption Chart */}
        {!loading && consumptionData.length > 1 && (
          <section className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">
              Vývoj spotřeby (l/100km)
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={consumptionData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis
                    tick={{ fontSize: 12 }}
                    domain={['auto', 'auto']}
                  />
                  <Tooltip
                    formatter={(value: number) => `${value} l/100km`}
                    contentStyle={{ fontSize: 12 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="consumption"
                    name="Spotřeba"
                    stroke="#6366f1"
                    strokeWidth={2}
                    dot={{ r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}
      </div>

      {/* Empty state for no data */}
      {!loading && timeline.length === 0 && (
        <div className="text-center py-12">
          <Clock className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <h3 className="text-lg font-medium text-gray-900 mb-1">Zatím žádné záznamy</h3>
          <p className="text-sm text-gray-500 mb-4">
            Začněte přidáním servisního záznamu nebo tankování.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => navigate('/service')}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Wrench className="w-4 h-4" />
              Přidat servis
            </button>
            <button
              onClick={() => navigate('/fuel')}
              className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors"
            >
              <Fuel className="w-4 h-4" />
              Přidat tankování
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
