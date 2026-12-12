export function formatCurrency(value: string | number): string {
  const amount = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(amount)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function formatEventDate(isoDate: string): string {
  const date = new Date(isoDate);
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatEventTime(isoDate: string): string {
  const date = new Date(isoDate);
  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatDateTimeLong(isoDate: string): string {
  const date = new Date(isoDate);
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function toLocalDateTimeInput(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function isPastEvent(isoDate: string): boolean {
  return new Date(isoDate).getTime() <= Date.now();
}

export interface CategoryTheme {
  gradient: string;
  badgeBg: string;
  badgeText: string;
  accentHex: string;
  secondaryHex: string;
}

const CATEGORY_THEMES: Record<string, CategoryTheme> = {
  music: {
    gradient: 'from-violet-600 via-indigo-600 to-fuchsia-600',
    badgeBg: 'bg-violet-50 border-violet-200',
    badgeText: 'text-violet-700',
    accentHex: '#7C3AED',
    secondaryHex: '#EC4899',
  },
  tech: {
    gradient: 'from-slate-900 via-indigo-900 to-cyan-700',
    badgeBg: 'bg-sky-50 border-sky-200',
    badgeText: 'text-sky-700',
    accentHex: '#0284C7',
    secondaryHex: '#4F46E5',
  },
  comedy: {
    gradient: 'from-amber-500 via-orange-500 to-rose-500',
    badgeBg: 'bg-amber-50 border-amber-200',
    badgeText: 'text-amber-800',
    accentHex: '#F59E0B',
    secondaryHex: '#F43F5E',
  },
  sports: {
    gradient: 'from-emerald-600 via-teal-600 to-cyan-700',
    badgeBg: 'bg-emerald-50 border-emerald-200',
    badgeText: 'text-emerald-700',
    accentHex: '#059669',
    secondaryHex: '#0891B2',
  },
  festival: {
    gradient: 'from-rose-500 via-pink-600 to-amber-500',
    badgeBg: 'bg-rose-50 border-rose-200',
    badgeText: 'text-rose-700',
    accentHex: '#E11D48',
    secondaryHex: '#F97316',
  },
  arts: {
    gradient: 'from-fuchsia-700 via-purple-700 to-indigo-800',
    badgeBg: 'bg-fuchsia-50 border-fuchsia-200',
    badgeText: 'text-fuchsia-700',
    accentHex: '#A21CAF',
    secondaryHex: '#6366F1',
  },
};

export function getCategoryTheme(category: string): CategoryTheme {
  const key = category.trim().toLowerCase();
  return (
    CATEGORY_THEMES[key] ?? {
      gradient: 'from-indigo-600 via-slate-800 to-slate-900',
      badgeBg: 'bg-indigo-50 border-indigo-200',
      badgeText: 'text-indigo-700',
      accentHex: '#4F46E5',
      secondaryHex: '#0F172A',
    }
  );
}
