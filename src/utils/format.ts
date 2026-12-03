import type { Language } from '../types';

export function formatBDT(minorUnits: number, lang: Language = 'en'): string {
  const major = (minorUnits || 0) / 100;
  const formatted = new Intl.NumberFormat(lang === 'bn' ? 'bn-BD' : 'en-BD', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(major);
  return `৳${formatted}`;
}

export function bdtToMinor(majorAmount: number): number {
  if (!Number.isFinite(majorAmount) || majorAmount < 0) return 0;
  return Math.round(majorAmount * 100);
}

export function formatDhakaDate(timestamp: any, lang: Language = 'en'): string {
  if (!timestamp) return lang === 'bn' ? 'এইমাত্র' : 'Just now';
  try {
    const date: Date =
      typeof timestamp?.toDate === 'function'
        ? timestamp.toDate()
        : timestamp instanceof Date
          ? timestamp
          : new Date(timestamp);
    return new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', {
      timeZone: 'Asia/Dhaka',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return String(timestamp);
  }
}

export function formatRelativeTime(timestamp: any, lang: Language = 'en'): string {
  if (!timestamp) return lang === 'bn' ? 'এইমাত্র' : 'Just now';
  try {
    const date: Date =
      typeof timestamp?.toDate === 'function'
        ? timestamp.toDate()
        : timestamp instanceof Date
          ? timestamp
          : new Date(timestamp);
    const diffMs = Date.now() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return lang === 'bn' ? 'এইমাত্র' : 'Just now';
    if (diffMin < 60) return lang === 'bn' ? `${diffMin} মি. আগে` : `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return lang === 'bn' ? `${diffHr} ঘ. আগে` : `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return lang === 'bn' ? `${diffDay} দিন আগে` : `${diffDay}d ago`;
    return formatDhakaDate(date, lang);
  } catch {
    return '';
  }
}

export function calculateAgeFromDOB(dobStr: string): number {
  if (!dobStr) return 0;
  const dob = new Date(dobStr);
  if (Number.isNaN(dob.getTime())) return 0;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age;
}

export function sanitizeText(input: string, maxLength = 2000): string {
  return input
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function isSafeHttpUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function generateIdempotencyKey(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`;
}
