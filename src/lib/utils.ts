/**
 * Get today's date string in YYYY-MM-DD format using Europe/Prague timezone.
 */
export function todayDateString(): string {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Prague' }).format(now);
  return parts; // sv-SE gives ISO format YYYY-MM-DD
}

/**
 * Format a number as Czech CZK currency.
 * Example: 12500 -> "12 500 Kč"
 */
export function formatPrice(amount: number): string {
  return new Intl.NumberFormat('cs-CZ', {
    style: 'currency',
    currency: 'CZK',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Format an ISO date string to Czech long format.
 * Example: "2025-03-15" -> "15. 3. 2025"
 */
export function formatDate(date: string): string {
  const d = new Date(date + (date.includes('T') ? '' : 'T00:00:00'));
  return new Intl.DateTimeFormat('cs-CZ', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    timeZone: 'Europe/Prague',
  }).format(d);
}

/**
 * Format an ISO date string to Czech short format.
 * Example: "2025-03-15" -> "15.3."
 */
export function formatDateShort(date: string): string {
  const d = new Date(date + (date.includes('T') ? '' : 'T00:00:00'));
  return new Intl.DateTimeFormat('cs-CZ', {
    day: 'numeric',
    month: 'numeric',
    timeZone: 'Europe/Prague',
  }).format(d);
}

/**
 * Format a number using Czech locale.
 * Example: 1234.5 -> "1 234,5"
 */
export function formatNumber(n: number, decimals?: number): string {
  return new Intl.NumberFormat('cs-CZ', {
    minimumFractionDigits: decimals ?? 0,
    maximumFractionDigits: decimals ?? 0,
  }).format(n);
}

/**
 * Tailwind className helper. Filters out falsy values and joins with space.
 * Example: cn('px-4', isActive && 'bg-blue-500', undefined) -> "px-4 bg-blue-500"
 */
export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}

/**
 * Format mileage with spaces as thousands separator.
 * Example: 123456 -> "123 456 km"
 */
export function formatMileage(km: number): string {
  return `${formatNumber(km)} km`;
}

/**
 * Format fuel consumption in Czech style.
 * Example: 6.8 -> "6,8 l/100km"
 */
export function formatConsumption(liters: number): string {
  return `${formatNumber(liters, 1)} l/100km`;
}

/**
 * Calculate the number of days from today to a given date string.
 * Positive means in the future, negative means past.
 */
export function daysUntil(date: string): number {
  const todayStr = todayDateString();
  const target = new Date(date + 'T00:00:00');
  const today = new Date(todayStr + 'T00:00:00');
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Calculate remaining km until a target mileage.
 */
export function mileageUntil(current: number, target: number): number {
  return Math.max(0, target - current);
}
