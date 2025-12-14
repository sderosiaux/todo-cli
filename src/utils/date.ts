/**
 * Parse a date string into a Date object.
 * Supports: 'today', 'tomorrow', 'next week', ISO dates, human dates, +Nd, +Nw
 */
export function parseDate(input: string): Date {
  const normalized = input.toLowerCase().trim();

  // Relative keywords
  if (normalized === 'today') {
    return startOfDay(new Date());
  }

  if (normalized === 'tomorrow') {
    const date = new Date();
    date.setDate(date.getDate() + 1);
    return startOfDay(date);
  }

  if (normalized === 'yesterday') {
    const date = new Date();
    date.setDate(date.getDate() - 1);
    return startOfDay(date);
  }

  if (normalized === 'next week') {
    const date = new Date();
    date.setDate(date.getDate() + 7);
    return startOfDay(date);
  }

  // Relative days: +3d, +5d
  const daysMatch = normalized.match(/^\+(\d+)d$/);
  if (daysMatch) {
    const days = parseInt(daysMatch[1], 10);
    const date = new Date();
    date.setDate(date.getDate() + days);
    return startOfDay(date);
  }

  // Relative weeks: +2w, +1w
  const weeksMatch = normalized.match(/^\+(\d+)w$/);
  if (weeksMatch) {
    const weeks = parseInt(weeksMatch[1], 10);
    const date = new Date();
    date.setDate(date.getDate() + weeks * 7);
    return startOfDay(date);
  }

  // Try parsing as ISO date (YYYY-MM-DD)
  const isoMatch = input.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
  }

  // Try native Date parsing
  const parsed = new Date(input);
  if (!isNaN(parsed.getTime())) {
    return startOfDay(parsed);
  }

  throw new Error(`Invalid date format: "${input}"`);
}

/**
 * Format a Date as YYYY-MM-DD
 */
export function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Get start of day (midnight)
 */
export function startOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

/**
 * Check if date is today
 */
export function isToday(date: Date): boolean {
  const today = startOfDay(new Date());
  const check = startOfDay(date);
  return today.getTime() === check.getTime();
}

/**
 * Check if date is tomorrow
 */
export function isTomorrow(date: Date): boolean {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return startOfDay(tomorrow).getTime() === startOfDay(date).getTime();
}

/**
 * Check if date is in the past (before today)
 */
export function isOverdue(date: Date): boolean {
  const today = startOfDay(new Date());
  const check = startOfDay(date);
  return check.getTime() < today.getTime();
}

/**
 * Format date as relative string
 */
export function formatRelative(date: Date): string {
  const today = startOfDay(new Date());
  const check = startOfDay(date);
  const diffMs = check.getTime() - today.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays === -1) return 'Yesterday';

  if (diffDays < -1) {
    return `${Math.abs(diffDays)} days overdue`;
  }

  if (diffDays <= 7) {
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return dayNames[check.getDay()];
  }

  return formatDate(date);
}

/**
 * Parse day of week string to number
 */
export function parseDayOfWeek(day: string): number {
  const days: Record<string, number> = {
    sunday: 0,
    sun: 0,
    monday: 1,
    mon: 1,
    tuesday: 2,
    tue: 2,
    wednesday: 3,
    wed: 3,
    thursday: 4,
    thu: 4,
    friday: 5,
    fri: 5,
    saturday: 6,
    sat: 6,
  };

  const normalized = day.toLowerCase().trim();
  if (!(normalized in days)) {
    throw new Error(`Invalid day of week: "${day}"`);
  }
  return days[normalized];
}
