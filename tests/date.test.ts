import { describe, it, expect } from 'bun:test';
import { parseDate, formatDate, isToday, isTomorrow, isOverdue, formatRelative } from '../src/utils/date';

describe('Date Utils', () => {
  describe('parseDate', () => {
    it('should parse "today"', () => {
      const result = parseDate('today');
      const today = new Date();

      expect(result.toDateString()).toBe(today.toDateString());
    });

    it('should parse "tomorrow"', () => {
      const result = parseDate('tomorrow');
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      expect(result.toDateString()).toBe(tomorrow.toDateString());
    });

    it('should parse "next week"', () => {
      const result = parseDate('next week');
      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 7);

      expect(result.toDateString()).toBe(nextWeek.toDateString());
    });

    it('should parse ISO date string', () => {
      const result = parseDate('2025-06-15');

      expect(result.getFullYear()).toBe(2025);
      expect(result.getMonth()).toBe(5); // June is month 5
      expect(result.getDate()).toBe(15);
    });

    it('should parse human-readable date', () => {
      const result = parseDate('Jan 15, 2025');

      expect(result.getFullYear()).toBe(2025);
      expect(result.getMonth()).toBe(0); // January
      expect(result.getDate()).toBe(15);
    });

    it('should parse relative days', () => {
      const result = parseDate('+3d');
      const expected = new Date();
      expected.setDate(expected.getDate() + 3);

      expect(result.toDateString()).toBe(expected.toDateString());
    });

    it('should parse relative weeks', () => {
      const result = parseDate('+2w');
      const expected = new Date();
      expected.setDate(expected.getDate() + 14);

      expect(result.toDateString()).toBe(expected.toDateString());
    });

    it('should throw for invalid date', () => {
      expect(() => parseDate('invalid-date')).toThrow();
    });
  });

  describe('formatDate', () => {
    it('should format date as YYYY-MM-DD', () => {
      const date = new Date('2025-01-15');
      const result = formatDate(date);

      expect(result).toBe('2025-01-15');
    });
  });

  describe('isToday', () => {
    it('should return true for today', () => {
      const today = new Date();
      expect(isToday(today)).toBe(true);
    });

    it('should return false for tomorrow', () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      expect(isToday(tomorrow)).toBe(false);
    });
  });

  describe('isTomorrow', () => {
    it('should return true for tomorrow', () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      expect(isTomorrow(tomorrow)).toBe(true);
    });

    it('should return false for today', () => {
      const today = new Date();
      expect(isTomorrow(today)).toBe(false);
    });
  });

  describe('isOverdue', () => {
    it('should return true for past date', () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      expect(isOverdue(yesterday)).toBe(true);
    });

    it('should return false for future date', () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      expect(isOverdue(tomorrow)).toBe(false);
    });

    it('should return false for today', () => {
      const today = new Date();
      expect(isOverdue(today)).toBe(false);
    });
  });

  describe('formatRelative', () => {
    it('should format today', () => {
      const today = new Date();
      expect(formatRelative(today)).toBe('Today');
    });

    it('should format tomorrow', () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      expect(formatRelative(tomorrow)).toBe('Tomorrow');
    });

    it('should format yesterday', () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      expect(formatRelative(yesterday)).toBe('Yesterday');
    });

    it('should format overdue dates', () => {
      const lastWeek = new Date();
      lastWeek.setDate(lastWeek.getDate() - 7);
      const result = formatRelative(lastWeek);
      expect(result).toContain('overdue');
    });

    it('should format upcoming dates within a week', () => {
      const in3Days = new Date();
      in3Days.setDate(in3Days.getDate() + 3);
      const result = formatRelative(in3Days);
      // Should show day name for dates within a week
      expect(result).toBeTruthy();
    });
  });
});
